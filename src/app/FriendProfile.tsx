import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { exerciseLabel, useI18n } from "@/i18n";
import { usePreferences } from "@/lib/preferences";
import {
  FriendSession,
  FriendWorkout,
  copyFriendWorkout,
  fetchFriendSessions,
  fetchFriendWorkouts,
} from "@/lib/social";
import {
  ChallengeMedals,
  fetchChallengeMedals,
  fetchDuelRecord,
} from "@/lib/challenges";
import { formatCardDate, formatSessionDate } from "@/utils/formatSessionDate";
import ShareSheet from "@/components/share/ShareSheet";
import ChallengeMedalsCard from "@/components/profile/ChallengeMedalsCard";
import WorkoutShareCard, {
  toShareExercises,
  toShareMuscles,
} from "@/components/share/WorkoutShareCard";
import { formatVolume, formatWeight } from "@/utils/units";
import { isBodyweight } from "@/data/exercises";
import {
  RECORD_KINDS,
  RecordKind,
  beatenRecords,
  bestsOf,
  buildRecordBoard,
  mergeBests,
  recordLabel,
} from "@/utils/personalRecords";

const WORKOUTS_SHOWN = 10;
const RECORDS_SHOWN = 15;

type State =
  | { status: "loading" }
  | { status: "ok"; sessions: FriendSession[] }
  | { status: "private_profile" | "not_friends" | "unknown" };

export default function FriendProfile() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const { userId, username } = useLocalSearchParams<{
    userId: string;
    username: string;
  }>();
  const [state, setState] = useState<State>({ status: "loading" });
  const [reload, setReload] = useState(0);
  const [workouts, setWorkouts] = useState<FriendWorkout[]>([]);
  const [copied, setCopied] = useState<Set<string>>(new Set());
  const [copying, setCopying] = useState<string | null>(null);
  const [copyError, setCopyError] = useState(false);
  const [selected, setSelected] = useState<FriendSession | null>(null);
  const [duel, setDuel] = useState<{ wins: number; losses: number } | null>(
    null,
  );
  const [medals, setMedals] = useState<ChallengeMedals | null>(null);
  const duelTotal = duel ? duel.wins + duel.losses : 0;

  useEffect(() => {
    let cancelled = false;
    // Medalhas junto com as sessões: o card aparece com o resto da tela
    Promise.all([
      fetchFriendSessions(userId),
      fetchChallengeMedals(userId),
    ]).then(([result, medalCounts]) => {
      if (cancelled) return;
      setMedals(medalCounts);
      setState(
        result.ok ?
          { status: "ok", sessions: result.sessions }
        : { status: result.error },
      );
    });
    // Se falhar, a seção de treinos só não aparece (o erro já sai pelas sessões)
    fetchFriendWorkouts(userId).then((result) => {
      if (!cancelled && result.ok) setWorkouts(result.workouts);
    });
    fetchDuelRecord(userId).then((result) => {
      if (!cancelled) setDuel(result);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, reload]);

  const copy = async (workout: FriendWorkout) => {
    if (copying) return;
    setCopying(workout.id);
    setCopyError(false);
    if (await copyFriendWorkout(workout)) {
      setCopied((prev) => new Set(prev).add(workout.id));
    } else {
      setCopyError(true);
    }
    setCopying(null);
  };

  // PRs calculados aqui com os mesmos utilitários dos recordes do próprio usuário
  const records = useMemo(
    () =>
      state.status === "ok" ?
        buildRecordBoard(
          state.sessions.map((s) => ({
            id: s.id,
            startedAt: s.startedAt,
            exercises: s.exercises,
          })),
        ).exercises.slice(0, RECORDS_SHOWN)
      : [],
    [state],
  );

  const formatValue = (kind: RecordKind, value: number) =>
    kind === "volume" ?
      formatVolume(value, unitSystem)
    : formatWeight(value, unitSystem);

  // Recorde = bateu a melhor marca dos treinos anteriores dele (só dá para saber com o histórico carregado)
  const hasRecord = (
    session: FriendSession,
    exercise: FriendSession["exercises"][number],
  ) => {
    if (state.status !== "ok") return false;
    const previous = state.sessions
      .filter((s) => s.startedAt < session.startedAt)
      .flatMap((s) => s.exercises.filter((e) => e.name === exercise.name))
      .filter((e) => e.sets.length > 0)
      .map((e) => bestsOf(e.sets, isBodyweight(exercise.name)))
      .reduce<ReturnType<typeof bestsOf> | undefined>(
        (acc, bests) => (acc ? mergeBests(acc, bests) : bests),
        undefined,
      );
    return beatenRecords(exercise.sets, previous, isBodyweight(exercise.name)).length > 0;
  };

  const message =
    state.status === "private_profile" ? t.social.profilePrivate
    : state.status === "not_friends" ? t.social.notFriends
    : null;

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-10">
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-white">@{username}</Text>

        {state.status === "loading" ?
          <ActivityIndicator className="mt-10" color="#22c55e" />
        : state.status === "unknown" ?
          <View className="mt-8 items-center">
            <Text className="mb-4 text-center text-neutral-400">
              {t.social.loadError}
            </Text>
            <Pressable
              onPress={() => {
                setState({ status: "loading" });
                setReload((n) => n + 1);
              }}
              className="rounded-2xl bg-[#202020] px-5 py-3"
            >
              <Text className="font-semibold text-white">{t.social.retry}</Text>
            </Pressable>
          </View>
        : message ?
          <View className="mt-8 items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <Text className="text-4xl">🔒</Text>
            <Text className="mt-4 text-center text-base text-neutral-300">
              {message}
            </Text>
          </View>
        : (
          state.status === "ok" &&
          state.sessions.length === 0 &&
          workouts.length === 0
        ) ?
          <Text className="mt-8 text-center text-neutral-500">
            {t.social.noWorkouts}
          </Text>
        : state.status === "ok" ?
          <>
            <ChallengeMedalsCard medals={medals} hideEmpty />
            {duel && duelTotal > 0 && (
              <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
                <Text className="text-lg font-bold text-white">
                  {t.social.duel.title}
                </Text>
                <View className="mt-3 flex-row items-center">
                  <View className="flex-1 items-center">
                    <Text className="text-4xl font-black text-green-400">
                      {duel.wins}
                    </Text>
                    <Text className="mt-1 text-xs font-semibold text-neutral-400">
                      {t.social.duel.you}
                    </Text>
                  </View>
                  <Text className="text-2xl font-bold text-neutral-600">×</Text>
                  <View className="flex-1 items-center">
                    <Text className="text-4xl font-black text-white">
                      {duel.losses}
                    </Text>
                    <Text
                      className="mt-1 text-xs font-semibold text-neutral-400"
                      numberOfLines={1}
                    >
                      @{username}
                    </Text>
                  </View>
                </View>
                <Text className="mt-4 text-center text-xs text-neutral-500">
                  {t.social.duel.hint(duelTotal)}
                </Text>
              </View>
            )}
            {workouts.length > 0 && (
              <>
                <Text className="mb-1 mt-8 text-xl font-bold text-white">
                  {t.social.theirWorkouts}
                </Text>
                <Text className="mb-3 text-xs text-neutral-500">
                  {t.social.copyHint}
                </Text>
                {workouts.map((workout) => (
                  <View
                    key={workout.id}
                    className="mb-2 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
                  >
                    <Text className="text-base font-semibold text-white">
                      {workout.name}
                    </Text>
                    <Text className="mt-1 text-xs text-neutral-500">
                      {workout.exercises
                        .map(
                          (e) =>
                            `${exerciseLabel(e.name)} ${e.targetSets}x${e.targetReps}`,
                        )
                        .join(" · ")}
                    </Text>
                    <Pressable
                      onPress={() => copy(workout)}
                      disabled={copying !== null || copied.has(workout.id)}
                      className="mt-3 items-center rounded-xl bg-green-500 py-2 active:opacity-80 disabled:opacity-50"
                    >
                      <Text className="font-semibold text-white">
                        {copied.has(workout.id) ?
                          t.social.copied
                        : t.social.copyWorkout}
                      </Text>
                    </Pressable>
                  </View>
                ))}
                {copyError && (
                  <Text className="mt-1 text-center text-sm font-semibold text-red-500">
                    {t.social.copyFailed}
                  </Text>
                )}
              </>
            )}

            {state.sessions.length > 0 && (
              <Text className="mb-3 mt-8 text-xl font-bold text-white">
                {t.social.recentWorkouts}
              </Text>
            )}
            {state.sessions.slice(0, WORKOUTS_SHOWN).map((session) => (
              <Pressable
                key={session.id}
                onPress={() => setSelected(session)}
                className="mb-2 rounded-2xl border border-neutral-800 bg-[#151515] p-4 active:opacity-80"
              >
                <Text className="text-base font-semibold text-white">
                  {session.workoutName}
                </Text>
                <Text className="mt-1 text-xs text-neutral-500">
                  {formatSessionDate(session.startedAt)} ·{" "}
                  {t.social.workoutSummary(session.exercises.length)}
                </Text>
              </Pressable>
            ))}

            {records.length > 0 && (
              <>
                <Text className="mb-3 mt-8 text-xl font-bold text-white">
                  {t.social.records}
                </Text>
                {records.map((exercise) => (
                  <View
                    key={exercise.name}
                    className="mb-2 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
                  >
                    <Text className="text-base font-bold text-white">
                      {exerciseLabel(exercise.name)}
                    </Text>
                    {RECORD_KINDS.map((kind) => {
                      const mark = exercise.marks[kind];
                      if (!mark) return null;
                      return (
                        <View
                          key={kind}
                          className="mt-1 flex-row justify-between"
                        >
                          <Text className="text-sm text-neutral-400">
                            {recordLabel(kind)}
                          </Text>
                          <Text
                            className="text-sm font-semibold text-amber-400"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            {formatValue(kind, mark.value)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ))}
              </>
            )}
          </>
        : null}
      </ScrollView>

      <ShareSheet
        visible={selected !== null}
        onClose={() => setSelected(null)}
        renderCard={(width, background) =>
          selected ?
            <WorkoutShareCard
              workoutName={selected.workoutName}
              dateLabel={formatCardDate(selected.startedAt)}
              durationSeconds={Math.max(
                0,
                Math.floor(
                  (new Date(selected.finishedAt).getTime() -
                    new Date(selected.startedAt).getTime()) /
                    1000,
                ),
              )}
              totalSets={selected.exercises.reduce(
                (n, e) => n + e.sets.length,
                0,
              )}
              // Como no treino original, o volume inclui o aquecimento
              totalVolume={selected.exercises.reduce(
                (sum, e) =>
                  sum +
                  e.warmupVolume +
                  e.sets.reduce((v, set) => v + set.weight * set.reps, 0),
                0,
              )}
              unitSystem={unitSystem}
              muscles={toShareMuscles(
                selected.exercises.map((e) => ({
                  name: e.name,
                  muscleGroup: e.muscleGroup,
                  sets: e.sets.length,
                })),
              )}
              exercises={toShareExercises(
                selected.exercises.map((e) => ({
                  name: e.name,
                  sets: e.sets,
                  hasRecord: hasRecord(selected, e),
                })),
              )}
              width={width}
              background={background}
            />
          : null
        }
      />
    </View>
  );
}
