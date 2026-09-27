import { View, Text, Pressable, TextInput } from "react-native";
import { ExerciseAdd } from "@/types/exerciseAdd";
export type WorkoutExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
};
type AddedExercisesProps = {
  exercises: WorkoutExercise[];
  deleteExercise: (exercise: ExerciseAdd) => void;
  onChange: (
    id: string,
    field: "targetSets" | "targetReps" | "targetWeight",
    value: string,
  ) => void;
};

export default function AddedExercises({
  exercises,
  deleteExercise,
  onChange,
}: AddedExercisesProps) {
  return (
    <View>
      {exercises.map((exercise) => (
        <View
          key={exercise.id}
          className="mx-4 mb-4 rounded-2xl bg-[#202020] mt-8 py-6 flex"
        >
          <View className=" items-center flex-row justify-between">
            <Text className="ml-8 text-2xl font-bold text-white">
              {exercise.name}
            </Text>
            <Pressable
              className="rounded-xl"
              onPress={() => deleteExercise(exercise)}
            >
              <Text className="text-center mr-8 text-2xl font-bold text-white">
                🗑️
              </Text>
            </Pressable>
          </View>
          <Text className="text-left ml-8 mt-2 text-xl font-bold text-white">
            ● {exercise.muscleGroup}
          </Text>
          <View className="flex-row mt-2">
            <View>
              <Text className="ml-8 text-xl font-bold text-white">Sets</Text>
              <TextInput
                placeholder="3"
                placeholderTextColor="#A1A1AA"
                value={exercise.targetSets.toString()}
                onChangeText={(value) =>
                  onChange(exercise.id, "targetSets", value)
                }
                keyboardType="numeric"
                className="ml-8 mt-2 rounded-xl bg-[#303030] p-3 text-center text-white"
                maxLength={3}
              />
            </View>
            <View>
              <Text className="ml-8 text-xl font-bold text-white">Reps</Text>
              <TextInput
                placeholder="12"
                placeholderTextColor="#A1A1AA"
                value={exercise.targetReps.toString()}
                onChangeText={(value) =>
                  onChange(exercise.id, "targetReps", value)
                }
                keyboardType="numeric"
                className="ml-8 mt-2 rounded-xl bg-[#303030] p-3 text-center text-white"
                maxLength={5}
              />
            </View>
            <View>
              <Text className="ml-8 text-xl font-bold text-white">
                Weight (optional)
              </Text>
              <TextInput
                placeholder="0 kg"
                placeholderTextColor="#A1A1AA"
                value={exercise.targetWeight?.toString() ?? ""}
                onChangeText={(value) =>
                  onChange(exercise.id, "targetWeight", value)
                }
                keyboardType="numeric"
                className="ml-8 mt-2 rounded-xl bg-[#303030] p-3 text-center text-white"
                maxLength={10}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}
