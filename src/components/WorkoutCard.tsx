import { View, Text, Pressable } from "react-native";
import { Workout } from "@/types/workout";
import { muscleLabel, useI18n } from "@/i18n";

type WorkoutCardProps = {
  workout: Workout;
  lastDoneLabel: string;
  readiness?: number;
  // "Ainda cansados: Peito 55%": só quando algum músculo do treino não recuperou
  tiredLabel?: string;
  onStart: () => void;
};

export default function WorkoutCard({
  workout,
  lastDoneLabel,
  readiness,
  tiredLabel,
  onStart,
}: WorkoutCardProps) {
  const { t } = useI18n();

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-4">
          <Text className="text-xl font-bold text-white">{workout.name}</Text>

          <Text className="mt-2 text-sm text-neutral-400">
            {workout.muscleGroups.length > 0 ?
              workout.muscleGroups.map(muscleLabel).join(" • ")
            : t.home.workoutCard.noMuscles}
          </Text>

          {readiness !== undefined && (
            <Text
              className={
                readiness >= 70 ?
                  "mt-2 text-sm font-semibold text-green-500"
                : "mt-2 text-sm font-semibold text-amber-500"
              }
            >
              {t.home.workoutCard.recovered(readiness)}
            </Text>
          )}
          {tiredLabel && (
            <Text className="mt-1 text-xs text-amber-300">{tiredLabel}</Text>
          )}
        </View>

        <View className="rounded-xl bg-green-500/10 px-3 py-2">
          <Text className="font-bold text-green-500">
            {workout.estimatedTime} {t.common.min}
          </Text>
        </View>
      </View>

      <View className="mt-5 flex-row items-end border-t border-neutral-800 pt-4">
        <View className="mr-8">
          <Text className="text-xs text-neutral-500">
            {t.home.workoutCard.exercises}
          </Text>

          <Text className="mt-1 text-base font-semibold text-white">
            {workout.exercises.length}
          </Text>
        </View>

        <View>
          <Text className="text-xs text-neutral-500">
            {t.home.workoutCard.lastTime}
          </Text>

          <Text className="mt-1 text-base font-semibold text-white">
            {lastDoneLabel}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onStart}
        className="mt-5 rounded-2xl bg-green-500 py-4 active:opacity-80"
      >
        <Text className="text-center text-lg font-bold text-white">
          {t.home.workoutCard.start}
        </Text>
      </Pressable>
    </View>
  );
}
