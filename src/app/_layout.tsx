import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
  Stack,
  router,
} from "expo-router";

import { useColorScheme, View, Text, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";

import "../global.css";
import { supabase } from "@/lib/supabase";

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      router.replace(data.session ? "/(tabs)/Home" : "/Login");
      setIsReady(true);
    });
  }, []);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
        <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-green-500/10">
          <Text className="text-5xl">🏋️</Text>
        </View>
        <Text className="text-3xl font-bold text-white">Gym Tracker</Text>
        <Text className="mt-2 text-base text-neutral-500">
          Preparing your workouts...
        </Text>
        <ActivityIndicator size="small" color="#22c55e" className="mt-6" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen name="Register" options={{ headerShown: false }} />
        <Stack.Screen name="Login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
    </ThemeProvider>
  );
}
