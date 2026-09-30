import { Modal, Text, View, Pressable, ScrollView } from "react-native";
import { exercises } from "@/data/exercises";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

type AddExerciseModalProps = {
  visible1: boolean;
  onClose: () => void;
  selectedMuscles: string[];
  exercisesAdded: WorkoutExercise[];
  setExercisesAdded: React.Dispatch<React.SetStateAction<WorkoutExercise[]>>;
};
export type WorkoutExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
};
import { ExerciseAdd } from "@/types/exerciseAdd";
import AddExerciseSearch, { ExerciseOptionRow } from "./AddExerciseSearch";

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;
import AddedExercises from "./AddedExercises";

export default function AddExerciseModal({
  visible1,
  onClose,
  selectedMuscles,
  exercisesAdded,
  setExercisesAdded,
}: AddExerciseModalProps) {
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => {
      setKeyboardVisible(true);
    });

    const hide = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const [search, setSearch] = useState("");
  const handleSearch = (text: string) => {
    setSearch(text);
  };
  const results =
    search.trim() === "" ?
      []
    : exercises.filter(
        (exercise) =>
          exercise.name.toLowerCase().includes(search.toLowerCase()) &&
          !exercisesAdded.some((added) => added.id === exercise.id),
      );

  const addExercise = (exercise: ExerciseAdd) => {
    setExercisesAdded((prev) => [
      ...prev,
      {
        ...exercise,
        targetSets: DEFAULT_SETS,
        targetReps: DEFAULT_REPS,
      },
    ]);

    setSearch("");
  };

  const handleDelete = (exercise: ExerciseAdd) => {
    setExercisesAdded(exercisesAdded.filter((item) => item.id !== exercise.id));
  };

  const handleChange = (
    id: string,
    field: "targetSets" | "targetReps" | "targetWeight",
    value: string,
  ) => {
    setExercisesAdded((prev) =>
      prev.map((exercise) =>
        exercise.id === id ?
          {
            ...exercise,
            [field]: Number(value),
          }
        : exercise,
      ),
    );
  };

  const searching = search.trim().length > 0;

  const recommendedByMuscle = selectedMuscles
    .map((muscle) => ({
      muscle,
      options: exercises.filter(
        (exercise) =>
          exercise.muscleGroup === muscle &&
          !exercisesAdded.some((added) => added.id === exercise.id),
      ),
    }))
    .filter((group) => group.options.length > 0);
  return (
    <Modal visible={visible1} animationType="slide">
      <View className="flex-1 bg-[#0A0A0A] pt-20">
        <View className="mb-6 px-5">
          <Text className="text-3xl font-bold text-white">Add Exercises</Text>
          <Text className="mt-1 text-sm text-neutral-400">
            Search and add exercises to your workout
          </Text>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <AddExerciseSearch
            search={search}
            results={results}
            onSearch={handleSearch}
            onSelect={addExercise}
          />

          {exercisesAdded.length !== 0 && !searching && (
            <AddedExercises
              exercises={exercisesAdded}
              deleteExercise={handleDelete}
              onChange={handleChange}
            />
          )}

          {!searching && recommendedByMuscle.length > 0 && (
            <View className="mt-4 px-5">
              <Text className="mb-1 text-lg font-bold text-white">
                Recommended
              </Text>
              <Text className="mb-4 text-sm text-neutral-400">
                For the muscle groups you picked
              </Text>

              {recommendedByMuscle.map(({ muscle, options }) => (
                <View key={muscle} className="mb-2">
                  <Text className="mb-2 text-sm font-semibold text-green-500">
                    {muscle}
                  </Text>
                  {options.map((exercise) => (
                    <ExerciseOptionRow
                      key={exercise.id}
                      exercise={exercise}
                      onSelect={addExercise}
                    />
                  ))}
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {!keyboardVisible && (
          <View className="gap-3 px-5 pb-10 pt-4">
            {exercisesAdded.length > 0 && (
              <Pressable
                onPress={onClose}
                className="rounded-2xl bg-green-500 py-4 active:opacity-80"
              >
                <Text className="text-center text-lg font-bold text-white">
                  {exercisesAdded.length <= 1 ?
                    "Add Exercise"
                  : "Add Exercises"}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={onClose}
              className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-center text-lg font-bold text-white">
                Cancel
              </Text>
            </Pressable>
          </View>
        )}
      </View>
    </Modal>
  );
}
