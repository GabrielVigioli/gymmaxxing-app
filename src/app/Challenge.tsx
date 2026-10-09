import { View, Text, Pressable, ScrollView, ActivityIndicator } from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import { usePreferences } from "@/lib/preferences";
import {
  ChallengeDetail,
  ChallengeError,
  fetchChallengeScoreboard,
  joinChallenge,
  leaveChallenge,
  respondChallengeInvite,
} from "@/lib/challenges";
import { formatVolume } from "@/utils/units";
import { useTimeLeft } from "@/components/social/ChallengesSection";
import { Avatar, Bar, timeProgress } from "@/components/social/SocialUi";

const hasEnded = (endsAt: string) => new Date(endsAt).getTime() <= Date.now();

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
  const [actionError, setActionError] = useState<ChallengeError | null>(null);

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
  const top = challenge?.rows[0];
  // Empate no topo (ou ninguém pontuou) não tem vencedor
  const winner =
    ended && top && top.score > 0 && challenge?.rows[1]?.score !== top.score ?
      top
    : null;

  const scoreText = (score: number) =>
    challenge?.metric === "volume" ?
      formatVolume(score, unitSystem)
    : t.social.challenges.scoreWorkouts(score);

  const volume = challenge?.metric === "volume";
  const accent = ended ? "#71717A" : volume ? "#f59e0b" : "#22c55e";
  const best = top?.score ?? 0;
  const myRank = challenge ? challenge.rows.findIndex((r) => r.isMe) + 1 : 0;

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
                      name={ended ? "trophy" : volume ? "barbell" : "flame"}
                      size={26}
                      color={accent}
                    />
                  </View>
                  <View className="flex-1">
                    <Text className="text-2xl font-bold text-white" numberOfLines={2}>
                      {challenge.name}
                    </Text>
                    <Text className="mt-0.5 text-xs text-neutral-400">
                      {volume ?
                        t.social.challenges.metricVolume
                      : t.social.challenges.metricWorkouts}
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

              {winner?.username && (
                <View className="mt-4 flex-row items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3">
                  <Text className="text-lg font-bold text-amber-400">
                    {t.social.challenges.winner(winner.username)}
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
                    const row = challenge.rows[i];
                    if (!row) return <View key={i} className="flex-1" />;
                    const height = [112, 80, 56][i];
                    const medal = ["🥇", "🥈", "🥉"][i];
                    return (
                      <View key={row.userId} className="flex-1 items-center">
                        <Text className="text-2xl">{medal}</Text>
                        <Avatar name={row.username ?? "?"} size={i === 0 ? 56 : 46} />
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
                {challenge.rows.map((row, index) => (
                  <View
                    key={row.userId}
                    className={`mb-1 rounded-2xl px-3 py-3 ${row.isMe ? "bg-green-500/15" : ""}`}
                  >
                    <View className="flex-row items-center">
                      <Text className="w-6 font-bold text-neutral-400">
                        {row.score > 0 && index < 3 ? ["🥇", "🥈", "🥉"][index] : index + 1}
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
                  </View>
                ))}
              </View>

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
                    <Text className="font-semibold text-black">
                      {t.social.challenges.join}
                    </Text>
                  </Pressable>
                )}
                {challenge.myStatus === "invited" && !ended && (
                  <>
                    <Pressable
                      onPress={() =>
                        act(() => respondChallengeInvite(challenge.id, false), true)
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
                      <Text className="font-semibold text-black">
                        {t.social.accept}
                      </Text>
                    </Pressable>
                  </>
                )}
                {challenge.myStatus === "joined" && (
                  <Pressable
                    onPress={() => act(() => leaveChallenge(challenge.id), true)}
                    disabled={busy}
                    className="flex-1 items-center rounded-2xl bg-neutral-800 py-3 active:opacity-80 disabled:opacity-50"
                  >
                    <Text className="font-semibold text-white">
                      {t.social.challenges.leave}
                    </Text>
                  </Pressable>
                )}
              </View>
            </>
          )
        }
      </ScrollView>
    </View>
  );
}
