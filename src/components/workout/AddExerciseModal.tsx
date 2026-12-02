import { useState } from "react";
import {
  Modal,
  Text,
  View,
  Pressable,
  TextInput,
  FlatList,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { exercises as catalog, EQUIPMENT } from "@/data/exercises";
import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import { useCustomExercises } from "@/lib/customExercises";
import { WorkoutExercise } from "@/types/workoutExercise";
import { Equipment, ExerciseAdd } from "@/types/exerciseAdd";
import { ExerciseOptionRow } from "./AddExerciseSearch";
import Chip from "./Chip";
import CreateExerciseForm from "./CreateExerciseForm";
import { useKeyboardVisible } from "./useKeyboardVisible";
import { filterExercises } from "@/utils/workoutBuilder";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

type AddExerciseModalProps = {
  visible: boolean;
  onClose: () => void;
  exercisesAdded: WorkoutExercise[];
  setExercisesAdded: React.Dispatch<React.SetStateAction<WorkoutExercise[]>>;
};

const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

// Exercícios que já vieram do banco têm id próprio, então compara pelo nome
const sameExercise = (a: { name: string }, b: { name: string }) =>
  a.name.toLowerCase() === b.name.toLowerCase();

export default function AddExerciseModal({
  visible,
  onClose,
  exercisesAdded,
  setExercisesAdded,
}: AddExerciseModalProps) {
  const { t } = useI18n();
  const keyboardVisible = useKeyboardVisible();
  const [customExercises, addCustomExercise] = useCustomExercises();
  const [search, setSearch] = useState("");
  const [muscles, setMuscles] = useState<string[]>([]);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [creating, setCreating] = useState(false);

  const allExercises = [...customExercises, ...catalog];
  const results = filterExercises(allExercises, {
    query: search,
    muscles,
    equipment,
  });
  const query = search.trim();
  const hasFilters = muscles.length > 0 || equipment.length > 0;

  const isAdded = (exercise: ExerciseAdd) =>
    exercisesAdded.some((added) => sameExercise(added, exercise));

  const addExercise = (exercise: ExerciseAdd) =>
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

  const toggleExercise = (exercise: ExerciseAdd) => {
    if (isAdded(exercise)) {
      setExercisesAdded((prev) =>
        prev.filter((added) => !sameExercise(added, exercise)),
      );
      return;
    }
    addExercise(exercise);
  };

  const clearFilters = () => {
    setMuscles([]);
    setEquipment([]);
  };

  const close = () => {
    setCreating(false);
    setSearch("");
    onClose();
  };

  const createButton = (
    <Pressable
      onPress={() => setCreating(true)}
      accessibilityRole="button"
      className="mt-2 flex-row items-center justify-center rounded-2xl border border-dashed border-green-500/50 py-4 active:opacity-70"
    >
      <Ionicons name="add" size={20} color="#22c55e" />
      <Text className="ml-1.5 text-base font-bold text-green-500">
        {query ?
          t.workout.builder.createNamed(query)
        : t.workout.builder.createExercise}
      </Text>
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={creating ? () => setCreating(false) : close}
    >
      <View className="flex-1 bg-[#0A0A0A] pt-20">
        {creating ?
          <CreateExerciseForm
            initialName={query}
            // Um filtro só já diz o que a pessoa procura
            initialMuscle={muscles.length === 1 ? muscles[0] : undefined}
            initialEquipment={equipment.length === 1 ? equipment[0] : undefined}
            existing={allExercises}
            onCreated={(exercise) => {
              addCustomExercise(exercise);
              addExercise(exercise);
              setSearch("");
              setCreating(false);
            }}
            onBack={() => setCreating(false)}
          />
        : <>
            <View className="mb-4 px-5">
              {/* Voltar mantém o que já foi marcado (cada toque já adiciona) */}
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel={t.common.back}
                className="mb-4 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
              >
                <Text className="text-lg font-bold text-white">‹</Text>
              </Pressable>
              <Text className="text-3xl font-bold text-white">
                {t.workout.builder.addExercises}
              </Text>
              <Text className="mt-1 text-sm text-neutral-400">
                {t.workout.builder.addSubtitle}
              </Text>
            </View>

            {/* Já escolhidos ficam sempre no topo, com qualquer busca ou filtro.
                Tocar tira do treino */}
            {exercisesAdded.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                accessibilityLabel={t.workout.builder.selected}
                className="mb-3 flex-grow-0 flex-shrink-0"
                contentContainerClassName="gap-2 px-5 py-1"
                keyboardShouldPersistTaps="handled"
              >
                {exercisesAdded.map((exercise) => (
                  <Pressable
                    key={exercise.id}
                    onPress={() =>
                      setExercisesAdded((prev) =>
                        prev.filter((added) => !sameExercise(added, exercise)),
                      )
                    }
                    accessibilityRole="button"
                    accessibilityHint={t.workout.builder.tapToRemove}
                    hitSlop={{ top: 4, bottom: 4 }}
                    className="flex-row items-center rounded-full border border-green-500 bg-green-500/10 px-3.5 py-2 active:opacity-70"
                  >
                    <Ionicons
                      name="checkmark"
                      size={14}
                      color="#22c55e"
                      style={{ marginRight: 4 }}
                    />
                    <Text className="text-sm font-semibold text-green-500">
                      {exerciseLabel(exercise.name)}
                    </Text>
                    <Ionicons
                      name="close"
                      size={14}
                      color="#22c55e"
                      style={{ marginLeft: 6 }}
                    />
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <View className="px-5">
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t.workout.builder.search}
                placeholderTextColor="#A1A1AA"
                autoCorrect={false}
                returnKeyType="search"
                className="rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityLabel={t.workout.builder.filterMuscle}
              className="mt-3 flex-grow-0 flex-shrink-0"
              contentContainerClassName="gap-2 px-5 py-1"
              keyboardShouldPersistTaps="handled"
            >
              {MUSCLE_GROUPS.map((group) => (
                <Chip
                  key={group}
                  label={muscleLabel(group)}
                  selected={muscles.includes(group)}
                  onPress={() => setMuscles((prev) => toggle(prev, group))}
                />
              ))}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              accessibilityLabel={t.workout.builder.filterEquipment}
              className="mt-1 flex-grow-0 flex-shrink-0"
              contentContainerClassName="gap-2 px-5 py-1"
              keyboardShouldPersistTaps="handled"
            >
              {EQUIPMENT.map((item) => (
                <Chip
                  key={item}
                  label={t.workout.equipment[item]}
                  selected={equipment.includes(item)}
                  onPress={() => setEquipment((prev) => toggle(prev, item))}
                />
              ))}
            </ScrollView>

            <View className="min-h-[44px] flex-row items-center justify-between px-5">
              <Text className="text-xs text-neutral-500">
                {t.workout.builder.resultCount(results.length)}
              </Text>
              {hasFilters && (
                <Pressable
                  onPress={clearFilters}
                  accessibilityRole="button"
                  hitSlop={10}
                  className="active:opacity-70"
                >
                  <Text className="text-sm font-semibold text-green-500">
                    {t.workout.builder.clearFilters}
                  </Text>
                </Pressable>
              )}
            </View>

            <FlatList
              data={results}
              keyExtractor={(exercise) => exercise.id}
              extraData={exercisesAdded}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16 }}
              renderItem={({ item }) => (
                <ExerciseOptionRow
                  exercise={item}
                  added={isAdded(item)}
                  onSelect={toggleExercise}
                />
              )}
              ListEmptyComponent={
                <View className="items-center pt-6">
                  <Text className="mb-2 text-center text-sm text-neutral-400">
                    {query ?
                      t.workout.builder.noMatch(query)
                    : t.workout.builder.noFilterMatch}
                  </Text>
                  {hasFilters && (
                    <Pressable
                      onPress={clearFilters}
                      accessibilityRole="button"
                      className="min-h-[44px] justify-center px-4 active:opacity-70"
                    >
                      <Text className="text-sm font-semibold text-green-500">
                        {t.workout.builder.clearFilters}
                      </Text>
                    </Pressable>
                  )}
                  <View className="self-stretch">{createButton}</View>
                </View>
              }
              ListFooterComponent={
                results.length > 0 ?
                  <View className="mt-4">
                    <Text className="text-center text-sm text-neutral-500">
                      {t.workout.builder.cantFind}
                    </Text>
                    {createButton}
                  </View>
                : undefined
              }
            />

            {!keyboardVisible && (
              <View className="border-t border-neutral-800 px-5 pb-10 pt-4">
                <Pressable
                  onPress={close}
                  accessibilityRole="button"
                  className="rounded-2xl bg-green-500 py-4 active:opacity-80"
                >
                  <Text className="text-center text-lg font-bold text-white">
                    {t.workout.builder.doneCount(exercisesAdded.length)}
                  </Text>
                </Pressable>
              </View>
            )}
          </>
        }
      </View>
    </Modal>
  );
}
