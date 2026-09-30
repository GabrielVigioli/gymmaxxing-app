import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { signInWithGoogle } from "@/lib/auth";
import { getPostLoginRoute } from "@/lib/profile";
import { useI18n } from "@/i18n";

export default function GoogleButton({
  disabled,
  onError,
}: {
  disabled?: boolean;
  onError: (message: string | null) => void;
}) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  const handlePress = async () => {
    if (loading) return;

    setLoading(true);
    onError(null);

    const result = await signInWithGoogle();

    if (result === "success") {
      const route = await getPostLoginRoute();
      setLoading(false);
      router.replace(route);
      return;
    }

    setLoading(false);
    if (result === "failed") {
      onError(t.auth.google.failed);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      className="flex-row items-center justify-center gap-3 rounded-2xl border border-neutral-700 bg-[#151515] py-4 active:opacity-70"
    >
      {loading ?
        <ActivityIndicator size="small" color="#ffffff" />
      : <Ionicons name="logo-google" size={18} color="#ffffff" />}
      <Text className="text-base font-bold text-white">
        {loading ? t.auth.google.opening : t.auth.google.continue}
      </Text>
    </Pressable>
  );
}

export function OrDivider() {
  const { t } = useI18n();

  return (
    <View className="my-6 flex-row items-center gap-3">
      <View className="h-px flex-1 bg-neutral-800" />
      <Text className="text-sm text-neutral-500">{t.auth.or}</Text>
      <View className="h-px flex-1 bg-neutral-800" />
    </View>
  );
}
