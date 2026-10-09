import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { tr } from "@/i18n";

type NotificationsModule = typeof import("expo-notifications");

// Desde o SDK 53 o Expo Go no Android lança erro ao importar expo-notifications,
// então o módulo só é carregado fora do Expo Go (development build ou APK)
const isExpoGoAndroid =
  Platform.OS === "android" &&
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const Notifications: NotificationsModule | null = isExpoGoAndroid
  ? null
  : require("expo-notifications");

const CHANNEL_ID = "rest-timer";

let setupDone = false;
let permissionAsked = false;

// Com o app aberto o celular já vibra no fim do descanso, então os avisos locais
// só aparecem com o app em segundo plano. Push social (tem data.url) aparece sempre
export function setupRestNotifications() {
  if (!Notifications || setupDone) return;
  setupDone = true;

  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const social = typeof notification.request.content.data?.url === "string";
      return {
        shouldShowBanner: social,
        shouldShowList: social,
        shouldPlaySound: false,
        shouldSetBadge: false,
      };
    },
  });

  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: tr().stats.notification.channel,
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
    }).catch((error) => console.log("Erro ao criar canal:", error));
  }
}

// Pede a permissão uma vez, no primeiro descanso
export async function canNotify() {
  if (!Notifications) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (permissionAsked || !current.canAskAgain) return false;

  permissionAsked = true;
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

// Agenda o aviso de fim do descanso; devolve o id para cancelar depois
export async function scheduleRestEnd(
  seconds: number,
  nextLabel: string,
): Promise<string | null> {
  try {
    if (!Notifications || seconds < 1 || !(await canNotify())) return null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: tr().stats.notification.restOver,
        body: nextLabel,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.round(seconds),
        channelId: CHANNEL_ID,
      },
    });
  } catch (error) {
    console.log("Erro ao agendar aviso do descanso:", error);
    return null;
  }
}

export function cancelRestEnd(id: string | null) {
  if (!Notifications || !id) return;
  Notifications.cancelScheduledNotificationAsync(id).catch((error) =>
    console.log("Erro ao cancelar aviso do descanso:", error),
  );
}
