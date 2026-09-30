import { DarkTheme, ThemeProvider, Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { View, Text, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";

import "../global.css";
import { supabase } from "@/lib/supabase";
import { getPostLoginRoute } from "@/lib/profile";
import { PreferencesProvider } from "@/lib/preferences";

export default function RootLayout() {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      router.replace(data.session ? await getPostLoginRoute() : "/Login");
      setIsReady(true);
    });
  }, []);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
        <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-green-500/10">
          <Text className="text-5xl">🏋️</Text>
        </View>
        <Text className="text-3xl font-bold text-white">Gymmaxxing</Text>
        <Text className="mt-2 text-base text-neutral-500">
          Preparing your workouts...
        </Text>
        <ActivityIndicator size="small" color="#22c55e" className="mt-6" />
      </View>
    );
  }

  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />
      <PreferencesProvider>
      <Stack>
        <Stack.Screen name="Register" options={{ headerShown: false }} />
        <Stack.Screen name="Login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="SessionDetail" options={{ headerShown: false }} />
        <Stack.Screen
          name="Onboarding"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen
          name="ExecuteWorkout"
          options={{ headerShown: false, gestureEnabled: false }}
        />
      </Stack>
      </PreferencesProvider>
    </ThemeProvider>
  );
}
