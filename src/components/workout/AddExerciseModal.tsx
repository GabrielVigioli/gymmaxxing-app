import { Modal, Text, View, Pressable } from "react-native";
import { exercises } from "@/data/exercises";
import { useEffect, useState } from "react";
import { Keyboard } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ScrollViewContainer } from "react-native-reorderable-list";
import { WorkoutExercise } from "@/types/workoutExercise";
import { ExerciseAdd } from "@/types/exerciseAdd";
import AddExerciseSearch, { ExerciseOptionRow } from "./AddExerciseSearch";
import AddedExercises, { ExerciseField } from "./AddedExercises";
import { exercisesAlsoWorking } from "@/utils/workoutMuscles";
import { exerciseLabel, foldText, muscleLabel, useI18n } from "@/i18n";

type AddExerciseModalProps = {
  visible1: boolean;
  onClose: () => void;
  selectedMuscles: string[];
  exercisesAdded: WorkoutExercise[];
  setExercisesAdded: React.Dispatch<React.SetStateAction<WorkoutExercise[]>>;
};

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;
const ALSO_LIMIT = 6;

export default function AddExerciseModal({
  visible1,
  onClose,
  selectedMuscles,
  exercisesAdded,
  setExercisesAdded,
}: AddExerciseModalProps) {
  const { t } = useI18n();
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
  const [alsoOpen, setAlsoOpen] = useState<string[]>([]);
  const toggleAlso = (muscle: string) =>
    setAlsoOpen((prev) =>
      prev.includes(muscle) ?
        prev.filter((m) => m !== muscle)
      : [...prev, muscle],
    );
  const handleSearch = (text: string) => {
    setSearch(text);
  };
  // Exercícios que já vieram do banco têm id próprio, então compara pelo nome
  const isAdded = (exercise: ExerciseAdd) =>
    exercisesAdded.some(
      (added) =>
        added.id === exercise.id ||
        added.name.toLowerCase() === exercise.name.toLowerCase(),
    );

  // Busca pelo nome em inglês e no idioma atual, sem ligar para acentos
  const query = foldText(search.trim());
  const results =
    query === "" ?
      []
    : exercises.filter(
        (exercise) =>
          (foldText(exercise.name).includes(query) ||
            foldText(exerciseLabel(exercise.name)).includes(query)) &&
          !isAdded(exercise),
      );

  const addExercise = (exercise: ExerciseAdd) => {
    setExercisesAdded((prev) => [
      ...prev,
      {
        id: exercise.id,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        targetSets: DEFAULT_SETS,
        targetReps: DEFAULT_REPS,
      },
    ]);

    setSearch("");
  };

  const handleDelete = (exercise: WorkoutExercise) => {
    setExercisesAdded((prev) => prev.filter((item) => item.id !== exercise.id));
  };

  const handleChange = (id: string, field: ExerciseField, value?: number) => {
    setExercisesAdded((prev) =>
      prev.map((exercise) =>
        exercise.id === id ? { ...exercise, [field]: value } : exercise,
      ),
    );
  };

  const searching = search.trim().length > 0;

  const recommendedByMuscle = selectedMuscles.map((muscle) => ({
    muscle,
    options: exercises.filter(
      (exercise) => exercise.muscleGroup === muscle && !isAdded(exercise),
    ),
  }));

  // "Também trabalha": sem repetir o que já aparece em outra seção
  const shownIds = new Set(
    recommendedByMuscle.flatMap((group) => group.options.map((e) => e.id)),
  );
  const sections = recommendedByMuscle
    .map((group) => ({
      ...group,
      also: exercisesAlsoWorking(group.muscle)
        .filter((exercise) => {
          if (isAdded(exercise) || shownIds.has(exercise.id)) return false;
          shownIds.add(exercise.id);
          return true;
        })
        .slice(0, ALSO_LIMIT),
    }))
    .filter((group) => group.options.length > 0 || group.also.length > 0);
  return (
    <Modal visible={visible1} animationType="slide">
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-[#0A0A0A] pt-20">
          <View className="mb-6 px-5">
            <Text className="text-3xl font-bold text-white">
              {t.workout.builder.addExercises}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.workout.builder.addSubtitle}
            </Text>
          </View>

          <ScrollViewContainer
            style={{ flex: 1 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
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
                onReorder={setExercisesAdded}
              />
            )}

            {!searching && sections.length > 0 && (
              <View className="mt-4 px-5">
                <Text className="mb-1 text-lg font-bold text-white">
                  {t.workout.builder.recommended}
                </Text>
                <Text className="mb-4 text-sm text-neutral-400">
                  {t.workout.builder.recommendedHint}
                </Text>

                {sections.map(({ muscle, options, also }) => (
                  <View key={muscle} className="mb-2">
                    <Text className="mb-2 text-sm font-semibold text-green-500">
                      {muscleLabel(muscle)}
                    </Text>
                    {options.map((exercise) => (
                      <ExerciseOptionRow
                        key={exercise.id}
                        exercise={exercise}
                        onSelect={addExercise}
                      />
                    ))}
                    {also.length > 0 && (
                      <>
                        <Pressable
                          onPress={() => toggleAlso(muscle)}
                          accessibilityRole="button"
                          accessibilityState={{
                            expanded: alsoOpen.includes(muscle),
                          }}
                          className="min-h-[44px] flex-row items-center justify-between active:opacity-70"
                        >
                          <Text className="text-sm text-neutral-400">
                            {t.workout.builder.alsoWorks(muscleLabel(muscle))}
                          </Text>
                          <Text className="text-sm text-neutral-500">
                            {alsoOpen.includes(muscle) ? "−" : "+"}
                          </Text>
                        </Pressable>
                        {alsoOpen.includes(muscle) &&
                          also.map((exercise) => (
                            <ExerciseOptionRow
                              key={exercise.id}
                              exercise={exercise}
                              onSelect={addExercise}
                            />
                          ))}
                      </>
                    )}
                  </View>
                ))}
              </View>
            )}
          </ScrollViewContainer>

          {!keyboardVisible && (
            <View className="gap-3 px-5 pb-10 pt-4">
              {exercisesAdded.length > 0 && (
                <Pressable
                  onPress={onClose}
                  className="rounded-2xl bg-green-500 py-4 active:opacity-80"
                >
                  <Text className="text-center text-lg font-bold text-white">
                    {exercisesAdded.length <= 1 ?
                      t.workout.builder.addExercise
                    : t.workout.builder.addExercises}
                  </Text>
                </Pressable>
              )}

              <Pressable
                onPress={onClose}
                className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t.common.cancel}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}
