import { Modal, Text, View, Pressable, ScrollView } from "react-native";
import { exercises } from "@/data/exercises";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";

type AddExerciseModalProps = {
  visible1: boolean;
  onClose: () => void;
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
import AddExerciseSearch from "./AddExerciseSearch";
import AddedExercises from "./AddedExercises";

export default function AddExerciseModal({
  visible1,
  onClose,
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
        targetSets: 0,
        targetReps: 0,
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
  return (
    <Modal visible={visible1} animationType="fade" transparent>
      <View className="flex bg-background flex-1 justify-center mt-20 p-4">
        <Text className="text-3xl mb-12 font-bold text-white">
          Add Exercises
        </Text>
        <ScrollView className="flex-1">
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
        </ScrollView>
        {!keyboardVisible && (
          <View className="mt-auto mb-12">
            <View className="flex flex-row justify-evenly">
              {exercisesAdded.length > 0 && (
                <Pressable
                  onPress={onClose}
                  className="rounded-xl bg-green-500 px-8 py-4 "
                >
                  <Text className="text-center text-xl font-bold text-white">
                    {exercisesAdded.length <= 1 ?
                      "Add Exercise"
                    : "Add Exercises"}
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={onClose}
                className={
                  exercisesAdded.length > 0 ?
                    "rounded-xl bg-red-600 px-5 py-4"
                  : "rounded-xl bg-red-600 px-20 py-4 "
                }
              >
                <Text className="text-center text-xl font-bold text-white">
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
