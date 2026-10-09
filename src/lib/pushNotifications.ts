import { Platform } from "react-native";
import Constants from "expo-constants";
import { Href, router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { getLanguage, tr } from "@/i18n";
import { Notifications, canNotify } from "@/lib/restNotification";

const CHANNEL_ID = "social";

// Push só abre estas telas; qualquer outra url é ignorada
const ROUTES = [
  "/Friends",
  "/FriendProfile",
  "/SessionDetail",
  "/Challenge",
  "/Workout",
];

let myToken: string | null = null;
let lastHandled: string | null = null;

// Registra o aparelho para receber os avisos sociais. Sem FCM/permissão o app segue sem push
export async function registerPush() {
  if (!Notifications) return;
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: tr().social.push.channel,
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    if (!(await canNotify())) return;

    const { data: token } = await Notifications.getExpoPushTokenAsync({
      projectId: Constants.expoConfig?.extra?.eas?.projectId,
    });
    const { error } = await supabase.rpc("register_push_token", {
      p_token: token,
      p_locale: getLanguage(),
    });
    if (error) throw error;
    myToken = token;
  } catch (error) {
    console.log("Push indisponível:", error);
  }
}

// Antes do logout: este aparelho para de receber avisos da conta
export async function unregisterPush() {
  if (!myToken) return;
  const { error } = await supabase.rpc("unregister_push_token", {
    p_token: myToken,
  });
  if (error) console.log("Erro ao remover token de push:", error);
  myToken = null;
}

// Toque na notificação abre a tela do evento (uma vez por notificação)
export function openFromNotification(
  response: import("expo-notifications").NotificationResponse | null,
) {
  if (!response) return;
  const { identifier, content } = response.notification.request;
  const url = content.data?.url;
  if (identifier === lastHandled || typeof url !== "string") return;
  lastHandled = identifier;
  Notifications?.clearLastNotificationResponse();

  if (ROUTES.some((route) => url === route || url.startsWith(`${route}?`))) {
    router.push(url as Href);
  }
}
