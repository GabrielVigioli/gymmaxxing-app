import { TextInput, View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ExerciseAdd } from "@/types/exerciseAdd";
import { exercises } from "@/data/exercises";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";
import { filterExercises } from "@/utils/workoutBuilder";

// Busca no catálogo e nos personalizados do usuário (eles vêm primeiro).
// Sem texto mostra tudo, para dar para rolar sem saber o nome
export const searchCatalog = (
  search: string,
  exclude: (exercise: ExerciseAdd) => boolean,
  custom: ExerciseAdd[] = [],
) => {
  return filterExercises([...custom, ...exercises], {
    query: search,
    muscles: [],
    equipment: [],
  }).filter((exercise) => !exclude(exercise));
};

type ExerciseOptionRowProps = {
  exercise: ExerciseAdd;
  onSelect: (exercise: ExerciseAdd) => void;
  // Já está no treino: tocar de novo tira
  added?: boolean;
};

export function ExerciseOptionRow({
  exercise,
  onSelect,
  added = false,
}: ExerciseOptionRowProps) {
  const { t } = useI18n();
  const meta = [
    muscleLabel(exercise.muscleGroup),
    t.workout.equipment[exercise.equipment],
    exercise.custom ? t.workout.builder.custom : null,
  ]
    .filter(Boolean)
    .join(" • ");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: added }}
      className={
        added ?
          "mb-2 flex-row items-center justify-between rounded-2xl border border-green-500/60 bg-green-500/10 px-4 py-3.5 active:opacity-70"
        : "mb-2 flex-row items-center justify-between rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3.5 active:opacity-70"
      }
      onPress={() => onSelect(exercise)}
    >
      <View className="flex-1 pr-3">
        <Text className="text-base font-bold text-white">
          {exerciseLabel(exercise.name)}
        </Text>
        <Text className="mt-1 text-sm text-neutral-500">{meta}</Text>
      </View>

      <View
        className={
          added ?
            "h-8 w-8 items-center justify-center rounded-full bg-green-500"
          : "h-8 w-8 items-center justify-center rounded-full bg-green-500/10"
        }
      >
        <Ionicons
          name={added ? "checkmark" : "add"}
          size={18}
          color={added ? "#0A0A0A" : "#22c55e"}
        />
      </View>
    </Pressable>
  );
}

type AddExerciseSearchProps = {
  search: string;
  results: ExerciseAdd[];
  onSearch: (text: string) => void;
  onSelect: (exercise: ExerciseAdd) => void;
};

export default function AddExerciseSearch({
  search,
  results,
  onSearch,
  onSelect,
}: AddExerciseSearchProps) {
  const { t } = useI18n();
  const searching = search.trim().length > 0;

  return (
    <View className="px-5">
      <TextInput
        value={search}
        onChangeText={onSearch}
        placeholder={t.workout.builder.search}
        placeholderTextColor="#A1A1AA"
        className="mb-4 rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
      />

      {searching && results.length === 0 && (
        <Text className="mb-4 text-center text-sm text-neutral-500">
          {t.workout.builder.noMatch(search.trim())}
        </Text>
      )}

      {results.map((exercise) => (
        <ExerciseOptionRow
          key={exercise.id}
          exercise={exercise}
          onSelect={onSelect}
        />
      ))}
    </View>
  );
}
