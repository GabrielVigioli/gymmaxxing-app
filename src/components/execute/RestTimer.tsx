import { View, Text, Pressable } from "react-native";
import { formatTime } from "@/utils/formatTime";
import { useI18n } from "@/i18n";

type RestTimerProps = {
  secondsLeft: number;
  totalSeconds: number;
  onSubtract: () => void;
  onAdd: () => void;
  onSkip: () => void;
  nextLabel: string;
  // Altura fixa: o timer ocupa o lugar do botão de concluir + pular exercício
  height: number;
};

export default function RestTimer({
  secondsLeft,
  totalSeconds,
  onSubtract,
  onAdd,
  onSkip,
  nextLabel,
  height,
}: RestTimerProps) {
  const { t } = useI18n();
  const progress = Math.min(100, (secondsLeft / totalSeconds) * 100);

  return (
    <View
      className="overflow-hidden rounded-2xl border border-blue-500/30 bg-blue-500/10"
      style={{ height }}
    >
      <View className="flex-1 flex-row items-center px-4">
        <View className="flex-1 pr-3">
          <Text className="text-xs font-semibold uppercase tracking-wider text-blue-300">
            {t.execute.rest.title}
          </Text>
          <Text
            className="text-5xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatTime(secondsLeft)}
          </Text>
          <Text className="text-xs text-blue-200/80" numberOfLines={1}>
            {nextLabel}
          </Text>
        </View>

        <View style={{ width: 132 }}>
          <Pressable
            onPress={onSkip}
            className="h-11 items-center justify-center rounded-xl bg-blue-500 active:opacity-80"
          >
            <Text className="text-base font-bold text-white">
              {t.execute.rest.skip}
            </Text>
          </Pressable>
          <View className="mt-2 flex-row gap-2">
            <Pressable
              onPress={onSubtract}
              className="h-9 flex-1 items-center justify-center rounded-lg bg-blue-500/15 active:opacity-70"
            >
              <Text className="text-sm font-bold text-blue-300">−15s</Text>
            </Pressable>
            <Pressable
              onPress={onAdd}
              className="h-9 flex-1 items-center justify-center rounded-lg bg-blue-500/15 active:opacity-70"
            >
              <Text className="text-sm font-bold text-blue-300">+15s</Text>
            </Pressable>
          </View>
        </View>
      </View>

      <View className="h-1.5 bg-blue-500/20">
        <View className="h-1.5 bg-blue-500" style={{ width: `${progress}%` }} />
      </View>
    </View>
  );
}
