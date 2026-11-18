import { TextInput, View, Text, Pressable } from "react-native";
import { ExerciseAdd } from "@/types/exerciseAdd";
import { exercises } from "@/data/exercises";
import { exerciseLabel, foldText, muscleLabel, useI18n } from "@/i18n";

// Busca no catálogo pelo nome em inglês e no idioma atual, sem ligar para acentos
export const searchCatalog = (
  search: string,
  exclude: (exercise: ExerciseAdd) => boolean,
) => {
  const query = foldText(search.trim());
  if (query === "") return [];
  return exercises.filter(
    (exercise) =>
      (foldText(exercise.name).includes(query) ||
        foldText(exerciseLabel(exercise.name)).includes(query)) &&
      !exclude(exercise),
  );
};

type ExerciseOptionRowProps = {
  exercise: ExerciseAdd;
  onSelect: (exercise: ExerciseAdd) => void;
};

export function ExerciseOptionRow({ exercise, onSelect }: ExerciseOptionRowProps) {
  const { t } = useI18n();
  return (
    <Pressable
      className="mb-3 flex-row items-center justify-between rounded-2xl border border-neutral-800 bg-[#151515] p-4 active:opacity-70"
      onPress={() => onSelect(exercise)}
    >
      <View>
        <Text className="text-base font-bold text-white">
          {exerciseLabel(exercise.name)}
        </Text>
        <Text className="mt-1 text-sm text-neutral-500">
          {muscleLabel(exercise.muscleGroup)}
        </Text>
      </View>

      <View className="h-8 w-8 items-center justify-center rounded-full bg-green-500/10">
        <Text className="text-lg font-bold text-green-500">+</Text>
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
