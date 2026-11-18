import { useEffect, useRef, useState } from "react";
import { Modal, View, Text, TextInput, Pressable } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { ScrollViewContainer } from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import AddExerciseModal from "./AddExerciseModal";
import AddedExercises, { ExerciseField } from "./AddedExercises";
import WorkoutMuscleSummary from "./WorkoutMuscleSummary";
import { useKeyboardVisible } from "./useKeyboardVisible";
import { fetchWorkout } from "@/lib/workouts";
import { saveWorkoutTemplate } from "@/lib/saveWorkoutTemplate";
import { Workout } from "@/types/workout";
import { WorkoutExercise } from "@/types/workoutExercise";
import { createUuid } from "@/utils/uuid";
import { suggestWorkoutName } from "@/utils/workoutBuilder";
import { exerciseLabel, useI18n } from "@/i18n";

type WorkoutBuilderProps = {
  // Sem treino = criar um novo
  workout?: Workout;
  onClose: () => void;
  // null = salvou, mas não deu para buscar de volta (a lista deve recarregar)
  onSaved: (workout: Workout | null) => void;
};

// Montado só enquanto aberto: o estado começa do treino a cada abertura
export default function WorkoutBuilder({
  workout,
  onClose,
  onSaved,
}: WorkoutBuilderProps) {
  const { t } = useI18n();
  const keyboardVisible = useKeyboardVisible();
  // Id fixo desde a abertura: se o salvar for repetido, o banco não duplica
  const [workoutId] = useState(() => workout?.id ?? createUuid());
  const [name, setName] = useState(workout?.name ?? "");
  const [exercises, setExercises] = useState<WorkoutExercise[]>(
    workout?.exercises ?? [],
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const suggestedName = suggestWorkoutName(exercises);
  const incomplete = exercises.find(
    (exercise) => !(exercise.targetSets > 0) || !(exercise.targetReps > 0),
  );
  const validationMessage =
    exercises.length === 0 ? t.workout.builder.addAtLeastOne
    : incomplete ? t.workout.builder.setSetsReps(exerciseLabel(incomplete.name))
    : null;
  const canSave = validationMessage === null && !saving;
  const isEmpty = exercises.length === 0;

  const handleChange = (id: string, field: ExerciseField, value?: number) =>
    setExercises((prev) =>
      prev.map((exercise) =>
        exercise.id === id ? { ...exercise, [field]: value } : exercise,
      ),
    );

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setSaveFailed(false);

    const savedId = await saveWorkoutTemplate(
      workoutId,
      name.trim() || suggestedName,
      exercises,
    );
    // Busca de volta para ter os ids do banco; o próximo edit depende deles
    const saved = savedId ? await fetchWorkout(savedId) : null;
    if (!mounted.current) return;

    if (!savedId) {
      setSaving(false);
      setSaveFailed(true);
      return;
    }
    onSaved(saved);
    onClose();
  };

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={saving ? undefined : onClose}
    >
      {/* Dentro de um Modal no Android os gestos precisam de um root próprio */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-[#0A0A0A] pt-20">
          <View className="mb-2 px-5 pb-4">
            <Text className="text-3xl font-bold text-white">
              {workout ?
                t.workout.builder.editTitle
              : t.workout.builder.createTitle}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {workout ?
                t.workout.builder.editSubtitle
              : t.workout.builder.createSubtitle}
            </Text>
          </View>

          <ScrollViewContainer
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            showsVerticalScrollIndicator={false}
          >
            <View className="mb-8 px-5">
              <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
                {t.workout.builder.nameLabel}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={suggestedName}
                placeholderTextColor="#71717A"
                maxLength={40}
                className="rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
              />
              {name.trim() === "" && (
                <Text className="mt-2 text-xs text-neutral-500">
                  {t.workout.builder.leaveEmpty(suggestedName)}
                </Text>
              )}
            </View>

            <View className="mb-3 flex-row items-center justify-between px-5">
              <Text className="text-lg font-bold text-white">
                {t.workout.builder.exercises}
              </Text>
              {!isEmpty && (
                <View className="rounded-full bg-green-500/10 px-3 py-1">
                  <Text className="font-bold text-green-500">
                    {exercises.length}
                  </Text>
                </View>
              )}
            </View>

            {isEmpty ?
              <View className="mx-5 items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-10">
                <Text className="text-3xl">🏋️</Text>
                <Text className="mt-3 text-base font-semibold text-white">
                  {t.workout.builder.noExercises}
                </Text>
                <Text className="mb-6 mt-1 text-center text-sm text-neutral-500">
                  {t.workout.builder.addToBuild}
                </Text>
                {/* Sem exercícios, adicionar é a ação principal da tela */}
                <Pressable
                  onPress={() => setPickerOpen(true)}
                  accessibilityRole="button"
                  className="flex-row items-center self-stretch justify-center rounded-2xl bg-green-500 py-4 active:opacity-80"
                >
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text className="ml-1.5 text-lg font-bold text-white">
                    {t.workout.builder.addExercises}
                  </Text>
                </Pressable>
              </View>
            : <>
                <AddedExercises
                  exercises={exercises}
                  deleteExercise={(exercise) =>
                    setExercises((prev) =>
                      prev.filter((item) => item.id !== exercise.id),
                    )
                  }
                  onChange={handleChange}
                  onReorder={setExercises}
                />
                <View className="px-5">
                  <Pressable
                    onPress={() => setPickerOpen(true)}
                    accessibilityRole="button"
                    className="flex-row items-center justify-center rounded-2xl border border-dashed border-green-500/50 py-4 active:opacity-70"
                  >
                    <Ionicons name="add" size={20} color="#22c55e" />
                    <Text className="ml-1.5 text-lg font-bold text-green-500">
                      {t.workout.builder.addExercises}
                    </Text>
                  </Pressable>
                </View>
                <View className="mt-8 px-5">
                  <WorkoutMuscleSummary exercises={exercises} />
                </View>
              </>
            }
          </ScrollViewContainer>

          {!keyboardVisible && (
            <View className="gap-3 border-t border-neutral-800 px-5 pb-10 pt-4">
              {saveFailed ?
                <Text className="text-center text-sm text-red-400">
                  {t.workout.builder.saveFailed}
                </Text>
              : validationMessage &&
                !isEmpty && (
                  <Text className="text-center text-sm text-neutral-400">
                    {validationMessage}
                  </Text>
                )
              }

              <Pressable
                onPress={handleSave}
                disabled={!canSave}
                accessibilityRole="button"
                accessibilityState={{ disabled: !canSave }}
                className={
                  canSave ?
                    "rounded-2xl bg-green-500 py-4 active:opacity-80"
                  : "rounded-2xl bg-neutral-800 py-4"
                }
              >
                <Text
                  className={
                    canSave ?
                      "text-center text-lg font-bold text-white"
                    : "text-center text-lg font-bold text-neutral-500"
                  }
                >
                  {saving ? t.common.saving
                  : workout ? t.workout.builder.save
                  : t.workout.builder.createTitle}
                </Text>
              </Pressable>

              <Pressable
                onPress={onClose}
                disabled={saving}
                accessibilityRole="button"
                className="min-h-[44px] justify-center active:opacity-70"
              >
                <Text className="text-center text-base font-semibold text-neutral-500">
                  {t.common.cancel}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </GestureHandlerRootView>

      <AddExerciseModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        exercisesAdded={exercises}
        setExercisesAdded={setExercises}
      />
    </Modal>
  );
}
