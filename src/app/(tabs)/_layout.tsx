import { DarkTheme, ThemeProvider, Tabs } from "expo-router";
import { useEffect } from "react";
import { AppState, ColorValue } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import "../../global.css";
import { useI18n } from "@/i18n";
import { listFriendships, useIncomingCount } from "@/lib/social";
import { Notifications, setupRestNotifications } from "@/lib/restNotification";
import { openFromNotification, registerPush } from "@/lib/pushNotifications";

type IconName = keyof typeof Ionicons.glyphMap;

const tabIcon = (active: IconName, inactive: IconName) => {
  function TabIcon({
    focused,
    color,
    size,
  }: {
    focused: boolean;
    color: ColorValue;
    size: number;
  }) {
    return (
      <Ionicons name={focused ? active : inactive} size={size} color={color as string} />
    );
  }
  return TabIcon;
};

// Atualiza o badge de pedidos; falha de rede só deixa o número antigo
const refreshIncoming = () => listFriendships().catch(() => {});

export default function TabLayout() {
  const { t } = useI18n();
  const incoming = useIncomingCount();

  useEffect(() => {
    setupRestNotifications();
    registerPush();
    refreshIncoming();

    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") refreshIncoming();
    });
    if (!Notifications) return () => appState.remove();

    // App fechado: a notificação que abriu o app chega antes do listener
    openFromNotification(Notifications.getLastNotificationResponse());
    const received =
      Notifications.addNotificationReceivedListener(refreshIncoming);
    const tapped =
      Notifications.addNotificationResponseReceivedListener(
        openFromNotification,
      );
    return () => {
      appState.remove();
      received.remove();
      tapped.remove();
    };
  }, []);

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
          options={{
            title: t.tabs.Home,
            tabBarIcon: tabIcon("home", "home-outline"),
          }}
        />
        <Tabs.Screen
          name="Workout"
          options={{
            title: t.tabs.Workout,
            tabBarIcon: tabIcon("barbell", "barbell-outline"),
          }}
        />
        <Tabs.Screen
          name="Progress"
          options={{
            title: t.tabs.Progress,
            tabBarIcon: tabIcon("stats-chart", "stats-chart-outline"),
          }}
        />
        <Tabs.Screen
          name="Friends"
          options={{
            title: t.tabs.Friends,
            tabBarIcon: tabIcon("people", "people-outline"),
            tabBarBadge: incoming > 0 ? incoming : undefined,
            tabBarBadgeStyle: { backgroundColor: "#22c55e", color: "#fff" },
          }}
        />
        <Tabs.Screen
          name="Profile"
          options={{
            title: t.tabs.Profile,
            tabBarIcon: tabIcon("person", "person-outline"),
          }}
        />
      </Tabs>
    </ThemeProvider>
  );
}
