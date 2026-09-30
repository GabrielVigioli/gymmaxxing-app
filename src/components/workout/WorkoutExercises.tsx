import { Pressable, View, Text } from "react-native";
import {
  GestureHandlerRootView,
  GestureDetector,
  PanGesture,
} from "react-native-gesture-handler";
import {
  NestedReorderableList,
  ScrollViewContainer,
  reorderItems,
} from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import { WithReorderPan, useLongPressDrag } from "@/lib/reorder";
import AddExerciseModal from "./AddExerciseModal";
import RestStepper from "./RestStepper";
import { WorkoutExercise } from "@/types/workoutExercise";
import { usePreferences } from "@/lib/preferences";
import { formatWeight, UnitSystem } from "@/utils/units";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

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
}: WorkoutExerciseProps) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const incomplete = exercisesAdded.find(
    (exercise) => !(exercise.targetSets > 0) || !(exercise.targetReps > 0),
  );
  const validationMessage =
    exercisesAdded.length === 0 ? t.workout.builder.addAtLeastOne
    : incomplete ? t.workout.builder.setSetsReps(exerciseLabel(incomplete.name))
    : null;
  const canContinue = validationMessage === null;

  return (
    // Dentro de um Modal no Android os gestos precisam de um root próprio
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ScrollViewContainer
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="mb-6 text-3xl font-bold text-white">{name}</Text>

        <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
          {t.workout.builder.muscleGroups}
        </Text>

        <View className="mb-6 flex-row flex-wrap gap-2">
          {selectedMuscles.length > 0 ?
            selectedMuscles.map((muscle) => (
              <View
                key={muscle}
                className="rounded-full border border-green-500 bg-green-500/10 px-4 py-2"
              >
                <Text className="font-semibold text-green-500">
                  {muscleLabel(muscle)}
                </Text>
              </View>
            ))
          : <Text className="font-semibold text-neutral-500">
              {t.workout.noMusclesAdded} 💪
            </Text>
          }
        </View>

        <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-white">
              {t.workout.builder.exercises}
            </Text>

            <View className="rounded-full bg-green-500/10 px-3 py-1">
              <Text className="font-bold text-green-500">
                {exercisesAdded.length}
              </Text>
            </View>
          </View>

          {exercisesAdded.length === 0 ?
            <View className="items-center justify-center py-10">
              <Text className="text-3xl">🏋️</Text>

              <Text className="mt-3 text-base font-semibold text-white">
                {t.workout.builder.noExercises}
              </Text>

              <Text className="mt-1 text-center text-sm text-neutral-500">
                {t.workout.builder.addToBuild}
              </Text>
            </View>
          : <WithReorderPan>
              {(panGesture) => (
                <NestedReorderableList
                  panGesture={panGesture}
                  // A lista cresce com o conteúdo; quem rola é o ScrollViewContainer
                  scrollEnabled={false}
                  data={exercisesAdded}
                  keyExtractor={(exercise) => exercise.id}
                  onReorder={({ from, to }) =>
                    setExercisesAdded((prev) => reorderItems(prev, from, to))
                  }
                  renderItem={({ item }) => (
                    <ExerciseRow
                      exercise={item}
                      unitSystem={unitSystem}
                      panGesture={panGesture}
                      onRestChange={(restSeconds) =>
                        setExercisesAdded((prev) =>
                          prev.map((exercise) =>
                            exercise.id === item.id ?
                              { ...exercise, restSeconds }
                            : exercise,
                          ),
                        )
                      }
                    />
                  )}
                />
              )}
            </WithReorderPan>
          }
        </View>
      </ScrollViewContainer>

      <View className="gap-3 px-5 pb-10 pt-4">
        {validationMessage && (
          <Text className="text-center text-sm text-neutral-400">
            {validationMessage}
          </Text>
        )}

        <Pressable
          onPress={onOpen}
          className={
            exercisesAdded.length > 0 ?
              "rounded-2xl border border-neutral-700 bg-neutral-800 py-4 active:opacity-80"
            : "rounded-2xl bg-green-500 py-4 active:opacity-80"
          }
        >
          <Text className="text-center text-lg font-bold text-white">
            {exercisesAdded.length > 0 ?
              t.workout.builder.changeExercises
            : t.workout.builder.addExercises}
          </Text>
        </Pressable>

        <View className="flex-row gap-3">
          <Pressable
            onPress={onBack}
            className="flex-1 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
          >
            <Text className="text-center text-lg font-bold text-white">
              {t.common.back}
            </Text>
          </Pressable>

          <Pressable
            onPress={onNext}
            disabled={!canContinue}
            className={
              canContinue ?
                "flex-1 rounded-2xl bg-green-500 py-4 active:opacity-80"
              : "flex-1 rounded-2xl bg-neutral-800 py-4"
            }
          >
            <Text
              className={
                canContinue ?
                  "text-center text-lg font-bold text-white"
                : "text-center text-lg font-bold text-neutral-500"
              }
            >
              {t.common.next}
            </Text>
          </Pressable>
        </View>

        <Pressable onPress={hide} className="py-2 active:opacity-70">
          <Text className="text-center text-base font-semibold text-neutral-500">
            {t.common.cancel}
          </Text>
        </Pressable>
      </View>

      <AddExerciseModal
        visible1={visible1}
        onClose={onClose}
        selectedMuscles={selectedMuscles}
        exercisesAdded={exercisesAdded}
        setExercisesAdded={setExercisesAdded}
      />
    </GestureHandlerRootView>
  );
}

function ExerciseRow({
  exercise,
  unitSystem,
  panGesture,
  onRestChange,
}: {
  exercise: WorkoutExercise;
  unitSystem: UnitSystem;
  panGesture: PanGesture;
  onRestChange: (restSeconds?: number) => void;
}) {
  const { t } = useI18n();
  const longPress = useLongPressDrag(panGesture);

  return (
    <GestureDetector gesture={longPress}>
      <Pressable className="mb-2 rounded-2xl border border-neutral-800 bg-[#202020] py-3 pl-2 pr-4">
        <View className="flex-row items-center">
          <View className="px-2 py-1">
            <Ionicons name="reorder-three" size={22} color="#737373" />
          </View>

          <View className="flex-1 pr-3">
            <Text className="text-base font-semibold text-white">
              {exerciseLabel(exercise.name)}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              {muscleLabel(exercise.muscleGroup)}
            </Text>
          </View>

          <View className="items-end">
            <Text className="text-sm font-bold text-green-500">
              {exercise.targetSets} × {exercise.targetReps}
            </Text>

            {exercise.targetWeight ?
              <Text className="mt-1 text-xs text-neutral-500">
                {formatWeight(exercise.targetWeight, unitSystem)}
              </Text>
            : null}
          </View>
        </View>

        <View className="ml-10 mt-3 border-t border-neutral-800 pt-3">
          <RestStepper exercise={exercise} onChange={onRestChange} />
        </View>
      </Pressable>
    </GestureDetector>
  );
}
