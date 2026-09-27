import { View, Pressable, Text, ScrollView } from "react-native";

import { WorkoutExercise } from "@/types/workoutExercise";

type WorkoutReviewProps = {
  hide: () => void;
  onBack: () => void;
  name: string;
  selectedMuscles: string[];
  exercisesAdded: WorkoutExercise[];
  createWorkout: () => void;
  buttonText: string;
};

export default function WorkoutReview({
  onBack,
  hide,
  name,
  selectedMuscles,
  exercisesAdded,
  createWorkout,
  buttonText,
}: WorkoutReviewProps) {
  return (
    <View className="flex-1 bg-background p-4">
      <Text className="mt-20 mb-8 text-3xl font-bold text-white">
        Review Workout
      </Text>

      <ScrollView className="flex-1">
        {/* Workout Card */}
        <View className="mb-5 rounded-2xl bg-[#202020] p-5">
          <Text className="mb-2 text-sm font-bold text-[#A1A1AA]">WORKOUT</Text>

          <Text className="text-2xl font-bold text-white">{name}</Text>

          <Text className="mt-3 text-base text-[#A1A1AA]">
            {selectedMuscles.length > 0 ?
              selectedMuscles.join(" • ")
            : "No muscle groups added"}
          </Text>
        </View>

        {/* Exercises Card */}
        <View className="rounded-2xl bg-[#202020] p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-white">Exercises</Text>

            <Text className="text-sm font-bold text-[#A1A1AA]">
              {exercisesAdded.length}
            </Text>
          </View>

          {exercisesAdded.length === 0 ?
            <Text className="text-base font-semibold text-white">
              No exercises added yet 🏋️
            </Text>
          : exercisesAdded.map((exercise, index) => (
              <View
                key={exercise.id}
                className="mb-3 rounded-xl bg-[#303030] p-4"
              >
                <View className="flex-row items-center">
                  <Text className="mr-3 text-sm font-bold text-[#FF6B00]">
                    {String(index + 1).padStart(2, "0")}
                  </Text>

                  <Text className="flex-1 text-base font-bold text-white">
                    {exercise.name}
                  </Text>
                </View>

                <Text className="mt-2 ml-8 text-sm text-[#A1A1AA]">
                  {exercise.targetSets} sets × {exercise.targetReps} reps
                  {exercise.targetWeight ?
                    ` • ${exercise.targetWeight} kg`
                  : ""}
                </Text>
              </View>
            ))
          }
        </View>
      </ScrollView>

      {/* Buttons */}
      <View className="mt-4 mb-12 flex-row justify-evenly">
        <Pressable
          onPress={onBack}
          className="rounded-xl bg-orange-500 px-5 py-4"
        >
          <Text className="text-center text-xl font-bold text-white">Back</Text>
        </Pressable>

        <Pressable
          className="rounded-xl bg-green-500 px-5 py-4"
          onPress={() => {
            createWorkout();
            hide();
          }}
        >
          <Text className="text-center text-xl font-bold text-white">
            {buttonText}
          </Text>
        </Pressable>

        <Pressable onPress={hide} className="rounded-xl bg-red-600 px-5 py-4">
          <Text className="text-center text-xl font-bold text-white">
            Cancel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
