import { View, Text, Pressable } from "react-native";
import { useI18n } from "@/i18n";

// Valor guardado em cada opção (escala RPE): fácil, bom, pesado, máximo.
// A cor sobe com o esforço, do verde ao vermelho
const OPTIONS = [
  { rpe: 6, color: "#22c55e" },
  { rpe: 8, color: "#eab308" },
  { rpe: 9, color: "#f97316" },
  { rpe: 10, color: "#ef4444" },
] as const;

type SetEffortPickerProps = {
  rpe: number | null;
  // Tocar de novo na opção marcada desmarca (null = sem RPE)
  onChange: (rpe: number | null) => void;
};

// Esforço de uma série já feita, opcional
export default function SetEffortPicker({ rpe, onChange }: SetEffortPickerProps) {
  const { t } = useI18n();
  const text = t.execute.effortPrompt;

  return (
    <View className="mt-2 flex-row gap-1.5">
      {OPTIONS.map((option) => {
        const selected = rpe === option.rpe;
        return (
          <Pressable
            key={option.rpe}
            onPress={() => onChange(selected ? null : option.rpe)}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${text.labels[option.rpe]}, ${text.hints[option.rpe]}`}
            className="h-8 flex-1 items-center justify-center rounded-lg border active:opacity-70"
            style={{
              borderColor: selected ? option.color : `${option.color}40`,
              backgroundColor: selected ? `${option.color}33` : "transparent",
            }}
          >
            <Text
              className="text-xs font-bold"
              style={{ color: selected ? "#ffffff" : option.color }}
            >
              {text.labels[option.rpe]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
