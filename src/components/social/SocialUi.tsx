import { View, Text, Animated } from "react-native";
import { useEffect, useState } from "react";

const AVATAR_COLORS = [
  "#22c55e",
  "#3b82f6",
  "#a855f7",
  "#f59e0b",
  "#ef4444",
  "#14b8a6",
  "#ec4899",
];

// Cor estável por username
const colorOf = (name: string) => {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) % 997;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const color = colorOf(name);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color + "33",
        borderColor: color,
        borderWidth: 1.5,
      }}
      className="items-center justify-center"
    >
      <Text
        style={{ color, fontSize: size * 0.42 }}
        className="font-bold uppercase"
      >
        {name.charAt(0) || "?"}
      </Text>
    </View>
  );
}

// Fração do tempo do desafio já consumida (0 a 1)
export function timeProgress(startsAt: string, endsAt: string) {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  return Math.min(1, Math.max(0, (Date.now() - start) / (end - start || 1)));
}

// Barra que anima de 0 até a fração (0 a 1)
export function Bar({
  ratio,
  color = "#22c55e",
  height = 8,
}: {
  ratio: number;
  color?: string;
  height?: number;
}) {
  const [value] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(value, {
      toValue: Math.min(1, Math.max(0, ratio)),
      duration: 600,
      useNativeDriver: false,
    }).start();
  }, [ratio, value]);

  return (
    <View
      style={{ height, borderRadius: height / 2 }}
      className="overflow-hidden bg-neutral-800"
    >
      <Animated.View
        style={{
          height,
          borderRadius: height / 2,
          backgroundColor: color,
          width: value.interpolate({
            inputRange: [0, 1],
            outputRange: ["0%", "100%"],
          }),
        }}
      />
    </View>
  );
}
