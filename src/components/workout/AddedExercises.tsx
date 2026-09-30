import { View, Text, Pressable, TextInput } from "react-native";
import { ExerciseAdd } from "@/types/exerciseAdd";
import { usePreferences } from "@/lib/preferences";
import {
  fromDisplayWeight,
  toDisplayWeight,
  weightUnit,
} from "@/utils/units";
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
  const { unitSystem } = usePreferences();

  return (
    <View className="px-5">
      {exercises.map((exercise) => (
        <View
          key={exercise.id}
          className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
        >
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-base font-bold text-white">
                {exercise.name}
              </Text>
              <Text className="mt-1 text-sm text-neutral-500">
                {exercise.muscleGroup}
              </Text>
            </View>

            <Pressable
              className="h-8 w-8 items-center justify-center rounded-full bg-red-600/10"
              onPress={() => deleteExercise(exercise)}
            >
              <Text className="text-base">🗑️</Text>
            </Pressable>
          </View>

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-2 text-xs font-semibold uppercase text-neutral-500">
                Sets
              </Text>
              <TextInput
                placeholder="3"
                placeholderTextColor="#71717A"
                value={exercise.targetSets.toString()}
                onChangeText={(value) =>
                  onChange(exercise.id, "targetSets", value)
                }
                keyboardType="numeric"
                className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-3 text-center text-white"
                maxLength={3}
              />
            </View>

            <View className="flex-1">
              <Text className="mb-2 text-xs font-semibold uppercase text-neutral-500">
                Reps
              </Text>
              <TextInput
                placeholder="12"
                placeholderTextColor="#71717A"
                value={exercise.targetReps.toString()}
                onChangeText={(value) =>
                  onChange(exercise.id, "targetReps", value)
                }
                keyboardType="numeric"
                className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-3 text-center text-white"
                maxLength={5}
              />
            </View>

            <View className="flex-1">
              <Text className="mb-2 text-xs font-semibold uppercase text-neutral-500">
                Weight ({weightUnit(unitSystem)})
              </Text>
              <TextInput
                placeholder="0"
                placeholderTextColor="#71717A"
                value={
                  exercise.targetWeight ?
                    String(toDisplayWeight(exercise.targetWeight, unitSystem))
                  : ""
                }
                onChangeText={(value) =>
                  onChange(
                    exercise.id,
                    "targetWeight",
                    value === "" ? "" : (
                      String(
                        fromDisplayWeight(
                          Number(value.replace(",", ".")),
                          unitSystem,
                        ),
                      )
                    ),
                  )
                }
                keyboardType="numeric"
                className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-3 text-center text-white"
                maxLength={10}
              />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}
