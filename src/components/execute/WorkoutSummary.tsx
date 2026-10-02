import { View, Text, Pressable, ScrollView } from "react-native";
import { useEffect, useState } from "react";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { ExerciseSession } from "@/types/workoutSession";
import { formatTime } from "@/utils/formatTime";
import { usePreferences } from "@/lib/preferences";
import {
  formatVolume,
  formatWeight,
  kgToLbs,
  weightUnit,
} from "@/utils/units";
import { PreviousWorkout } from "@/lib/workoutContext";
import {
  BeatenRecord,
  recordLabel,
} from "@/utils/personalRecords";
import { Week } from "@/types/week";
import MuscleBody, { TRAINED_COLORS } from "@/components/MuscleBody";
import {
  effectiveSets,
  formatMuscleSets,
  sumMuscleSets,
  toIntensityLevels,
} from "@/utils/muscleWork";
import ShareWorkoutSheet from "@/components/share/ShareWorkoutSheet";
import { toShareExercises, toShareMuscles } from "@/components/share/WorkoutShareCard";
import { formatCardDate } from "@/utils/formatSessionDate";
import { exerciseLabel, muscleLabel, tr, useI18n } from "@/i18n";

type WorkoutSummaryProps = {
  workoutName: string;
  durationSeconds: number;
  totalSets: number;
  totalVolume: number;
  exercises: ExerciseSession[];
  personalRecords: { name: string; records: BeatenRecord[] }[];
  previous: PreviousWorkout | null;
  week: Week;
  syncPending?: boolean;
  onDone: () => void;
};

function DeltaStat({
  label,
  text,
  positive,
}: {
  label: string;
  text: string;
  positive: boolean | null;
}) {
  return (
    <View className="flex-1 items-center">
      <Text
        className={
          positive === true ? "text-base font-bold text-green-500"
          : positive === false ?
            "text-base font-bold text-neutral-400"
          : "text-base font-bold text-white"
        }
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {text}
      </Text>
      <Text className="mt-1 text-xs text-neutral-500">{label}</Text>
    </View>
  );
}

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
    if (!animate) {
      setValue(target);
      return;
    }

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

  return value;
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-4">
      <Text
        className="text-xl font-bold text-white"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Text className="mt-1 text-xs text-neutral-500">{label}</Text>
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
  syncPending = false,
  onDone,
}: WorkoutSummaryProps) {
  const { t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [shareVisible, setShareVisible] = useState(false);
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

  const comparison = getComparison(totalVolume);
  const recordCount = personalRecords.reduce(
    (acc, item) => acc + item.records.length,
    0,
  );
  const formatRecord = (record: BeatenRecord, value: number) =>
    record.kind === "volume" ?
      formatVolume(value, unitSystem)
    : formatWeight(value, unitSystem);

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
            <View className="mb-5 h-20 w-20 items-center justify-center rounded-full bg-green-500">
              <Text className="text-4xl font-bold text-white">✓</Text>
            </View>
          </Animated.View>

          <Text className="text-center text-2xl font-bold text-white">
            {t.execute.summary.complete(workoutName)}
          </Text>
          <Text className="mt-2 text-center text-base text-neutral-400">
            {allSetsDone ?
              t.execute.summary.allDone
            : t.execute.summary.showedUp}
          </Text>
        </View>

        <View className="mt-10 items-center">
          <Text
            className="text-6xl font-bold text-green-500"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {displayedVolume.toLocaleString()}
          </Text>
          <Text className="mt-1 text-lg font-semibold text-white">
            {t.execute.summary.lifted(weightUnit(unitSystem))}
          </Text>
          {comparison && (
            <Text className="mt-2 text-sm text-neutral-500">{comparison}</Text>
          )}

          {previous ?
            <View
              className={
                volumeDelta >= 0 ?
                  "mt-4 rounded-full bg-green-500/15 px-4 py-2"
                : "mt-4 rounded-full bg-neutral-800 px-4 py-2"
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
          : <Text className="mt-4 text-center text-sm text-neutral-400">
              {t.execute.summary.firstTime(workoutName)}
            </Text>
          }
        </View>

        <View className="mt-10 flex-row gap-3">
          <StatTile
            label={t.execute.summary.duration}
            value={formatTime(durationSeconds)}
          />
          <StatTile label={t.execute.summary.sets} value={String(totalSets)} />
          <StatTile
            label={t.execute.summary.exercises}
            value={`${completedExercises}/${exercises.length}`}
          />
        </View>

        {previous && (
          <View className="mt-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4">
            <Text className="mb-3 text-xs text-neutral-500">
              {t.execute.summary.comparedTo(workoutName)}
            </Text>
            <View className="flex-row">
              <DeltaStat
                label={t.execute.summary.volume}
                text={`${volumeDelta >= 0 ? "+" : "−"}${formatVolume(Math.abs(volumeDelta), unitSystem)}`}
                positive={volumeDelta > 0 ? true : volumeDelta < 0 ? false : null}
              />
              <DeltaStat
                label={t.execute.summary.sets}
                text={`${setsDelta >= 0 ? "+" : "−"}${Math.abs(setsDelta)}`}
                positive={setsDelta > 0 ? true : setsDelta < 0 ? false : null}
              />
              <DeltaStat
                label={t.execute.summary.time}
                text={
                  minutesDelta === 0 ?
                    t.execute.summary.same
                  : t.execute.summary.minutes(
                      Math.abs(minutesDelta),
                      minutesDelta < 0,
                    )
                }
                positive={null}
              />
            </View>
          </View>
        )}

        {personalRecords.length > 0 && (
          <View className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
            <Text className="mb-3 text-base font-bold text-white">
              🏆 {t.execute.summary.newPrs(recordCount)}
            </Text>
            {personalRecords.map((item) => (
              <View key={item.name} className="mb-3">
                <Text className="mb-1 text-sm font-semibold text-white">
                  {exerciseLabel(item.name)}
                </Text>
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
        )}

        <View className="mt-4 flex-row items-center rounded-2xl border border-orange-500/40 bg-orange-500/10 p-4">
          <Text className="mr-3 text-3xl">🔥</Text>
          <View className="flex-1">
            <Text className="text-base font-bold text-white">
              {t.execute.summary.workoutThisWeek(week.workoutsThisWeek)}
            </Text>
            <Text className="mt-0.5 text-sm text-neutral-400">
              {week.streak <= 1 ?
                t.execute.summary.startStreak
              : t.execute.summary.streak(week.streak)}
            </Text>
          </View>
        </View>

        {bestSet && (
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
              {formatWeight(bestSet.weight, unitSystem)} × {bestSet.reps}
            </Text>
          </View>
        )}

        {workedGroups.length > 0 && (
          <View className="mt-8 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
            <Text className="mb-4 text-lg font-bold text-white">
              {t.execute.summary.musclesWorked}
            </Text>
            <MuscleBody
              intensityByGroup={muscleIntensity}
              colors={TRAINED_COLORS}
              scale={0.7}
            />
            <View className="mt-4 flex-row flex-wrap gap-2">
              {workedGroups.map(([group, sets]) => (
                <View
                  key={group}
                  className="rounded-full border border-neutral-800 bg-[#0A0A0A] px-3 py-1.5"
                >
                  <Text
                    className={
                      sets.direct > 0 ?
                        "text-xs font-semibold text-neutral-300"
                      : "text-xs font-semibold text-neutral-500"
                    }
                  >
                    {muscleLabel(group)}, {formatMuscleSets(sets)}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <Text className="mt-8 mb-3 text-lg font-bold text-white">
          {t.execute.summary.exercises}
        </Text>

        {exercises.map((exercise) => (
          <View
            key={exercise.id}
            className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
          >
            <View className="flex-row items-center justify-between">
              <Text className="flex-1 pr-3 text-base font-bold text-white">
                {exerciseLabel(exercise.name)}
              </Text>
              <Text
                className={
                  exercise.sets.length > 0 ?
                    "text-sm font-semibold text-green-500"
                  : "text-sm font-semibold text-neutral-500"
                }
              >
                {exercise.sets.length > 0 ?
                  t.progress.session.setsDone(
                    exercise.sets.length,
                    exercise.targetSets,
                  )
                : t.progress.session.skipped}
              </Text>
            </View>

            {exercise.sets.map((set) => (
              <View
                key={set.id}
                className="mt-2 flex-row items-center justify-between"
              >
                <Text className="text-sm text-neutral-500">
                  {t.progress.session.set(set.setNumber)}
                </Text>
                <Text
                  className="text-sm font-semibold text-neutral-300"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {formatWeight(set.weight, unitSystem)} × {set.reps}
                </Text>
                <Text className="text-sm text-neutral-500">RPE {set.rpe}</Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      <View className="border-t border-neutral-900 px-5 pb-10 pt-4">
        {syncPending && (
          <Text className="mb-3 text-center text-sm text-amber-400">
            {t.execute.summary.savedOffline}
          </Text>
        )}
        <Pressable
          onPress={() => setShareVisible(true)}
          accessibilityRole="button"
          className="mb-3 rounded-2xl border border-neutral-700 py-4 active:opacity-70"
        >
          <Text className="text-center text-base font-bold text-white">
            {t.progress.session.share}
          </Text>
        </Pressable>
        <Pressable
          onPress={onDone}
          className="rounded-2xl bg-green-500 py-4 active:opacity-80"
        >
          <Text className="text-center text-lg font-bold text-white">
            {t.common.done}
          </Text>
        </Pressable>
      </View>

      <ShareWorkoutSheet
        visible={shareVisible}
        onClose={() => setShareVisible(false)}
        card={{
          workoutName,
          dateLabel: formatCardDate(finishedAt),
          durationSeconds,
          totalSets,
          totalVolume,
          unitSystem,
          muscles: toShareMuscles(
            exercises.map((exercise) => ({
              name: exercise.name,
              muscleGroup: exercise.muscleGroup,
              sets: exercise.sets.length,
            })),
          ),
          exercises: toShareExercises(
            exercises.map((exercise) => ({
              name: exercise.name,
              sets: exercise.sets,
              hasRecord: personalRecords.some(
                (item) => item.name === exercise.name,
              ),
            })),
          ),
        }}
      />
    </View>
  );
}
