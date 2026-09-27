import { TextInput, View, Text, Pressable } from "react-native";
import { ExerciseAdd } from "@/types/exerciseAdd";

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
  return (
    <View className="flex-1">
      <TextInput
        value={search}
        onChangeText={onSearch}
        placeholder="Search Exercise..."
        placeholderTextColor="#A1A1AA"
        className="mx-8 mb-4 rounded-xl bg-[#202020] p-4 text-white"
      />

      {results.map((exercise) => (
        <Pressable
          key={exercise.id}
          className="mx-4 mb-4 rounded-2xl bg-[#202020] py-6"
          onPress={() => onSelect(exercise)}
        >
          <Text className="text-center text-2xl font-bold text-white">
            {exercise.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
