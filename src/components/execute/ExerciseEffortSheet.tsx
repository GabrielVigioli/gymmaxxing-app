import { Modal, View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";

// Valor guardado em cada opção (escala RPE): fácil, bom, pesado, máximo.
// A cor sobe com o esforço, do verde ao vermelho
const OPTIONS = [
  { rpe: 6, color: "#22c55e" },
  { rpe: 8, color: "#eab308" },
  { rpe: 9, color: "#f97316" },
  { rpe: 10, color: "#ef4444" },
] as const;

type ExerciseEffortSheetProps = {
  visible: boolean;
  exerciseName: string;
  // null = pulou: as séries ficam sem RPE
  onAnswer: (rpe: number | null) => void;
};

// Uma pergunta por exercício, depois da última série, em vez de um RPE por série
export default function ExerciseEffortSheet({
  visible,
  exerciseName,
  onAnswer,
}: ExerciseEffortSheetProps) {
  const { t } = useI18n();
  const text = t.execute.effortPrompt;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => onAnswer(null)}
    >
      <View className="flex-1 justify-end bg-black/60">
        <Pressable className="flex-1" onPress={() => onAnswer(null)} />

        <View className="rounded-t-3xl border-t border-neutral-800 bg-[#151515] px-5 pb-10 pt-3">
          <View className="mb-5 items-center">
            <View className="h-1 w-10 rounded-full bg-neutral-700" />
          </View>

          <View className="flex-row items-center">
            <Ionicons name="checkmark-circle" size={18} color="#22c55e" />
            <Text className="ml-1.5 text-xs font-bold uppercase tracking-wider text-green-500">
              {text.done}
            </Text>
          </View>
          <Text className="mt-1 text-2xl font-bold text-white" numberOfLines={2}>
            {exerciseName}
          </Text>
          <Text className="mt-4 text-lg font-semibold text-neutral-200">
            {text.question}
          </Text>
          <Text className="mt-0.5 mb-4 text-sm text-neutral-500">
            {text.hint}
          </Text>

          <View className="flex-row flex-wrap justify-between gap-y-3">
            {OPTIONS.map(({ rpe, color }) => (
              <Pressable
                key={rpe}
                onPress={() => onAnswer(rpe)}
                accessibilityRole="button"
                accessibilityLabel={`${text.labels[rpe]}, ${text.hints[rpe]}`}
                className="w-[48%] overflow-hidden rounded-2xl border active:opacity-70"
                style={{
                  borderColor: `${color}66`,
                  backgroundColor: `${color}1A`,
                }}
              >
                <View className="h-1" style={{ backgroundColor: color }} />
                <View className="px-4 pb-4 pt-3">
                  <Text className="text-xl font-extrabold text-white">
                    {text.labels[rpe]}
                  </Text>
                  <Text className="mt-1 text-sm" style={{ color }}>
                    {text.hints[rpe]}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => onAnswer(null)}
            hitSlop={8}
            className="mt-4 py-2 active:opacity-70"
          >
            <Text className="text-center text-base font-semibold text-neutral-500">
              {text.skip}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
