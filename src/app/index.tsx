import { useEffect } from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { getPostLoginRoute } from "@/lib/profile";
import { useI18n } from "@/i18n";

export default function Index() {
  const { t } = useI18n();
  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      router.replace(data.session ? await getPostLoginRoute() : "/Login");
    });
  }, []);

  return (
    <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
      <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-green-500/10">
        <Text className="text-5xl">🏋️</Text>
      </View>
      <Text className="text-3xl font-bold text-white">{t.auth.appName}</Text>
      <Text className="mt-2 text-base text-neutral-500">
        {t.auth.preparing}
      </Text>
      <ActivityIndicator size="small" color="#22c55e" className="mt-6" />
    </View>
  );
}
