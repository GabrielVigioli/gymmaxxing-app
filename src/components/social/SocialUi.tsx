import { View, Text, Animated, Pressable, Share } from "react-native";
import { useEffect, useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import { INVITE_BASE_URL } from "@/lib/social";

// Compartilha o link de convite (abre a tela de adicionar amigo no app de quem recebe)
export function InviteButton({ username }: { username: string }) {
  const { t } = useI18n();
  return (
    <Pressable
      onPress={() =>
        Share.share({
          message: t.social.invite.message(
            INVITE_BASE_URL + encodeURIComponent(username),
          ),
        }).catch(() => {})
      }
      className="flex-row items-center self-center rounded-xl bg-green-500 px-3 py-2 active:opacity-80"
    >
      <Ionicons name="share-social" size={16} color="#fff" />
      <Text className="ml-1.5 font-semibold text-white">
        {t.social.invite.button}
      </Text>
    </Pressable>
  );
}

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
