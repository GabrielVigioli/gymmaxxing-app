import { View, Text, Pressable, ScrollView } from "react-native";
import { useEffect, useState } from "react";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { ExerciseSession, SetLog } from "@/types/workoutSession";
import { suggestProgression } from "@/utils/progression";
import { formatTime } from "@/utils/formatTime";
import { isBodyweight } from "@/data/exercises";
import { usePreferences } from "@/lib/preferences";
import SessionCoachCard from "@/components/coach/SessionCoachCard";
import {
  formatVolume,
  formatLoad,
  formatWeight,
  kgToLbs,
  weightUnit,
} from "@/utils/units";
import { PreviousWorkout } from "@/lib/workoutContext";
import { BeatenRecord, recordLabel } from "@/utils/personalRecords";
import { Week } from "@/types/week";
import MuscleBody, { TRAINED_COLORS } from "@/components/MuscleBody";
import {
  effectiveSets,
  sumMuscleSets,
  toIntensityLevels,
} from "@/utils/muscleWork";
import ShareSheet from "@/components/share/ShareSheet";
import WorkoutShareCard, {
  toShareExercises,
  toShareMuscles,
} from "@/components/share/WorkoutShareCard";
import PrShareCard, { PrShareItem } from "@/components/share/PrShareCard";
import { formatCardDate } from "@/utils/formatSessionDate";
import { exerciseLabel, getLanguage, muscleLabel, tr, useI18n } from "@/i18n";

type WorkoutSummaryProps = {
  workoutName: string;
  durationSeconds: number;
  totalSets: number;
  totalVolume: number;
  exercises: ExerciseSession[];
  personalRecords: { name: string; records: BeatenRecord[] }[];
  previous: PreviousWorkout | null;
  week: Week;
  goal?: number; // treinos por semana; 0 = sem meta
  syncPending?: boolean;
  // Id do treino salvo, para o coach
  sessionId: string;
  onDone: () => void;
};

const COUNT_UP_MS = 1400;

const comparisons = [
  { name: "elephant", kg: 6000 },
  { name: "car", kg: 1500 },
  { name: "piano", kg: 400 },
] as const;

const getComparison = (volume: number) => {
  const match = comparisons.find((item) => volume >= item.kg);
  if (!match) return null;

  const count = Math.round(volume / match.kg);
  return tr().execute.summary.comparison(count, match.name);
};

function useCountUp(target: number, animate: boolean) {
  const [value, setValue] = useState(animate ? 0 : target);

  useEffect(() => {
    if (!animate) return;

    let frame: number;
    const start = Date.now();

    const tick = () => {
      const progress = Math.min(1, (Date.now() - start) / COUNT_UP_MS);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      }
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, animate]);

  // Sem animação mostra o alvo direto (sem precisar sincronizar o estado)
  return animate ? value : target;
}

function StatTile({
  label,
  value,
  delta,
  positive,
}: {
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
}) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] px-2 py-3">
      <Text
        className="text-xl font-bold text-white"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Text className="mt-0.5 text-xs text-neutral-500">{label}</Text>
      {delta && (
        <Text
          className={
            positive ?
              "mt-1 text-xs font-bold text-green-500"
            : "mt-1 text-xs font-semibold text-neutral-400"
          }
          numberOfLines={1}
        >
          {delta}
        </Text>
      )}
    </View>
  );
}

export default function WorkoutSummary({
  workoutName,
  durationSeconds,
  totalSets,
  totalVolume,
  exercises,
  personalRecords,
  previous,
  week,
  goal = 0,
  syncPending = false,
  sessionId,
  onDone,
}: WorkoutSummaryProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [shareVisible, setShareVisible] = useState(false);
  // PRs no cartão: um exercício ou todos do treino
  const [prShare, setPrShare] = useState<PrShareItem[] | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpanded = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  // Data fixada na montagem: o resumo aparece logo após terminar o treino
  const [finishedAt] = useState(() => new Date().toISOString());
  const { unitSystem } = usePreferences();
  const volumeInUnit =
    unitSystem === "imperial" ? kgToLbs(totalVolume) : totalVolume;
  const displayedVolume = useCountUp(Math.round(volumeInUnit), !reduceMotion);
  const checkScale = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    if (!reduceMotion) {
      checkScale.value = withSpring(1, { damping: 20, stiffness: 240 });
    }
  }, []);

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
  }));

  const completedExercises = exercises.filter(
    (exercise) => exercise.sets.length > 0,
  ).length;
  const allSetsDone = exercises.every(
    (exercise) => exercise.sets.length >= exercise.targetSets,
  );

  const bestSet = exercises
    .flatMap((exercise) =>
      exercise.sets.map((set) => ({ ...set, exerciseName: exercise.name })),
    )
    .reduce<{ weight: number; reps: number; exerciseName: string } | null>(
      (best, set) =>
        (
          !best ||
          set.weight > best.weight ||
          (set.weight === best.weight && set.reps > best.reps)
        ) ?
          set
        : best,
      null,
    );

  // Sugestão para a próxima vez a partir das séries de hoje (3 exercícios no máximo)
  const nextTime = exercises
    .filter((exercise) => exercise.sets.length > 0)
    .flatMap((exercise) => {
      const suggestion = suggestProgression(
        exercise.sets.map((set) => ({
          setNumber: set.setNumber,
          weight: set.weight,
          reps: set.reps,
          rpe: set.rpe,
          flag: set.flag,
          flagReps: set.flagReps,
        })),
        exercise.targetReps,
        unitSystem,
      );
      return suggestion ? [{ name: exercise.name, suggestion }] : [];
    })
    .slice(0, 3);

  const comparison = getComparison(totalVolume);
  const recordCount = personalRecords.reduce(
    (acc, item) => acc + item.records.length,
    0,
  );
  const formatRecord = (record: BeatenRecord, value: number) =>
    record.kind === "volume" ?
      formatVolume(value, unitSystem)
    : formatWeight(value, unitSystem);

  const toPrItem = (item: {
    name: string;
    records: BeatenRecord[];
  }): PrShareItem => ({
    exerciseName: exerciseLabel(item.name),
    records: item.records.map((record) => ({
      label: recordLabel(record.kind),
      current: formatRecord(record, record.current),
      previous: formatRecord(record, record.previous),
      gain: `+${formatRecord(record, record.current - record.previous)}`,
      showLabel: record.kind !== "weight",
    })),
  });

  const volumeDelta = previous ? totalVolume - previous.volume : 0;
  const minutesDelta =
    previous ?
      Math.round((durationSeconds - previous.durationSeconds) / 60)
    : 0;
  const setsDelta = previous ? totalSets - previous.totalSets : 0;

  // Inclui os músculos secundários (ex.: remada também pinta traps)
  const workedGroups = Object.entries(
    sumMuscleSets(
      exercises.map((exercise) => ({
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        sets: exercise.sets.length,
      })),
    ),
  )
    .filter(([, sets]) => effectiveSets(sets) > 0)
    .sort((a, b) => effectiveSets(b[1]) - effectiveSets(a[1]));
  const muscleIntensity = toIntensityLevels(
    Object.fromEntries(
      workedGroups.map(([group, sets]) => [group, effectiveSets(sets)]),
    ),
    TRAINED_COLORS.length,
  );

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-20">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-6"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center">
          <Animated.View style={checkStyle}>
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-green-500">
              <Text className="text-3xl font-bold text-white">✓</Text>
            </View>
          </Animated.View>

          <Text className="text-center text-2xl font-bold text-white">
            {t.execute.summary.complete(workoutName)}
          </Text>
          <Text className="mt-1 text-center text-base text-neutral-400">
            {allSetsDone ?
              t.execute.summary.allDone
            : t.execute.summary.showedUp}
          </Text>
        </View>

        <View className="mt-8 items-center">
          <Text
            className="text-6xl font-bold text-green-500"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {displayedVolume.toLocaleString(getLanguage())}
          </Text>
          <Text className="mt-1 text-lg font-semibold text-white">
            {t.execute.summary.lifted(weightUnit(unitSystem))}
          </Text>
          {comparison && (
            <Text className="mt-1 text-sm text-neutral-500">{comparison}</Text>
          )}

          {previous ?
            <View
              className={
                volumeDelta >= 0 ?
                  "mt-3 rounded-full bg-green-500/15 px-4 py-2"
                : "mt-3 rounded-full bg-neutral-800 px-4 py-2"
              }
            >
              <Text
                className={
                  volumeDelta >= 0 ?
                    "text-sm font-bold text-green-400"
                  : "text-sm font-bold text-neutral-300"
                }
              >
                {volumeDelta >= 0 ? "↑" : "↓"}{" "}
                {t.execute.summary.vsLastTime(
                  formatVolume(Math.abs(volumeDelta), unitSystem),
                )}
              </Text>
            </View>
          : <Text className="mt-3 text-center text-sm text-neutral-400">
              {t.execute.summary.firstTime(workoutName)}
            </Text>
          }
        </View>

        <View className="mt-6 flex-row gap-3">
          <StatTile
            label={t.execute.summary.duration}
            value={formatTime(durationSeconds)}
            delta={
              previous && minutesDelta !== 0 ?
                t.execute.summary.minutes(
                  Math.abs(minutesDelta),
                  minutesDelta < 0,
                )
              : undefined
            }
          />
          <StatTile
            label={t.execute.summary.sets}
            value={String(totalSets)}
            delta={
              previous && setsDelta !== 0 ?
                `${setsDelta > 0 ? "+" : "−"}${Math.abs(setsDelta)}`
              : undefined
            }
            positive={setsDelta > 0}
          />
          <StatTile
            label={t.execute.summary.exercises}
            value={`${completedExercises}/${exercises.length}`}
          />
        </View>

        {/* Uma só vitrine de troféu: PRs ou, sem PR, a melhor série */}
        {personalRecords.length > 0 ?
          <View className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="flex-1 pr-3 text-base font-bold text-white">
                🏆 {t.execute.summary.newPrs(recordCount)}
              </Text>
              {personalRecords.length > 1 && (
                <Pressable
                  onPress={() => setPrShare(personalRecords.map(toPrItem))}
                  accessibilityRole="button"
                  hitSlop={8}
                  className="flex-row items-center rounded-full bg-amber-500 px-3 py-1.5 active:opacity-80"
                >
                  <Ionicons name="share-outline" size={14} color="#0A0A0A" />
                  <Text className="ml-1 text-xs font-bold text-[#0A0A0A]">
                    {t.progress.session.sharePrAll}
                  </Text>
                </Pressable>
              )}
            </View>
            {personalRecords.map((item) => (
              <View key={item.name} className="mb-3">
                <View className="mb-1 flex-row items-center justify-between">
                  <Text className="flex-1 pr-3 text-sm font-semibold text-white">
                    {exerciseLabel(item.name)}
                  </Text>
                  <Pressable
                    onPress={() => setPrShare([toPrItem(item)])}
                    accessibilityRole="button"
                    accessibilityLabel={t.progress.session.sharePr}
                    hitSlop={8}
                    className="flex-row items-center rounded-full bg-amber-500/20 px-3 py-1 active:opacity-70"
                  >
                    <Ionicons name="share-outline" size={14} color="#fbbf24" />
                    <Text className="ml-1 text-xs font-bold text-amber-400">
                      {t.progress.session.sharePr}
                    </Text>
                  </Pressable>
                </View>
                {item.records.map((record) => (
                  <View
                    key={record.kind}
                    className="mt-1 flex-row items-center justify-between"
                  >
                    <Text className="text-sm text-neutral-500">
                      {recordLabel(record.kind)}
                    </Text>
                    <Text
                      className="text-sm text-neutral-400"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatRecord(record, record.previous)} →{" "}
                      <Text className="font-bold text-amber-400">
                        {formatRecord(record, record.current)}
                      </Text>
                    </Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        : bestSet && (
            <View className="mt-4 flex-row items-center rounded-2xl border border-green-500/40 bg-green-500/10 p-4">
              <Text className="mr-3 text-2xl">🏆</Text>
              <View className="flex-1">
                <Text className="text-sm text-green-400">
                  {t.execute.summary.bestSet}
                </Text>
                <Text className="mt-0.5 text-base font-bold text-white">
                  {exerciseLabel(bestSet.exerciseName)}
                </Text>
              </View>
              <Text
                className="text-lg font-bold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {formatLoad(
                  bestSet.weight,
                  unitSystem,
                  isBodyweight(bestSet.exerciseName),
                )}{" "}
                × {bestSet.reps}
              </Text>
            </View>
          )
        }

        {/* Coach (conta liberada) avalia o treino; sem coach, fecha o ciclo com a
            carga sugerida para a próxima vez, já com o esforço informado */}
        <SessionCoachCard
          sessionId={syncPending ? null : sessionId}
          auto
          fallback={
            nextTime.length > 0 && (
              <View className="mt-4 rounded-2xl border border-neutral-800 bg-[#151515] p-4">
                <Text className="mb-3 text-base font-bold text-white">
                  {t.execute.summary.nextTime}
                </Text>
                {nextTime.map(({ name, suggestion }, index) => (
                  <View
                    key={name}
                    className={
                      index === 0 ?
                        "flex-row items-center justify-between"
                      : "mt-3 flex-row items-center justify-between border-t border-neutral-800 pt-3"
                    }
                  >
                    <View className="flex-1 pr-3">
                      <Text
                        className="text-sm font-semibold text-white"
                        numberOfLines={1}
                      >
                        {exerciseLabel(name)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-green-400">
                        {t.stats.suggestion.labels[suggestion.kind]}
                      </Text>
                    </View>
                    <Text
                      className="text-base font-bold text-white"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {suggestion.weight > 0 || isBodyweight(name) ?
                        `${formatLoad(suggestion.weight, unitSystem, isBodyweight(name))} × ${suggestion.reps}`
                      : t.execute.repsChip(suggestion.reps)}
                    </Text>
                  </View>
                ))}
              </View>
            )
          }
        />

        <View className="mt-4 flex-row items-center rounded-2xl border border-orange-500/40 bg-orange-500/10 px-4 py-3">
          <Text className="mr-3 text-2xl">🔥</Text>
          <View className="flex-1">
            <Text className="text-sm font-bold text-white">
              {goal > 0 && week.workoutsThisWeek === goal ?
                t.execute.summary.goalMet
              : t.execute.summary.workoutThisWeek(week.workoutsThisWeek)}
            </Text>
            <Text className="mt-0.5 text-xs text-neutral-400">
              {goal > week.workoutsThisWeek ?
                t.execute.summary.toGoal(goal - week.workoutsThisWeek)
              : week.streak <= 1 ?
                t.execute.summary.startStreak
              : t.execute.summary.streak(week.streak)}
            </Text>
          </View>
        </View>

        {workedGroups.length > 0 && (
          <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-4">
            <Text className="mb-2 text-base font-bold text-white">
              {t.execute.summary.musclesWorked}
            </Text>
            {/* Corpo centralizado, nomes dos músculos embaixo */}
            <MuscleBody
              intensityByGroup={muscleIntensity}
              colors={TRAINED_COLORS}
              scale={0.55}
            />
            <View className="mt-3 flex-row flex-wrap justify-center">
              {workedGroups.slice(0, 6).map(([group, sets]) => (
                <View
                  key={group}
                  className="flex-row items-center py-1"
                  style={{ marginHorizontal: 8 }}
                >
                  <View
                    className="mr-2 h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: sets.direct > 0 ? "#22c55e" : "#525252",
                    }}
                  />
                  <Text
                    className={
                      sets.direct > 0 ?
                        "text-sm font-semibold text-neutral-200"
                      : "text-sm text-neutral-500"
                    }
                  >
                    {muscleLabel(group)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text className="mt-6 mb-3 text-base font-bold text-white">
          {t.execute.summary.exercises}
        </Text>

        {exercises.map((exercise) => {
          const open = expanded.has(exercise.id);
          const top = exercise.sets.reduce<SetLog | null>(
            (best, set) =>
              (
                !best ||
                set.weight > best.weight ||
                (set.weight === best.weight && set.reps > best.reps)
              ) ?
                set
              : best,
            null,
          );

          return (
            <Pressable
              key={exercise.id}
              onPress={() => toggleExpanded(exercise.id)}
              disabled={exercise.sets.length === 0 && !exercise.warmups?.length}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              className="mb-2 rounded-2xl border border-neutral-800 bg-[#151515] p-4 active:opacity-80"
            >
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-base font-bold text-white">
                    {exerciseLabel(exercise.name)}
                  </Text>
                  <Text className="mt-0.5 text-sm text-neutral-400">
                    {exercise.sets.length > 0 && top ?
                      `${t.progress.session.setsDone(exercise.sets.length, exercise.targetSets)} · ${formatLoad(top.weight, unitSystem, isBodyweight(exercise.name))} × ${top.reps}`
                    : t.progress.session.skipped}
                    {exercise.warmups?.length ?
                      ` · +${exercise.warmups.length} ${t.execute.warmup.add.toLowerCase()}`
                    : ""}
                  </Text>
                </View>
                {(exercise.sets.length > 0 || !!exercise.warmups?.length) && (
                  <Ionicons
                    name={open ? "chevron-up" : "chevron-down"}
                    size={18}
                    color="#737373"
                  />
                )}
              </View>

              {open &&
                [
                  ...(exercise.warmups ?? []).map((set) => ({
                    set,
                    warm: true,
                  })),
                  ...exercise.sets.map((set) => ({ set, warm: false })),
                ].map(({ set, warm }) => (
                  <View key={set.id} className="mt-2 flex-row items-center">
                    <Text
                      className={
                        warm ?
                          "flex-1 text-sm text-amber-400"
                        : "flex-1 text-sm text-neutral-500"
                      }
                    >
                      {warm ?
                        t.execute.warmup.title(set.setNumber)
                      : t.progress.session.set(set.setNumber)}
                    </Text>
                    <Text
                      className="text-sm font-semibold text-neutral-300"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatLoad(
                        set.weight,
                        unitSystem,
                        isBodyweight(exercise.name),
                      )}{" "}
                      × {set.reps}
                    </Text>
                    <Text className="flex-1 text-right text-sm text-neutral-500">
                      {[
                        set.flag && t.execute.setFlag[set.flag],
                        set.rpe !== null && `RPE ${set.rpe}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                ))}
            </Pressable>
          );
        })}
      </ScrollView>

      <View className="border-t border-neutral-900 px-5 pb-8 pt-3">
        {syncPending && (
          <Text className="mb-3 text-center text-sm text-amber-400">
            {t.execute.summary.savedOffline}
          </Text>
        )}
        <Pressable
          onPress={() => setShareVisible(true)}
          accessibilityRole="button"
          className="flex-row items-center justify-center rounded-2xl bg-green-500 py-4 active:opacity-80"
        >
          <Ionicons name="share-outline" size={20} color="#fff" />
          <Text className="ml-2 text-center text-lg font-bold text-white">
            {t.progress.session.share}
          </Text>
        </Pressable>
        <Pressable onPress={onDone} className="mt-2 py-3 active:opacity-70">
          <Text className="text-center text-base font-semibold text-neutral-400">
            {t.common.done}
          </Text>
        </Pressable>
      </View>

      <ShareSheet
        visible={prShare !== null}
        onClose={() => setPrShare(null)}
        shareLabel={t.progress.session.sharePr}
        renderCard={(width, background) =>
          prShare && (
            <PrShareCard
              title={workoutName}
              dateLabel={formatCardDate(finishedAt)}
              items={prShare}
              width={width}
              background={background}
            />
          )
        }
      />

      <ShareSheet
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        renderCard={(width, background) => (
          <WorkoutShareCard
            workoutName={workoutName}
            dateLabel={formatCardDate(finishedAt)}
            streak={week.streak}
            durationSeconds={durationSeconds}
            totalSets={totalSets}
            totalVolume={totalVolume}
            unitSystem={unitSystem}
            muscles={toShareMuscles(
              exercises.map((exercise) => ({
                name: exercise.name,
                muscleGroup: exercise.muscleGroup,
                sets: exercise.sets.length,
              })),
            )}
            exercises={toShareExercises(
              exercises.map((exercise) => ({
                name: exercise.name,
                sets: exercise.sets,
                hasRecord: personalRecords.some(
                  (item) => item.name === exercise.name,
                ),
              })),
            )}
            width={width}
            background={background}
          />
        )}
      />
    </View>
  );
}
