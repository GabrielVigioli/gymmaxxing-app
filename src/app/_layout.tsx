import { useEffect } from "react";
import { AppState } from "react-native";
import { DarkTheme, ThemeProvider, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import "../global.css";
import { PreferencesProvider } from "@/lib/preferences";
import { I18nProvider } from "@/i18n";
import { flushPendingSaves } from "@/lib/pendingSaves";
import { refreshReminders } from "@/lib/weeklyGoal";
import { refreshBodyReminders } from "@/lib/reminders";
// Registra a task de GPS do cardio no carregamento do app
import "@/lib/gpsTracker";

export default function RootLayout() {
  // Envia treinos que ficaram pendentes sem rede: ao abrir o app e ao voltar a ele
  useEffect(() => {
    const refresh = () =>
      flushPendingSaves()
        .then(refreshReminders)
        .then(refreshBodyReminders);
    refresh();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => subscription.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={DarkTheme}>
        <StatusBar style="light" />
        <I18nProvider>
          <PreferencesProvider>
            <Stack>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="Register" options={{ headerShown: false }} />
              <Stack.Screen name="Login" options={{ headerShown: false }} />
              <Stack.Screen
                name="CheckEmail"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="auth-callback"
                options={{ headerShown: false }}
              />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="SessionDetail"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="FriendProfile"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="Challenge"
                options={{ headerShown: false }}
              />
              <Stack.Screen name="Settings" options={{ headerShown: false }} />
              <Stack.Screen
                name="invite/[username]"
                options={{ headerShown: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="i/[username]"
                options={{ headerShown: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="PersonalRecords"
                options={{ headerShown: false }}
              />
              <Stack.Screen name="AiReview" options={{ headerShown: false }} />
              <Stack.Screen
                name="BodyPhotos"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="PlanSetup"
                options={{ headerShown: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="Onboarding"
                options={{ headerShown: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="ExecuteWorkout"
                options={{ headerShown: false, gestureEnabled: false }}
              />
              <Stack.Screen
                name="RecordCardio"
                options={{ headerShown: false, gestureEnabled: false }}
              />
            </Stack>
          </PreferencesProvider>
        </I18nProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
