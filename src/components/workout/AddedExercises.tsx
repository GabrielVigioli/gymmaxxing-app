import { View, Text, Pressable, TextInput } from "react-native";
import { useState } from "react";
import {
  NestedReorderableList,
  reorderItems,
} from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector } from "react-native-gesture-handler";
import { useLongPressDrag, useReorderPanGesture, ReorderPanGesture } from "@/lib/reorder";
import { isBodyweight } from "@/data/exercises";
import { WorkoutExercise } from "@/types/workoutExercise";
import { usePreferences } from "@/lib/preferences";
import RestStepper from "./RestStepper";
import {
  fromDisplayWeight,
  toDisplayWeight,
  UnitSystem,
  weightUnit,
} from "@/utils/units";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

export type ExerciseField =
  "targetSets" | "targetReps" | "targetWeight" | "restSeconds";

type AddedExercisesProps = {
  exercises: WorkoutExercise[];
  deleteExercise: (exercise: WorkoutExercise) => void;
  onChange: (id: string, field: ExerciseField, value?: number) => void;
  onReorder: (exercises: WorkoutExercise[]) => void;
};

export default function AddedExercises({
  exercises,
  deleteExercise,
  onChange,
  onReorder,
}: AddedExercisesProps) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const panGesture = useReorderPanGesture();

  return (
    <View className="px-5">
      {exercises.length > 1 && (
        <Text className="mb-2 text-xs text-neutral-500">
          {t.workout.builder.reorderHint}
        </Text>
      )}
      <NestedReorderableList
        panGesture={panGesture}
        // A lista cresce com o conteúdo; quem rola é o ScrollViewContainer
        scrollEnabled={false}
        data={exercises}
        keyExtractor={(exercise) => exercise.id}
        onReorder={({ from, to }) =>
          onReorder(reorderItems(exercises, from, to))
        }
        renderItem={({ item }) => (
          <AddedExerciseRow
            exercise={item}
            panGesture={panGesture}
            unitSystem={unitSystem}
            onDelete={() => deleteExercise(item)}
            onChange={(field, value) => onChange(item.id, field, value)}
          />
        )}
      />
    </View>
  );
}

// Aceita "22,5" e "22.5" e deixa digitar o ponto antes do decimal
const cleanDecimal = (text: string) => {
  const normalized = text.replace(",", ".").replace(/[^0-9.]/g, "");
  const [whole, ...rest] = normalized.split(".");
  return rest.length > 0 ? `${whole}.${rest.join("")}` : whole;
};

function AddedExerciseRow({
  exercise,
  unitSystem,
  onDelete,
  onChange,
  panGesture,
}: {
  exercise: WorkoutExercise;
  unitSystem: UnitSystem;
  panGesture: ReorderPanGesture;
  onDelete: () => void;
  onChange: (field: ExerciseField, value?: number) => void;
}) {
  const { t } = useI18n();
  const longPress = useLongPressDrag(panGesture);
  // O texto fica local para "22." não virar "22" enquanto a pessoa digita
  const [weightText, setWeightText] = useState(
    exercise.targetWeight ?
      String(toDisplayWeight(exercise.targetWeight, unitSystem))
    : "",
  );

  return (
    <View className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4">
      <View className="flex-row items-center justify-between">
        {/* Só a alça arrasta: o resto do card tem campos de texto */}
        <GestureDetector gesture={longPress}>
          <View hitSlop={8} className="-ml-1 mr-2 py-1">
            <Ionicons name="reorder-three" size={22} color="#737373" />
          </View>
        </GestureDetector>

        <View className="flex-1 pr-3">
          <Text className="text-base font-bold text-white">
            {exerciseLabel(exercise.name)}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {muscleLabel(exercise.muscleGroup)}
          </Text>
        </View>

        <Pressable
          className="h-8 w-8 items-center justify-center rounded-full bg-red-600/10"
          onPress={onDelete}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t.workout.builder.removeExercise(
            exerciseLabel(exercise.name),
          )}
        >
          <Text className="text-base">🗑️</Text>
        </Pressable>
      </View>

      <View className="mt-4 flex-row gap-3">
        <View className="flex-1">
          <Text className="mb-2 text-xs font-semibold uppercase text-neutral-500">
            {t.workout.builder.sets}
          </Text>
          <TextInput
            placeholder="3"
            placeholderTextColor="#71717A"
            value={exercise.targetSets.toString()}
            onChangeText={(value) => onChange("targetSets", Number(value))}
            keyboardType="number-pad"
            className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-3 text-center text-white"
            maxLength={2}
          />
        </View>

        <View className="flex-1">
          <Text className="mb-2 text-xs font-semibold uppercase text-neutral-500">
            {t.workout.builder.reps}
          </Text>
          <TextInput
            placeholder="12"
            placeholderTextColor="#71717A"
            value={exercise.targetReps.toString()}
            onChangeText={(value) => onChange("targetReps", Number(value))}
            keyboardType="number-pad"
            className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-3 text-center text-white"
            maxLength={3}
          />
        </View>

        <View className="flex-1">
          <Text className="mb-2 text-xs font-semibold uppercase text-neutral-500">
            {isBodyweight(exercise.name) ?
              t.workout.builder.extraWeight(weightUnit(unitSystem))
            : t.workout.builder.weight(weightUnit(unitSystem))}
          </Text>
          <TextInput
            placeholder="0"
            placeholderTextColor="#71717A"
            value={weightText}
            onChangeText={(text) => {
              const cleaned = cleanDecimal(text);
              const value = Number(cleaned);
              setWeightText(cleaned);
              onChange(
                "targetWeight",
                cleaned === "" || !Number.isFinite(value) ?
                  undefined
                : fromDisplayWeight(value, unitSystem),
              );
            }}
            keyboardType="decimal-pad"
            className="rounded-xl border border-neutral-800 bg-[#0A0A0A] p-3 text-center text-white"
            maxLength={7}
          />
        </View>
      </View>

      <View className="mt-3">
        <RestStepper
          exercise={exercise}
          onChange={(restSeconds) => onChange("restSeconds", restSeconds)}
        />
      </View>
    </View>
  );
}
