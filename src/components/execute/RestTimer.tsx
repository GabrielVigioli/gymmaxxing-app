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
};

export default function RestTimer({
  secondsLeft,
  totalSeconds,
  onSubtract,
  onAdd,
  onSkip,
  nextLabel,
}: RestTimerProps) {
  const { t } = useI18n();
  const progress = Math.min(100, (secondsLeft / totalSeconds) * 100);

  return (
    <View className="mb-4 overflow-hidden rounded-3xl border border-blue-500/30 bg-blue-500/10">
      <View className="flex-row items-center justify-between px-5 py-4">
        <View>
          <Text className="text-sm font-semibold text-blue-300">
            {t.execute.rest.title}
          </Text>
          <Text
            className="text-4xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatTime(secondsLeft)}
          </Text>
        </View>

        <View className="flex-row gap-2">
          <Pressable
            onPress={onSubtract}
            className="rounded-xl bg-blue-500/15 px-3 py-3 active:opacity-70"
          >
            <Text className="font-bold text-blue-300">−15s</Text>
          </Pressable>
          <Pressable
            onPress={onAdd}
            className="rounded-xl bg-blue-500/15 px-3 py-3 active:opacity-70"
          >
            <Text className="font-bold text-blue-300">+15s</Text>
          </Pressable>
          <Pressable
            onPress={onSkip}
            className="rounded-xl bg-blue-500 px-4 py-3 active:opacity-80"
          >
            <Text className="font-bold text-white">{t.execute.rest.skip}</Text>
          </Pressable>
        </View>
      </View>

      <Text className="px-5 pb-3 text-sm text-blue-200/80" numberOfLines={1}>
        {nextLabel}
      </Text>

      <View className="h-1.5 bg-blue-500/20">
        <View className="h-1.5 bg-blue-500" style={{ width: `${progress}%` }} />
      </View>
    </View>
  );
}
