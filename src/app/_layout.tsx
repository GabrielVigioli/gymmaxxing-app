import { DarkTheme, ThemeProvider, Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import "../global.css";
import { PreferencesProvider } from "@/lib/preferences";

export default function RootLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <StatusBar style="light" />
      <PreferencesProvider>
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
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
