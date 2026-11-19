import AsyncStorage from "@react-native-async-storage/async-storage";
import { tr } from "@/i18n";
import { canNotify, Notifications } from "@/lib/restNotification";
import { fetchBodyWeights } from "@/lib/bodyWeight";
import { fetchBodyPhotos } from "@/lib/bodyPhotos";

export type ReminderKind = "weighIn" | "photo";

const CONFIG = {
  weighIn: { days: 7, key: "reminder-weigh-in" },
  photo: { days: 30, key: "reminder-photo" },
} as const;

const REMINDER_HOUR = 9;

// Dia da última medição + N dias, às 9h locais. Se já passou, amanhã às 9h
// (nunca dispara na hora). `last` é AAAA-MM-DD.
export function reminderDate(last: string, days: number, now = new Date()) {
  const [y, m, d] = last.split("-").map(Number);
  const target = new Date(y, m - 1, d + days, REMINDER_HOUR);
  if (target.getTime() > now.getTime()) return target;
  return new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    REMINDER_HOUR,
  );
}

// Padrão: desligado
export async function isReminderOn(kind: ReminderKind) {
  return (await AsyncStorage.getItem(CONFIG[kind].key).catch(() => null)) === "1";
}

async function lastDate(kind: ReminderKind): Promise<string | null> {
  if (kind === "weighIn") {
    const weights = await fetchBodyWeights();
    return weights?.at(-1)?.date ?? null;
  }
  const photos = await fetchBodyPhotos();
  return photos?.[0]?.date ?? null;
}

// Identificador estável: o agendamento antigo é sempre substituído
async function reschedule(kind: ReminderKind) {
  if (!Notifications) return;
  const { days, key } = CONFIG[kind];
  await Notifications.cancelScheduledNotificationAsync(key).catch(() => {});
  if (!(await isReminderOn(kind))) return;

  const last = await lastDate(kind);
  if (!last) return; // sem registro ainda, nada a lembrar

  const text = tr().profile.reminders;
  await Notifications.scheduleNotificationAsync({
    identifier: key,
    content: {
      title: kind === "weighIn" ? text.weighInTitle : text.photoTitle,
      body: kind === "weighIn" ? text.weighInBody : text.photoBody,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: reminderDate(last, days),
      channelId: "rest-timer",
    },
  });
}

// Ao abrir/voltar ao app e após registrar peso. Falha de rede não derruba nada
export async function refreshBodyReminders() {
  for (const kind of ["weighIn", "photo"] as const) {
    await reschedule(kind).catch((error) =>
      console.log("Erro ao agendar lembrete:", error),
    );
  }
}

// Liga/desliga; ao ligar pede permissão. Devolve o estado final.
export async function setReminder(kind: ReminderKind, on: boolean) {
  if (on && !(await canNotify())) return false;
  await AsyncStorage.setItem(CONFIG[kind].key, on ? "1" : "0").catch(() => {});
  await reschedule(kind).catch((error) =>
    console.log("Erro ao agendar lembrete:", error),
  );
  return on;
}
