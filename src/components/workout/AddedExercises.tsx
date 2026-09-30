import { View, Text, Pressable, TextInput } from "react-native";
import { useState } from "react";
import {
  NestedReorderableList,
  reorderItems,
} from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector, PanGesture } from "react-native-gesture-handler";
import { useLongPressDrag, useReorderPanGesture } from "@/lib/reorder";
import { WorkoutExercise } from "@/types/workoutExercise";
import { usePreferences } from "@/lib/preferences";
import {
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  REST_STEP_SECONDS,
  formatRest,
  getDefaultRestSeconds,
  getRestSeconds,
} from "@/utils/restTime";
import {
  fromDisplayWeight,
  toDisplayWeight,
  UnitSystem,
  weightUnit,
} from "@/utils/units";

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
  const { unitSystem } = usePreferences();
  const panGesture = useReorderPanGesture();

  return (
    <View className="px-5">
      {exercises.length > 1 && (
        <Text className="mb-2 text-xs text-neutral-500">
          Hold ≡ and drag to change the order.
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
  panGesture: PanGesture;
  onDelete: () => void;
  onChange: (field: ExerciseField, value?: number) => void;
}) {
  const longPress = useLongPressDrag(panGesture);
  const restSeconds = getRestSeconds(exercise);

  // Voltar ao padrão guarda "sem valor", assim ele acompanha o padrão do app
  const changeRest = (delta: number) => {
    const next = Math.min(
      MAX_REST_SECONDS,
      Math.max(MIN_REST_SECONDS, restSeconds + delta),
    );
    onChange(
      "restSeconds",
      next === getDefaultRestSeconds(exercise.name) ? undefined : next,
    );
  };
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
            {exercise.name}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {exercise.muscleGroup}
          </Text>
        </View>

        <Pressable
          className="h-8 w-8 items-center justify-center rounded-full bg-red-600/10"
          onPress={onDelete}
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
            onChangeText={(value) => onChange("targetSets", Number(value))}
            keyboardType="number-pad"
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
            onChangeText={(value) => onChange("targetReps", Number(value))}
            keyboardType="number-pad"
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

      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-xs font-semibold uppercase text-neutral-500">
          Rest{exercise.restSeconds === undefined ? " (default)" : ""}
        </Text>
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => changeRest(-REST_STEP_SECONDS)}
            hitSlop={6}
            className="h-8 w-8 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">−</Text>
          </Pressable>
          <Text
            className="w-12 text-center text-base font-semibold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatRest(restSeconds)}
          </Text>
          <Pressable
            onPress={() => changeRest(REST_STEP_SECONDS)}
            hitSlop={6}
            className="h-8 w-8 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">+</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
