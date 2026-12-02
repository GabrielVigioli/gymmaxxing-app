import { Modal, View, Text, Pressable } from "react-native";
import {
  GestureHandlerRootView,
  GestureDetector,
} from "react-native-gesture-handler";
import {
  NestedReorderableList,
  ScrollViewContainer,
  reorderItems,
} from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import { WithReorderPan, useLongPressDrag, ReorderPanGesture } from "@/lib/reorder";
import { Workout } from "@/types/workout";
import { WorkoutExercise } from "@/types/workoutExercise";
import { usePreferences } from "@/lib/preferences";
import { formatWeight, UnitSystem } from "@/utils/units";
import { formatRest, getRestSeconds } from "@/utils/restTime";
import WorkoutMuscleSummary from "./WorkoutMuscleSummary";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

type WorkoutDetailModalProps = {
  visible: boolean;
  onClose: () => void;
  onEdit: () => void;
  onStart: () => void;
  onReorder: (exercises: WorkoutExercise[]) => void;
  workout: Workout;
};

export default function WorkoutDetailModal({
  visible,
  onClose,
  onEdit,
  onStart,
  onReorder,
  workout,
}: WorkoutDetailModalProps) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();

  return (
    <Modal visible={visible} animationType="slide">
      {/* Dentro de um Modal no Android os gestos precisam de um root próprio */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View className="flex-1 bg-[#0A0A0A] pt-20">
          <View className="flex-row items-start justify-between px-5 pb-4">
            <View className="flex-1 pr-4">
              <Text className="text-3xl font-bold text-white">
                {workout.name}
              </Text>
              <Text className="mt-2 text-sm text-neutral-400">
                {workout.muscleGroups.length > 0 ?
                  workout.muscleGroups.map(muscleLabel).join(" • ")
                : t.workout.noMuscles}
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
              <Text className="mt-1 text-xs text-neutral-500">
                {t.workout.detail.exercises}
              </Text>
            </View>

            <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-4">
              <Text className="text-lg font-bold text-white">
                {workout.estimatedTime} {t.common.min}
              </Text>
              <Text className="mt-1 text-xs text-neutral-500">
                {t.workout.detail.estimatedTime}
              </Text>
            </View>
          </View>

          <ScrollViewContainer
            style={{ flex: 1 }}
            contentContainerStyle={{ paddingHorizontal: 20 }}
            showsVerticalScrollIndicator={false}
          >
            <View className="mb-3 flex-row items-baseline justify-between">
              <Text className="text-sm font-bold uppercase tracking-wider text-neutral-400">
                {t.workout.detail.exercises}
              </Text>
              {workout.exercises.length > 1 && (
                <Text className="text-xs text-neutral-500">
                  {t.workout.detail.dragHint}
                </Text>
              )}
            </View>

            {workout.exercises.length === 0 ?
              <View className="items-center justify-center rounded-2xl border border-neutral-800 bg-[#151515] py-10">
                <Text className="text-3xl">🏋️</Text>
                <Text className="mt-3 text-base font-semibold text-white">
                  {t.workout.detail.noExercises}
                </Text>
              </View>
            : <WithReorderPan>
                {(panGesture) => (
                  <NestedReorderableList
                    panGesture={panGesture}
                    // A lista cresce com o conteúdo; quem rola é o ScrollViewContainer
                    scrollEnabled={false}
                    data={workout.exercises}
                    keyExtractor={(exercise) => exercise.id}
                    onReorder={({ from, to }) =>
                      onReorder(reorderItems(workout.exercises, from, to))
                    }
                    renderItem={({ item, index }) => (
                      <DetailExerciseRow
                        panGesture={panGesture}
                        exercise={item}
                        index={index}
                        unitSystem={unitSystem}
                      />
                    )}
                  />
                )}
              </WithReorderPan>
            }

            <View className="mb-6 mt-3">
              <WorkoutMuscleSummary exercises={workout.exercises} />
            </View>
          </ScrollViewContainer>

          <View className="gap-3 px-5 pb-10 pt-4">
            <Pressable
              onPress={onStart}
              className="rounded-2xl bg-green-500 py-4 active:opacity-80"
            >
              <Text className="text-center text-lg font-bold text-white">
                {t.workout.detail.start}
              </Text>
            </Pressable>

            <Pressable
              onPress={onEdit}
              className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-center text-lg font-bold text-white">
                {t.workout.detail.edit}
              </Text>
            </Pressable>
          </View>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function DetailExerciseRow({
  exercise,
  index,
  unitSystem,
  panGesture,
}: {
  exercise: WorkoutExercise;
  index: number;
  unitSystem: UnitSystem;
  panGesture: ReorderPanGesture;
}) {
  const { t } = useI18n();
  const longPress = useLongPressDrag(panGesture);

  return (
    <GestureDetector gesture={longPress}>
      <Pressable className="mb-3 flex-row items-center rounded-2xl border border-neutral-800 bg-[#151515] py-4 pl-2 pr-4">
        <View className="px-2 py-1">
          <Ionicons name="reorder-three" size={22} color="#737373" />
        </View>

        <View className="flex-1">
          <View className="flex-row items-center">
            <Text className="mr-3 text-sm font-bold text-green-500">
              {String(index + 1).padStart(2, "0")}
            </Text>

            <Text className="flex-1 text-base font-bold text-white">
              {exerciseLabel(exercise.name)}
            </Text>
          </View>

          <Text className="ml-8 mt-2 text-sm text-neutral-400">
            {t.workout.exerciseLine(exercise.targetSets, exercise.targetReps)}
            {exercise.targetWeight ?
              ` • ${formatWeight(exercise.targetWeight, unitSystem)}`
            : ""}
            {` • ${t.workout.restSuffix(formatRest(getRestSeconds(exercise)))}`}
          </Text>
        </View>
      </Pressable>
    </GestureDetector>
  );
}
