import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { usePreferences } from "@/lib/preferences";
import {
  CHALLENGE_DAYS,
  ChallengeDetail,
  ChallengeError,
  deleteChallenge,
  fetchChallengeScoreboard,
  METRIC_STYLE,
  MULTI_STYLE,
  ChallengeMetric,
  joinChallenge,
  leaveChallenge,
  respondChallengeInvite,
} from "@/lib/challenges";
import { formatVolume } from "@/utils/units";
import { useTimeLeft } from "@/components/social/ChallengesSection";
import { Avatar, Bar, timeProgress } from "@/components/social/SocialUi";
import CreateChallengeModal from "@/components/social/CreateChallengeModal";
import ShareSheet from "@/components/share/ShareSheet";
import MedalShareCard from "@/components/share/MedalShareCard";
import { Friendship, listFriendships } from "@/lib/social";
import { formatCardDate } from "@/utils/formatSessionDate";

const hasEnded = (endsAt: string) => new Date(endsAt).getTime() <= Date.now();

type Tab = "overall" | ChallengeMetric;
type ViewRow = {
  userId: string;
  username: string | null;
  isMe: boolean;
  score: number;
  parts?: { metric: ChallengeMetric; points: number }[];
};

// Pontos por posição em cada métrica (4º em diante vale o último)
const POSITION_POINTS = [5, 3, 2, 1];

// Ranking de uma aba. "overall" soma pontos por posição em cada métrica
// (empate divide a posição; score 0 na métrica = 0 pontos)
function rankRows(challenge: ChallengeDetail, tab: Tab): ViewRow[] {
  // Pontos de um usuário em uma métrica
  const pointsIn = (userId: string, m: ChallengeMetric) => {
    const mine =
      challenge.rows.find((x) => x.userId === userId)?.scores[m] ?? 0;
    if (mine <= 0) return 0;
    const ahead = challenge.rows.filter(
      (x) => (x.scores[m] ?? 0) > mine,
    ).length;
    return POSITION_POINTS[Math.min(ahead, POSITION_POINTS.length - 1)];
  };
  const rows: ViewRow[] = challenge.rows.map((r) => {
    const parts = challenge.metrics.map((m) => ({
      metric: m,
      points: pointsIn(r.userId, m),
    }));
    return {
      userId: r.userId,
      username: r.username,
      isMe: r.isMe,
      parts: tab === "overall" ? parts : undefined,
      score:
        tab === "overall" ?
          parts.reduce((sum, p) => sum + p.points, 0)
        : (r.scores[tab] ?? 0),
    };
  });
  return rows.sort(
    (a, b) =>
      b.score - a.score || (a.username ?? "").localeCompare(b.username ?? ""),
  );
}

type State =
  | { status: "loading" }
  | { status: "ok"; challenge: ChallengeDetail }
  | { status: "error"; error: ChallengeError };

export default function Challenge() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const timeLeft = useTimeLeft();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<State>({ status: "loading" });
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pickedTab, setPickedTab] = useState<Tab | null>(null);
  const [actionError, setActionError] = useState<ChallengeError | null>(null);
  // Amigos carregados ao tocar em revanche (modal só monta depois disso)
  const [rematchFriends, setRematchFriends] = useState<Friendship[] | null>(
    null,
  );
  const [sharingMedal, setSharingMedal] = useState(false);

  const load = useCallback(async () => {
    const result = await fetchChallengeScoreboard(id);
    setState(
      result.ok ?
        { status: "ok", challenge: result.challenge }
      : { status: "error", error: result.error },
    );
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const act = async (
    action: () => Promise<{ ok: true } | { ok: false; error: ChallengeError }>,
    leaves?: boolean,
  ) => {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    const result = await action();
    if (!result.ok) setActionError(result.error);
    setBusy(false);
    if (result.ok && leaves) router.back();
    else await load();
  };

  const challenge = state.status === "ok" ? state.challenge : null;
  const ended = challenge ? hasEnded(challenge.endsAt) : false;
  const multi = (challenge?.metrics.length ?? 0) > 1;
  // Aba escolhida; sem escolha usa o geral (ou a única métrica)
  const tab: Tab =
    pickedTab ?? (multi ? "overall" : (challenge?.metrics[0] ?? "workouts"));
  const view = challenge ? rankRows(challenge, tab) : [];
  const top = view[0];
  // Posição com empate dividido (mesmo critério das medalhas no banco)
  const placeOf = (row: ViewRow) =>
    view.filter((r) => r.score > row.score).length;
  // Vencedores: ranking geral (ou a única métrica). Empate no topo = co-vencedores
  const finalRows =
    challenge ?
      rankRows(challenge, multi ? "overall" : challenge.metrics[0])
    : [];
  const winners =
    ended && (finalRows[0]?.score ?? 0) > 0 ?
      finalRows.filter((r) => r.score === finalRows[0].score)
    : [];

  const style = tab === "overall" ? MULTI_STYLE : METRIC_STYLE[tab];
  const scoreText = (score: number) =>
    tab === "overall" ? t.social.challenges.points(score)
    : tab === "volume" ? formatVolume(score, unitSystem)
    : t.social.challenges.scores[tab](Math.round(score));

  // Minha medalha no resultado final (empate divide a posição)
  const myFinal = finalRows.find((r) => r.isMe);
  const myPlace =
    ended && myFinal && myFinal.score > 0 ?
      finalRows.filter((r) => r.score > myFinal.score).length
    : -1;
  const finalScoreText = (score: number) =>
    multi ? t.social.challenges.points(score)
    : challenge?.metrics[0] === "volume" ? formatVolume(score, unitSystem)
    : t.social.challenges.scores[challenge?.metrics[0] ?? "workouts"](
        Math.round(score),
      );

  const openRematch = async () => {
    if (busy) return;
    setBusy(true);
    setActionError(null);
    try {
      setRematchFriends(await listFriendships());
    } catch {
      setActionError("unknown");
    }
    setBusy(false);
  };

  const accent = ended ? "#71717A" : style.color;
  const best = top?.score ?? 0;
  const myRank = view.findIndex((r) => r.isMe) + 1;

  const errors: Record<string, string> = t.social.challenges.errors;

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-10">
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        {state.status === "loading" ?
          <ActivityIndicator className="mt-10" color="#22c55e" />
        : state.status === "error" ?
          <Text className="mt-8 text-center text-neutral-400">
            {errors[state.error] ?? t.social.challenges.errors.unknown}
          </Text>
        : challenge && (
            <>
              <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
                <View className="flex-row items-center">
                  <View
                    style={{ backgroundColor: accent + "26" }}
                    className="mr-3 h-12 w-12 items-center justify-center rounded-2xl"
                  >
                    <Ionicons
                      name={
                        (ended ? "trophy"
                        : multi ? MULTI_STYLE.icon
                        : style.icon) as keyof typeof Ionicons.glyphMap
                      }
                      size={26}
                      color={accent}
                    />
                  </View>
                  <View className="flex-1">
                    <Text
                      className="text-2xl font-bold text-white"
                      numberOfLines={2}
                    >
                      {challenge.name}
                    </Text>
                    <Text className="mt-0.5 text-xs text-neutral-400">
                      {multi ?
                        t.social.challenges.categories(challenge.metrics.length)
                      : t.social.challenges.metrics[challenge.metrics[0]].label}
                      {challenge.creatorUsername ?
                        ` · ${t.social.challenges.by(challenge.creatorUsername)}`
                      : ""}
                    </Text>
                  </View>
                </View>
                <View className="mt-4">
                  <Bar
                    ratio={timeProgress(challenge.startsAt, challenge.endsAt)}
                    color={accent}
                  />
                  <Text
                    style={{ color: accent }}
                    className="mt-2 text-sm font-semibold"
                  >
                    {timeLeft(challenge.endsAt)}
                  </Text>
                </View>
                <Text className="mt-2 text-xs text-neutral-500">
                  {t.social.challenges.startedHint}
                </Text>
              </View>

              {multi && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  className="mt-4"
                  contentContainerClassName="gap-2"
                >
                  {(["overall", ...challenge.metrics] as Tab[]).map((value) => (
                    <Pressable
                      key={value}
                      onPress={() => setPickedTab(value)}
                      className={`rounded-xl border px-4 py-2 ${tab === value ? "border-green-500 bg-green-500/15" : "border-neutral-800 bg-[#202020]"}`}
                    >
                      <Text
                        className={`font-semibold ${tab === value ? "text-green-400" : "text-white"}`}
                      >
                        {value === "overall" ?
                          t.social.challenges.overall
                        : t.social.challenges.metrics[value].label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}

              {winners.length > 0 && (
                <View className="mt-4 flex-row items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
                  <Text className="text-lg font-bold text-amber-400">
                    {t.social.challenges.winner(
                      winners.map((w) => w.username ?? t.social.you),
                    )}
                  </Text>
                </View>
              )}

              {myRank > 0 && !ended && (
                <Text className="mt-4 text-center text-sm font-semibold text-green-400">
                  {myRank === 1 && best > 0 ?
                    `🔥 ${t.social.challenges.leader}`
                  : t.social.challenges.yourRank(myRank)}
                </Text>
              )}

              {best === 0 ?
                <Text className="mt-6 text-center text-neutral-400">
                  {t.social.challenges.noScoresYet}
                </Text>
              : <View className="mt-6 flex-row items-end justify-center gap-3">
                  {[1, 0, 2].map((i) => {
                    const row = view[i];
                    if (!row) return <View key={i} className="flex-1" />;
                    const place = placeOf(row);
                    const height = [112, 80, 56][place];
                    const medal = ["🥇", "🥈", "🥉"][place];
                    return (
                      <View key={row.userId} className="flex-1 items-center">
                        <Text className="mb-2 text-2xl">{medal}</Text>
                        <Avatar
                          name={row.username ?? "?"}
                          size={place === 0 ? 56 : 46}
                        />
                        <Text
                          className={`mt-1 text-xs font-semibold ${row.isMe ? "text-green-400" : "text-white"}`}
                          numberOfLines={1}
                        >
                          {row.username ? `@${row.username}` : t.social.you}
                        </Text>
                        <View
                          style={{
                            height,
                            backgroundColor: row.isMe ? "#22c55e33" : "#262626",
                          }}
                          className="mt-2 w-full items-center justify-center rounded-t-2xl"
                        >
                          <Text className="text-sm font-bold text-white">
                            {scoreText(row.score)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              }

              <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-4">
                {view.map((row) => (
                  <View
                    key={row.userId}
                    className={`mb-1 rounded-2xl px-3 py-3 ${row.isMe ? "bg-green-500/15" : ""}`}
                  >
                    <View className="flex-row items-center">
                      <Text className="w-6 font-bold text-neutral-400">
                        {row.score > 0 && placeOf(row) < 3 ?
                          ["🥇", "🥈", "🥉"][placeOf(row)]
                        : placeOf(row) + 1}
                      </Text>
                      <Avatar name={row.username ?? "?"} size={32} />
                      <Text
                        className={`ml-3 flex-1 font-semibold ${row.isMe ? "text-green-400" : "text-white"}`}
                        numberOfLines={1}
                      >
                        {row.username ? `@${row.username}` : t.social.you}
                      </Text>
                      <Text
                        className="text-sm text-neutral-300"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        {scoreText(row.score)}
                      </Text>
                    </View>
                    <View className="mt-2 pl-9">
                      <Bar
                        ratio={best > 0 ? row.score / best : 0}
                        color={row.isMe ? "#22c55e" : accent}
                        height={5}
                      />
                    </View>
                    {row.parts && (
                      <Text className="mt-2 pl-9 text-xs text-neutral-400">
                        {row.parts
                          .map(
                            (p) =>
                              `${t.social.challenges.metrics[p.metric].label.split(" ")[0]} ${p.points}`,
                          )
                          .join("   ")}
                      </Text>
                    )}
                  </View>
                ))}
              </View>

              {challenge.isCreator && !ended && (
                <Pressable
                  onPress={() => setConfirmDelete(true)}
                  disabled={busy}
                  className="mt-4 items-center rounded-2xl border border-red-500/40 py-3 active:opacity-80 disabled:opacity-50"
                >
                  <Text className="font-semibold text-red-400">
                    {t.social.challenges.deleteChallenge}
                  </Text>
                </Pressable>
              )}
              <ConfirmDialog
                visible={confirmDelete}
                title={t.social.challenges.deleteTitle}
                message={t.social.challenges.deleteMessage}
                confirmLabel={t.social.challenges.deleteChallenge}
                cancelLabel={t.social.keep}
                destructive
                onCancel={() => setConfirmDelete(false)}
                onConfirm={() => {
                  setConfirmDelete(false);
                  act(() => deleteChallenge(challenge.id), true);
                }}
              />

              {actionError && (
                <Text className="mt-4 text-center text-sm font-semibold text-red-500">
                  {errors[actionError] ?? t.social.challenges.errors.unknown}
                </Text>
              )}

              <View className="mt-6 flex-row gap-3">
                {challenge.myStatus === "discover" && !ended && (
                  <Pressable
                    onPress={() => act(() => joinChallenge(challenge.id))}
                    disabled={busy}
                    className="flex-1 items-center rounded-2xl bg-green-500 py-3 active:opacity-80 disabled:opacity-50"
                  >
                    <Text className="font-semibold text-white">
                      {t.social.challenges.join}
                    </Text>
                  </Pressable>
                )}
                {challenge.myStatus === "invited" && !ended && (
                  <>
                    <Pressable
                      onPress={() =>
                        act(
                          () => respondChallengeInvite(challenge.id, false),
                          true,
                        )
                      }
                      disabled={busy}
                      className="flex-1 items-center rounded-2xl bg-neutral-800 py-3 active:opacity-80 disabled:opacity-50"
                    >
                      <Text className="font-semibold text-white">
                        {t.social.decline}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        act(() => respondChallengeInvite(challenge.id, true))
                      }
                      disabled={busy}
                      className="flex-1 items-center rounded-2xl bg-green-500 py-3 active:opacity-80 disabled:opacity-50"
                    >
                      <Text className="font-semibold text-white">
                        {t.social.accept}
                      </Text>
                    </Pressable>
                  </>
                )}
                {challenge.myStatus === "joined" && (
                  <Pressable
                    onPress={() =>
                      act(() => leaveChallenge(challenge.id), true)
                    }
                    disabled={busy}
                    className="flex-1 items-center rounded-2xl bg-neutral-800 py-3 active:opacity-80 disabled:opacity-50"
                  >
                    <Text className="font-semibold text-white">
                      {t.social.challenges.leave}
                    </Text>
                  </Pressable>
                )}
              </View>

              {myPlace >= 0 && myPlace < 3 && (
                <Pressable
                  onPress={() => setSharingMedal(true)}
                  className="mt-3 items-center rounded-2xl border border-amber-500/40 bg-amber-500/10 py-3 active:opacity-80"
                >
                  <Text className="font-semibold text-amber-400">
                    {t.social.challenges.shareMedal}
                  </Text>
                </Pressable>
              )}
              {ended && challenge.myStatus === "joined" && (
                <Pressable
                  onPress={openRematch}
                  disabled={busy}
                  className="mt-3 items-center rounded-2xl bg-green-500 py-3 active:opacity-80 disabled:opacity-50"
                >
                  <Text className="font-semibold text-white">
                    {t.social.challenges.rematch}
                  </Text>
                </Pressable>
              )}

              {rematchFriends && (
                <CreateChallengeModal
                  visible
                  friends={rematchFriends}
                  initial={{
                    name: challenge.name,
                    metrics: challenge.metrics,
                    days:
                      CHALLENGE_DAYS.find(
                        (d) =>
                          d ===
                          Math.round(
                            (new Date(challenge.endsAt).getTime() -
                              new Date(challenge.startsAt).getTime()) /
                              86_400_000,
                          ),
                      ) ?? 7,
                    // Só convida quem ainda é amigo aceito
                    invitees: challenge.rows
                      .filter((r) => !r.isMe)
                      .map((r) => r.userId)
                      .filter((id) =>
                        rematchFriends.some(
                          (f) => f.userId === id && f.status === "accepted",
                        ),
                      ),
                  }}
                  onClose={() => setRematchFriends(null)}
                  onCreated={(newId) => {
                    setRematchFriends(null);
                    router.replace({
                      pathname: "/Challenge",
                      params: { id: newId },
                    });
                  }}
                />
              )}
              {myPlace >= 0 && myPlace < 3 && myFinal && (
                <ShareSheet
                  visible={sharingMedal}
                  onClose={() => setSharingMedal(false)}
                  shareLabel={t.social.challenges.shareMedal}
                  renderCard={(width, background) => (
                    <MedalShareCard
                      place={myPlace as 0 | 1 | 2}
                      total={challenge.rows.length}
                      challengeName={challenge.name}
                      scoreLabel={finalScoreText(myFinal.score)}
                      dateLabel={formatCardDate(challenge.endsAt)}
                      width={width}
                      background={background}
                    />
                  )}
                />
              )}
            </>
          )
        }
      </ScrollView>
    </View>
  );
}
