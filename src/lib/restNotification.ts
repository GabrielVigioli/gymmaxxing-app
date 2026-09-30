import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

const CHANNEL_ID = "rest-timer";

let setupDone = false;
let permissionAsked = false;

// Com o app aberto o celular já vibra no fim do descanso, então a notificação
// só aparece com o app em segundo plano ou a tela desligada
export function setupRestNotifications() {
  if (setupDone) return;
  setupDone = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: false,
      shouldShowList: false,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: "Rest timer",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 400, 200, 400],
    }).catch((error) => console.log("Erro ao criar canal:", error));
  }
}

// Pede a permissão uma vez, no primeiro descanso
async function canNotify() {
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
    if (seconds < 1 || !(await canNotify())) return null;

    return await Notifications.scheduleNotificationAsync({
      content: {
        title: "Rest is over",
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
  if (!id) return;
  Notifications.cancelScheduledNotificationAsync(id).catch((error) =>
    console.log("Erro ao cancelar aviso do descanso:", error),
  );
}
