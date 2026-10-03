import { Modal, View, Text, Pressable, ScrollView } from "react-native";
import { ExerciseAdd } from "@/types/exerciseAdd";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

type SwapExerciseSheetProps = {
  visible: boolean;
  muscleGroup: string;
  candidates: ExerciseAdd[];
  onPick: (exercise: ExerciseAdd) => void;
  onClose: () => void;
};

// Troca o exercício atual por outro do mesmo músculo, só neste treino
export default function SwapExerciseSheet({
  visible,
  muscleGroup,
  candidates,
  onPick,
  onClose,
}: SwapExerciseSheetProps) {
  const { t } = useI18n();

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable className="flex-1" onPress={onClose} />

        <View className="max-h-[80%] rounded-t-3xl border-t border-neutral-800 bg-[#151515]">
          <View className="items-center pt-3">
            <View className="h-1 w-10 rounded-full bg-neutral-700" />
          </View>

          <View className="px-5 pb-3 pt-4">
            <Text className="text-2xl font-bold text-white">
              {t.execute.swap.title}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.execute.swap.hint(muscleLabel(muscleGroup))}
            </Text>
          </View>

          <ScrollView
            contentContainerClassName="px-5 pb-10"
            showsVerticalScrollIndicator={false}
          >
            {candidates.length === 0 ?
              <Text className="py-6 text-center text-sm text-neutral-500">
                {t.execute.swap.empty}
              </Text>
            : candidates.map((exercise) => (
                <Pressable
                  key={exercise.id}
                  onPress={() => onPick(exercise)}
                  accessibilityRole="button"
                  className="mb-2 rounded-2xl border border-neutral-800 bg-[#0A0A0A] p-4 active:opacity-70"
                >
                  <Text className="text-base font-semibold text-white">
                    {exerciseLabel(exercise.name)}
                  </Text>
                </Pressable>
              ))
            }
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
