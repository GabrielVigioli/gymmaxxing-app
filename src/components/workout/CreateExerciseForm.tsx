import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Keyboard,
} from "react-native";
import Chip from "./Chip";
import { useKeyboardVisible } from "./useKeyboardVisible";
import { EQUIPMENT } from "@/data/exercises";
import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import { createCustomExercise } from "@/lib/customExercises";
import { Equipment, ExerciseAdd } from "@/types/exerciseAdd";
import { findByName } from "@/utils/workoutBuilder";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

type CreateExerciseFormProps = {
  initialName: string;
  initialMuscle?: string;
  initialEquipment?: Equipment;
  // Catálogo + personalizados, para não criar um nome que já existe
  existing: ExerciseAdd[];
  onCreated: (exercise: ExerciseAdd) => void;
  onBack: () => void;
};

export default function CreateExerciseForm({
  initialName,
  initialMuscle,
  initialEquipment,
  existing,
  onCreated,
  onBack,
}: CreateExerciseFormProps) {
  const { t } = useI18n();
  const keyboardVisible = useKeyboardVisible();
  const [name, setName] = useState(initialName);
  const [muscle, setMuscle] = useState(initialMuscle);
  const [equipment, setEquipment] = useState(initialEquipment);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canCreate = name.trim() !== "" && !!muscle && !!equipment;

  // Escolher um chip fecha o teclado, assim o botão de criar volta a aparecer
  const pick = (choose: () => void) => {
    Keyboard.dismiss();
    setError(null);
    choose();
  };

  const handleCreate = async () => {
    if (!canCreate || saving || !muscle || !equipment) return;

    const duplicate = findByName(existing, name);
    if (duplicate) {
      setError(t.workout.builder.alreadyExists(exerciseLabel(duplicate.name)));
      return;
    }

    setSaving(true);
    setError(null);
    const result = await createCustomExercise({
      name,
      muscleGroup: muscle,
      equipment,
    });
    setSaving(false);

    if ("exercise" in result) {
      onCreated(result.exercise);
      return;
    }
    setError(
      result.error === "duplicate" ?
        t.workout.builder.alreadyExists(name.trim())
      : t.workout.builder.createFailed,
    );
  };

  return (
    <View className="flex-1">
      <View className="mb-6 px-5">
        <Text className="text-3xl font-bold text-white">
          {t.workout.builder.newExercise}
        </Text>
        <Text className="mt-1 text-sm text-neutral-400">
          {t.workout.builder.newExerciseHint}
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
          {t.workout.builder.exerciseName}
        </Text>
        <TextInput
          value={name}
          onChangeText={(text) => {
            setName(text);
            setError(null);
          }}
          placeholder={t.workout.builder.exerciseNamePlaceholder}
          placeholderTextColor="#71717A"
          maxLength={60}
          autoFocus={initialName === ""}
          returnKeyType="done"
          className="mb-8 rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
        />

        <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
          {t.workout.builder.mainMuscle}
        </Text>
        <View className="mb-8 flex-row flex-wrap gap-2">
          {MUSCLE_GROUPS.map((group) => (
            <Chip
              key={group}
              label={muscleLabel(group)}
              selected={muscle === group}
              onPress={() => pick(() => setMuscle(group))}
            />
          ))}
        </View>

        <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
          {t.workout.builder.equipmentLabel}
        </Text>
        <View className="flex-row flex-wrap gap-2">
          {EQUIPMENT.map((item) => (
            <Chip
              key={item}
              label={t.workout.equipment[item]}
              selected={equipment === item}
              onPress={() => pick(() => setEquipment(item))}
            />
          ))}
        </View>
      </ScrollView>

      {!keyboardVisible && (
        <View className="gap-3 px-5 pb-10 pt-4">
          {error ?
            <Text className="text-center text-sm text-red-400">{error}</Text>
          : !canCreate && (
              <Text className="text-center text-sm text-neutral-400">
                {t.workout.builder.pickAll}
              </Text>
            )
          }

          <Pressable
            onPress={handleCreate}
            disabled={!canCreate || saving}
            accessibilityRole="button"
            accessibilityState={{ disabled: !canCreate || saving }}
            className={
              canCreate ?
                "rounded-2xl bg-green-500 py-4 active:opacity-80"
              : "rounded-2xl bg-neutral-800 py-4"
            }
          >
            <Text
              className={
                canCreate ?
                  "text-center text-lg font-bold text-white"
                : "text-center text-lg font-bold text-neutral-500"
              }
            >
              {saving ? t.common.saving : t.workout.builder.createAndAdd}
            </Text>
          </Pressable>

          <Pressable
            onPress={onBack}
            className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
          >
            <Text className="text-center text-lg font-bold text-white">
              {t.common.back}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
