import { Modal, View, Text, Pressable, ScrollView } from "react-native";
import { Workout } from "@/types/workout";
import { usePreferences } from "@/lib/preferences";
import { formatWeight } from "@/utils/units";

type WorkoutDetailModalProps = {
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onStart: () => void;
  workout: Workout;
};

export default function WorkoutDetailModal({
  visible,
  onClose,
  onEdit,
  onStart,
  workout,
}: WorkoutDetailModalProps) {
  const { unitSystem } = usePreferences();

  return (
    <Modal visible={visible} animationType="slide">
      <View className="flex-1 bg-[#0A0A0A] pt-20">
        <View className="flex-row items-start justify-between px-5 pb-4">
          <View className="flex-1 pr-4">
            <Text className="text-3xl font-bold text-white">
              {workout.name}
            </Text>
            <Text className="mt-2 text-sm text-neutral-400">
              {workout.muscleGroups.length > 0 ?
                workout.muscleGroups.join(" • ")
              : "No muscle groups selected"}
            </Text>
          </View>

          <Pressable
            onPress={onClose}
            className="h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-80"
          >
            <Text className="text-base font-bold text-white">✕</Text>
          </Pressable>
        </View>

        <View className="mb-6 flex-row gap-3 px-5">
          <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-4">
            <Text className="text-lg font-bold text-white">
              {workout.exercises.length}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">Exercises</Text>
          </View>

          <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-4">
            <Text className="text-lg font-bold text-white">
              {workout.estimatedTime} min
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              Estimated Time
            </Text>
          </View>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="px-5"
          showsVerticalScrollIndicator={false}
        >
          <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
            Exercises
          </Text>

          {workout.exercises.length === 0 ?
            <View className="items-center justify-center rounded-2xl border border-neutral-800 bg-[#151515] py-10">
              <Text className="text-3xl">🏋️</Text>
              <Text className="mt-3 text-base font-semibold text-white">
                No exercises yet
              </Text>
            </View>
          : workout.exercises.map((exercise, index) => (
              <View
                key={exercise.id}
                className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
              >
                <View className="flex-row items-center">
                  <Text className="mr-3 text-sm font-bold text-green-500">
                    {String(index + 1).padStart(2, "0")}
                  </Text>

                  <Text className="flex-1 text-base font-bold text-white">
                    {exercise.name}
                  </Text>
                </View>

                <Text className="mt-2 ml-8 text-sm text-neutral-400">
                  {exercise.targetSets} sets × {exercise.targetReps} reps
                  {exercise.targetWeight ?
                    ` • ${formatWeight(exercise.targetWeight, unitSystem)}`
                  : ""}
                </Text>
              </View>
            ))
          }
        </ScrollView>

        <View className="gap-3 px-5 pb-10 pt-4">
          <Pressable
            onPress={onStart}
            className="rounded-2xl bg-green-500 py-4 active:opacity-80"
          >
            <Text className="text-center text-lg font-bold text-white">
              Start Workout
            </Text>
          </Pressable>

          <Pressable
            onPress={onEdit}
            className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
          >
            <Text className="text-center text-lg font-bold text-white">
              Edit Workout
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
