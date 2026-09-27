import { DarkTheme, DefaultTheme, ThemeProvider, Tabs } from "expo-router";
import { useColorScheme } from "react-native";
import "../../global.css";

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <Tabs>
        <Tabs.Screen name="Home" options={{ headerShown: false }} />
        <Tabs.Screen name="Workout" options={{ headerShown: false }} />
        <Tabs.Screen name="Progress" options={{ headerShown: false }} />
        <Tabs.Screen name="Profile" options={{ headerShown: false }} />
      </Tabs>
    </ThemeProvider>
  );
}
