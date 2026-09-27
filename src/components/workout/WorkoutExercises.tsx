import { Pressable, View, Text, ScrollView } from "react-native";
import AddExerciseModal from "./AddExerciseModal";
import { WorkoutExercise } from "@/types/workoutExercise";

type WorkoutExerciseProps = {
  visible1: boolean;
  onNext: () => void;
  onBack: () => void;
  hide: () => void;
  onClose: () => void;
  onOpen: () => void;
  selectedMuscles: string[];
  name: string;
  exercisesAdded: WorkoutExercise[];
  setExercisesAdded: React.Dispatch<React.SetStateAction<WorkoutExercise[]>>;
  setName: (name: string) => void;
};

export default function WorkoutExercises({
  visible1,
  onNext,
  onBack,
  hide,
  onClose,
  onOpen,
  selectedMuscles,
  name,
  exercisesAdded,
  setExercisesAdded,
  setName,
}: WorkoutExerciseProps) {
  return (
    <View className="flex-1 mt-18">
      <View className="flex-1">
        <View className="px-4">
          <Text className="mb-6 text-3xl font-bold text-white">{name}</Text>
        </View>

        <View className="px-4">
          <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-[#A1A1AA]">
            Muscle Groups
          </Text>

          <View className="flex-row flex-wrap gap-2">
            {selectedMuscles.length > 0 ?
              selectedMuscles.map((muscle) => (
                <View
                  key={muscle}
                  className="rounded-full bg-[#202020] px-4 py-2"
                >
                  <Text className="font-semibold text-white">{muscle}</Text>
                </View>
              ))
            : <Text className="font-semibold text-[#A1A1AA]">
                No muscle groups added 💪
              </Text>
            }
          </View>
        </View>

        <View className="mx-4 mt-6 flex-1 rounded-3xl bg-[#151515] p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-xl font-bold text-white">Exercises</Text>

            <View className="rounded-full bg-[#202020] px-3 py-1">
              <Text className="font-bold text-green-500">
                {exercisesAdded.length}
              </Text>
            </View>
          </View>

          <ScrollView className="flex-1" showsVerticalScrollIndicator={true}>
            {exercisesAdded.length === 0 ?
              <View className="items-center justify-center py-10">
                <Text className="text-3xl">🏋️</Text>

                <Text className="mt-3 text-base font-semibold text-white">
                  No exercises yet
                </Text>

                <Text className="mt-1 text-center text-sm text-[#A1A1AA]">
                  Add exercises to build your workout
                </Text>
              </View>
            : exercisesAdded.map((exercise) => (
                <View
                  key={exercise.id}
                  className="mb-2 flex-row items-center justify-between rounded-xl bg-[#303030] px-4 py-3"
                >
                  <Text className="flex-1 text-base font-semibold text-white">
                    {exercise.name}
                  </Text>

                  <View className="ml-3 items-end">
                    <Text className="text-sm font-bold text-green-500">
                      {exercise.targetSets} × {exercise.targetReps}
                    </Text>

                    {exercise.targetWeight ?
                      <Text className="mt-1 text-xs text-[#A1A1AA]">
                        {exercise.targetWeight} kg
                      </Text>
                    : null}
                  </View>
                </View>
              ))
            }
          </ScrollView>
        </View>
      </View>

      <View className="mt-4 mb-12">
        <Pressable
          onPress={onOpen}
          className={
            exercisesAdded.length > 0 ?
              "m-5 rounded-xl bg-purple-500 px-8 py-6"
            : "m-5 rounded-xl bg-green-500 px-8 py-6"
          }
        >
          <Text className="text-center text-xl font-bold text-white">
            {exercisesAdded.length > 0 ? "Change Exercises" : "Add Exercises"}
          </Text>
        </Pressable>

        <View className="flex-row justify-evenly">
          <Pressable
            onPress={onBack}
            className="rounded-xl bg-orange-500 px-8 py-4"
          >
            <Text className="text-center text-xl font-bold text-white">
              Back
            </Text>
          </Pressable>

          <Pressable
            onPress={onNext}
            className="rounded-xl bg-blue-500 px-8 py-4"
          >
            <Text className="text-center text-xl font-bold text-white">
              Next
            </Text>
          </Pressable>

          <Pressable onPress={hide} className="rounded-xl bg-red-600 px-5 py-4">
            <Text className="text-center text-xl font-bold text-white">
              Cancel
            </Text>
          </Pressable>
        </View>
      </View>

      <AddExerciseModal
        visible1={visible1}
        onClose={onClose}
        exercisesAdded={exercisesAdded}
        setExercisesAdded={setExercisesAdded}
      />
    </View>
  );
}
