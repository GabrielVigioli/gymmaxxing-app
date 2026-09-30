import { DarkTheme, ThemeProvider, Tabs } from "expo-router";
import { ColorValue } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import "../../global.css";

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon =
  (active: IconName, inactive: IconName) =>
  ({
    focused,
    color,
    size,
  }: {
    focused: boolean;
    color: ColorValue;
    size: number;
  }) => (
    <Ionicons name={focused ? active : inactive} size={size} color={color} />
  );

export default function TabLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: "#22c55e",
          tabBarInactiveTintColor: "#737373",
          tabBarStyle: {
            backgroundColor: "#0A0A0A",
            borderTopColor: "#1f1f1f",
          },
          tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        }}
      >
        <Tabs.Screen
          name="Home"
          options={{ tabBarIcon: tabIcon("home", "home-outline") }}
        />
        <Tabs.Screen
          name="Workout"
          options={{ tabBarIcon: tabIcon("barbell", "barbell-outline") }}
        />
        <Tabs.Screen
          name="Progress"
          options={{ tabBarIcon: tabIcon("stats-chart", "stats-chart-outline") }}
        />
        <Tabs.Screen
          name="Profile"
          options={{ tabBarIcon: tabIcon("person", "person-outline") }}
        />
      </Tabs>
    </ThemeProvider>
  );
}
