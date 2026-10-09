import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import {
  Challenge,
  joinChallenge,
  METRIC_STYLE,
  MULTI_STYLE,
  listChallenges,
  respondChallengeInvite,
} from "@/lib/challenges";
import { Friendship } from "@/lib/social";
import CreateChallengeModal from "@/components/social/CreateChallengeModal";
import { Bar, timeProgress } from "@/components/social/SocialUi";

const hasEnded = (endsAt: string) => new Date(endsAt).getTime() <= Date.now();

const DAY_MS = 24 * 60 * 60 * 1000;

// Mesmo texto de prazo no card e na tela do desafio
export function useTimeLeft() {
  const { t } = useI18n();
  return (endsAt: string) => {
    const left = new Date(endsAt).getTime() - Date.now();
    if (left <= 0) return t.social.challenges.ended;
    if (left < DAY_MS) return t.social.challenges.lastDay;
    return t.social.challenges.daysLeft(Math.ceil(left / DAY_MS));
  };
}

export default function ChallengesSection({
  friends,
}: {
  friends: Friendship[];
}) {
  const { t } = useI18n();
  const timeLeft = useTimeLeft();
  const [challenges, setChallenges] = useState<Challenge[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    try {
      setChallenges(await listChallenges());
      setFailed(false);
    } catch (error) {
      console.log("Erro ao carregar desafios:", error);
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  // Roda a ação, mostra o erro (se houver) e recarrega; trava toques repetidos
  const run = async (
    action: () => Promise<{ ok: true } | { ok: false; error: string }>,
  ) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const result = await action();
    if (!result.ok) {
      const errors: Record<string, string> = t.social.challenges.errors;
      setMessage(errors[result.error] ?? t.social.challenges.errors.unknown);
    }
    await load();
    setBusy(false);
  };

  const mine = challenges?.filter((c) => c.myStatus === "joined") ?? [];
  const invites = challenges?.filter((c) => c.myStatus === "invited") ?? [];
  const discover = challenges?.filter((c) => c.myStatus === "discover") ?? [];

  const open = (id: string) =>
    router.push({ pathname: "/Challenge", params: { id } });

  const card = (c: Challenge, actions?: React.ReactNode) => {
    const over = hasEnded(c.endsAt);
    const multi = c.metrics.length > 1;
    const style = multi ? MULTI_STYLE : METRIC_STYLE[c.metrics[0]];
    const accent = over ? "#71717A" : style.color;
    return (
      <Pressable
        key={c.id}
        onPress={() => open(c.id)}
        accessible={false}
        className={`mb-3 rounded-3xl border border-neutral-800 bg-[#151515] p-4 active:opacity-80 ${over ? "opacity-70" : ""}`}
      >
        <View className="flex-row items-center">
          <View
            style={{ backgroundColor: accent + "26" }}
            className="mr-3 h-12 w-12 items-center justify-center rounded-2xl"
          >
            <Ionicons
              name={
                (over ? "trophy" : style.icon) as keyof typeof Ionicons.glyphMap
              }
              size={24}
              color={accent}
            />
          </View>
          <View className="flex-1 pr-2">
            <Text className="text-base font-bold text-white" numberOfLines={1}>
              {c.name}
            </Text>
            <Text className="mt-0.5 text-xs text-neutral-400" numberOfLines={1}>
              {multi ?
                t.social.challenges.categories(c.metrics.length)
              : t.social.challenges.metrics[c.metrics[0]].label}
              {c.creatorUsername ?
                ` · ${t.social.challenges.by(c.creatorUsername)}`
              : ""}
            </Text>
          </View>
          {actions && (
            <View className="flex-row items-center gap-2">{actions}</View>
          )}
        </View>
        <View className="mt-3">
          <Bar
            ratio={timeProgress(c.startsAt, c.endsAt)}
            color={accent}
            height={6}
          />
          <View className="mt-2 flex-row items-center justify-between">
            <Text style={{ color: accent }} className="text-xs font-semibold">
              {timeLeft(c.endsAt)}
            </Text>
            <View className="flex-row items-center">
              <Ionicons name="people" size={13} color="#a3a3a3" />
              <Text className="ml-1 text-xs text-neutral-400">
                {c.participants}
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  const pill = (label: string, onPress: () => void, primary?: boolean) => (
    <Pressable
      onPress={onPress}
      disabled={busy}
      className={`rounded-xl px-4 py-2 disabled:opacity-50 ${primary ? "bg-green-500" : "bg-neutral-800"}`}
    >
      <Text className={`font-semibold text-white`}>{label}</Text>
    </Pressable>
  );

  return (
    <View className="mb-2 mt-4">
      <View className="mb-2 flex-row items-center justify-between">
        <View className="flex-row items-center">
          <Text className="text-lg font-bold text-white">
            {t.social.challenges.title}
          </Text>
        </View>
        <Pressable
          onPress={() => setCreating(true)}
          className="flex-row items-center rounded-xl bg-green-500 px-3 py-2 active:opacity-80"
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text className="ml-1 font-semibold text-white">
            {t.social.challenges.create}
          </Text>
        </Pressable>
      </View>

      {message && (
        <Text className="mb-2 text-center text-sm font-semibold text-red-500">
          {message}
        </Text>
      )}

      {failed ?
        <Text className="py-2 text-neutral-500">{t.social.loadError}</Text>
      : !challenges ?
        <ActivityIndicator color="#22c55e" />
      : challenges.length === 0 ?
        <View className="items-center rounded-3xl border border-dashed border-neutral-700 bg-[#151515] px-6 py-8">
          <Text className="text-4xl">💪</Text>
          <Text className="mt-2 text-base font-bold text-white">
            {t.social.challenges.emptyTitle}
          </Text>
          <Text className="mt-1 text-center text-sm text-neutral-400">
            {t.social.challenges.emptyHint}
          </Text>
        </View>
      : <>
          {invites.length > 0 && (
            <>
              <Text className="mb-2 mt-2 text-xs font-semibold uppercase text-neutral-600">
                {t.social.challenges.invitesTitle}
              </Text>
              {invites.map((c) =>
                card(
                  c,
                  <>
                    {pill(t.social.decline, () =>
                      run(() => respondChallengeInvite(c.id, false)),
                    )}
                    {pill(
                      t.social.accept,
                      () => run(() => respondChallengeInvite(c.id, true)),
                      true,
                    )}
                  </>,
                ),
              )}
            </>
          )}
          {mine.length > 0 && (
            <>
              <Text className="mb-2 mt-2 text-xs font-semibold uppercase text-neutral-600">
                {t.social.challenges.mineTitle}
              </Text>
              {mine.map((c) => card(c))}
            </>
          )}
          {discover.length > 0 && (
            <>
              <Text className="mb-2 mt-2 text-xs font-semibold uppercase text-neutral-600">
                {t.social.challenges.discoverTitle}
              </Text>
              {discover.map((c) =>
                card(
                  c,
                  pill(
                    t.social.challenges.join,
                    () => run(() => joinChallenge(c.id)),
                    true,
                  ),
                ),
              )}
            </>
          )}
        </>
      }

      {/* Montado só quando aberto: cada abertura começa com o formulário limpo */}
      {creating && (
        <CreateChallengeModal
          visible
          friends={friends}
          onClose={() => setCreating(false)}
          onCreated={(id) => {
            setCreating(false);
            load();
            open(id);
          }}
        />
      )}
    </View>
  );
}
