import { View, Text, Pressable } from "react-native";
import { Workout } from "@/types/workout";

type WorkoutCardProps = {
  workout: Workout;
  lastDoneLabel: string;
  readiness?: number;
  onStart: () => void;
};

export default function WorkoutCard({
  workout,
  lastDoneLabel,
  readiness,
  onStart,
}: WorkoutCardProps) {
  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-4">
          <Text className="text-xl font-bold text-white">{workout.name}</Text>

          <Text className="mt-2 text-sm text-neutral-400">
            {workout.muscleGroups.length > 0 ?
              workout.muscleGroups.join(" • ")
            : "No muscle groups selected"}
          </Text>

          {readiness !== undefined && (
            <Text
              className={
                readiness >= 70 ?
                  "mt-2 text-sm font-semibold text-green-500"
                : "mt-2 text-sm font-semibold text-amber-500"
              }
            >
              Muscles {readiness}% recovered
            </Text>
          )}
        </View>

        <View className="rounded-xl bg-green-500/10 px-3 py-2">
          <Text className="font-bold text-green-500">
            {workout.estimatedTime} min
          </Text>
        </View>
      </View>

      <View className="mt-5 flex-row items-end border-t border-neutral-800 pt-4">
        <View className="mr-8">
          <Text className="text-xs text-neutral-500">EXERCISES</Text>

          <Text className="mt-1 text-base font-semibold text-white">
            {workout.exercises.length}
          </Text>
        </View>

        <View>
          <Text className="text-xs text-neutral-500">LAST TIME</Text>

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
          Start Workout
        </Text>
      </Pressable>
    </View>
  );
}
