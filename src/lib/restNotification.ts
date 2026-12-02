import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { tr } from "@/i18n";

type NotificationsModule = typeof import("expo-notifications");

// Desde o SDK 53 o Expo Go no Android lança erro ao importar expo-notifications,
// então o módulo só é carregado fora do Expo Go (development build ou APK)
const isExpoGoAndroid =
  Platform.OS === "android" &&
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const Notifications: NotificationsModule | null =
  isExpoGoAndroid ? null : require("expo-notifications");

const CHANNEL_ID = "rest-timer";
// Aviso fixo "descansando" com os botões +30s e Pular (só com o app em segundo plano)
const STATUS_ID = "rest-status";
const CATEGORY_ID = "rest";
export const REST_ACTIONS = { add: "rest-add30", skip: "rest-skip" } as const;

let setupDone = false;
let permissionAsked = false;

// Com o app aberto o celular já vibra no fim do descanso, então os avisos locais
// só aparecem com o app em segundo plano. Push social (tem data.url) aparece sempre
export function setupRestNotifications() {
  if (!Notifications || setupDone) return;
  setupDone = true;

  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const data = notification.request.content.data;
      const social = typeof data?.url === "string";
      return {
        shouldShowBanner: social,
        shouldShowList: social || data?.restStatus === true,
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

  // Botões sem abrir o app: o treino em andamento ouve a resposta e ajusta o descanso
  Notifications.setNotificationCategoryAsync(CATEGORY_ID, [
    {
      identifier: REST_ACTIONS.add,
      buttonTitle: tr().stats.notification.add30,
      options: { opensAppToForeground: false },
    },
    {
      identifier: REST_ACTIONS.skip,
      buttonTitle: tr().stats.notification.skip,
      options: { opensAppToForeground: false },
    },
  ]).catch((error) => console.log("Erro ao criar botões do descanso:", error));
}

const clock = (at: number) => {
  const date = new Date(at);
  return `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
};

// ponytail: mostra a hora do fim, não uma contagem regressiva; contagem ao vivo
// precisa de cronômetro nativo (setUsesChronometer), que o expo-notifications não expõe
export async function showRestStatus(endsAt: number, nextLabel: string) {
  try {
    if (!Notifications || endsAt <= Date.now()) return;
    if (!(await Notifications.getPermissionsAsync()).granted) return;
    await Notifications.scheduleNotificationAsync({
      identifier: STATUS_ID,
      content: {
        title: tr().stats.notification.restUntil(clock(endsAt)),
        body: nextLabel,
        sticky: true,
        sound: false,
        categoryIdentifier: CATEGORY_ID,
        data: { restStatus: true },
      },
      trigger: { channelId: CHANNEL_ID },
    });
  } catch (error) {
    console.log("Erro ao mostrar o descanso:", error);
  }
}

export function hideRestStatus() {
  Notifications?.dismissNotificationAsync(STATUS_ID).catch(() => {});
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
