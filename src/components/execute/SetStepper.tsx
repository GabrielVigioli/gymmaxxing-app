import { View, Text, Pressable } from "react-native";
import { useEffect, useRef } from "react";

type SetStepperProps = {
  label: string;
  value: number;
  unit: string;
  onIncrease: () => void;
  onDecrease: () => void;
  // Coluna estreita: valor em cima e os botões lado a lado embaixo
  compact?: boolean;
};

export default function SetStepper({
  label,
  value,
  unit,
  onIncrease,
  onDecrease,
  compact = false,
}: SetStepperProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopRepeat = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const startRepeat = (action: () => void) => {
    let delay = 150;

    const repeat = () => {
      action();
      delay = Math.max(40, delay * 0.9);
      timerRef.current = setTimeout(repeat, delay);
    };

    repeat();
  };

  useEffect(() => {
    return stopRepeat;
  }, []);

  if (compact) {
    return (
      <View className="items-center">
        <Text className="mb-1 text-sm text-neutral-500">{label}</Text>
        <View className="flex-row items-baseline">
          <Text
            className="text-4xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {value}
          </Text>
          <Text className="ml-1 text-base font-semibold text-neutral-500">
            {unit}
          </Text>
        </View>
        <View className="mt-3 flex-row gap-2">
          <Pressable
            className="h-12 w-14 items-center justify-center rounded-2xl bg-neutral-800 active:opacity-70"
            onPress={onDecrease}
            onLongPress={() => startRepeat(onDecrease)}
            onPressOut={stopRepeat}
            delayLongPress={400}
          >
            <Text className="text-2xl font-bold text-white">−</Text>
          </Pressable>
          <Pressable
            className="h-12 w-14 items-center justify-center rounded-2xl bg-neutral-800 active:opacity-70"
            onPress={onIncrease}
            onLongPress={() => startRepeat(onIncrease)}
            onPressOut={stopRepeat}
            delayLongPress={400}
          >
            <Text className="text-2xl font-bold text-white">+</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View>
      <Text className="mb-2 text-sm text-neutral-500">{label}</Text>

      <View className="flex-row items-center justify-between">
        <Pressable
          className="h-12 w-12 items-center justify-center rounded-2xl bg-neutral-800 active:opacity-70"
          onPress={onDecrease}
          onLongPress={() => startRepeat(onDecrease)}
          onPressOut={stopRepeat}
          delayLongPress={400}
        >
          <Text className="text-2xl font-bold text-white">−</Text>
        </Pressable>

        <View className="flex-row items-baseline">
          <Text
            className="text-5xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {value}
          </Text>
          <Text className="ml-1.5 text-lg font-semibold text-neutral-500">
            {unit}
          </Text>
        </View>

        <Pressable
          className="h-12 w-12 items-center justify-center rounded-2xl bg-neutral-800 active:opacity-70"
          onPress={onIncrease}
          onLongPress={() => startRepeat(onIncrease)}
          onPressOut={stopRepeat}
          delayLongPress={400}
        >
          <Text className="text-2xl font-bold text-white">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
