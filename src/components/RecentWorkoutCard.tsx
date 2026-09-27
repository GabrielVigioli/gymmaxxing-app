import { Text, View } from "react-native";
import { WorkoutHistory } from "@/types/workoutHistory";
import { mockWorkouts } from "@/data/mockWorkouts";

type RecentWorkoutCardProps = {
  history: WorkoutHistory;
};

export default function RecentWorkoutCard({ history }: RecentWorkoutCardProps) {
  const workout = mockWorkouts.find(
    (workout) => workout.id === history.workoutId,
  );
  const sets = history.exercises.reduce(
    (total, exercise) => total + exercise.sets.length,
    0,
  );

  const totalRpe = history.exercises.reduce(
    (total, exercise) =>
      total + exercise.sets.reduce((sum, set) => sum + set.rpe, 0),
    0,
  );
  const mediumRpe = totalRpe / sets;

  return (
    <View className="flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
        <Text className="text-2xl">✅</Text>
      </View>

      <View className="flex-1">
        <Text className="text-lg font-bold text-white">{workout?.name}</Text>

        <Text className="mt-1 text-sm text-neutral-400">
          {workout?.muscleGroups.join(" • ")}
        </Text>

        <Text className="mt-2 text-xs text-neutral-500">
          {history.exercises.length} exercises • {sets} sets
        </Text>
      </View>

      <View className="items-end">
        <Text className="text-sm font-semibold text-white">{history.date}</Text>

        <Text className="mt-1 text-xs text-neutral-500">
          {history.duration} min
        </Text>

        <View className="mt-2 rounded-lg bg-green-500/10 px-2 py-1">
          <Text className="text-xs font-bold text-green-500">
            RPE {mediumRpe.toFixed(1)}
          </Text>
        </View>
      </View>
    </View>
  );
}
