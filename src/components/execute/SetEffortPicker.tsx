import { View, Text, Pressable } from "react-native";
import { useI18n } from "@/i18n";
import { SetFlag } from "@/types/workoutSession";

// Valor guardado em cada opção (escala RPE): fácil, firme, bom, pesado, máximo.
// A cor sobe com o esforço, do verde ao vermelho
const OPTIONS = [
  { rpe: 6, color: "#22c55e" },
  { rpe: 7, color: "#84cc16" },
  { rpe: 8, color: "#eab308" },
  { rpe: 9, color: "#f97316" },
  { rpe: 10, color: "#ef4444" },
] as const;

const FLAGS: SetFlag[] = ["assisted", "cheat", "partial"];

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
            accessibilityLabel={`RPE ${option.rpe}, ${text.labels[option.rpe]}, ${text.hints[option.rpe]}`}
            className="h-10 flex-1 items-center justify-center rounded-lg border active:opacity-70"
            style={{
              borderColor: selected ? option.color : `${option.color}40`,
              backgroundColor: selected ? `${option.color}33` : "transparent",
            }}
          >
            <Text
              className="text-sm font-bold"
              style={{ color: selected ? "#ffffff" : option.color }}
            >
              {option.rpe}
            </Text>
            <Text
              className="text-[10px] font-semibold"
              numberOfLines={1}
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

type SetFlagPickerProps = {
  flag: SetFlag | null | undefined;
  // Quantas das últimas reps tiveram a marca; nulo = a série toda
  flagReps: number | null | undefined;
  // Reps da série: limite do contador
  reps: number;
  // Tocar de novo na marcada desmarca (null = série limpa)
  onChange: (flag: SetFlag | null, flagReps: number | null) => void;
};

// Série com ajuda, roubo ou meias reps, opcional. Marcada, mostra quantas das
// últimas reps foram assim (1 até a série toda)
export function SetFlagPicker({ flag, flagReps, reps, onChange }: SetFlagPickerProps) {
  const { t } = useI18n();
  const text = t.execute.setFlag;
  // Nulo ou acima das reps (reps editadas depois) = a série toda
  const count = Math.min(flagReps ?? reps, reps);
  const whole = count >= reps;
  // Contagem guardada: nulo quando cobre a série toda
  const store = (value: number) => (value >= reps ? null : value);

  return (
    <View className="mt-1.5">
      <View className="flex-row gap-1.5">
        {FLAGS.map((option) => {
          const selected = flag === option;
          return (
            <Pressable
              key={option}
              // Ao marcar começa na última rep (o caso comum); trocar o tipo mantém a contagem
              onPress={() =>
                selected ? onChange(null, null)
                : onChange(option, flag ? (flagReps ?? null) : store(1))
              }
              hitSlop={4}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              className={
                selected ?
                  "h-7 flex-1 items-center justify-center rounded-lg border border-sky-400 bg-sky-400/20 active:opacity-70"
                : "h-7 flex-1 items-center justify-center rounded-lg border border-neutral-700 active:opacity-70"
              }
            >
              <Text
                className={
                  selected ?
                    "text-xs font-semibold text-white"
                  : "text-xs font-semibold text-neutral-400"
                }
              >
                {text[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {flag && reps > 1 && (
        <View className="mt-1.5 flex-row items-center gap-2">
          <Text className="flex-1 text-xs text-neutral-400">
            {whole ? text.wholeSet : text.lastReps(count, reps)}
          </Text>
          <Pressable
            onPress={() => onChange(flag, store(Math.max(1, count - 1)))}
            disabled={count <= 1}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={text.fewer}
            className={`h-7 w-9 items-center justify-center rounded-lg border border-neutral-700 active:opacity-70 ${count <= 1 ? "opacity-40" : ""}`}
          >
            <Text className="text-base font-bold text-neutral-200">−</Text>
          </Pressable>
          <Text
            className="w-6 text-center text-sm font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {count}
          </Text>
          <Pressable
            onPress={() => onChange(flag, store(count + 1))}
            disabled={whole}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={text.more}
            className={`h-7 w-9 items-center justify-center rounded-lg border border-neutral-700 active:opacity-70 ${whole ? "opacity-40" : ""}`}
          >
            <Text className="text-base font-bold text-neutral-200">+</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
