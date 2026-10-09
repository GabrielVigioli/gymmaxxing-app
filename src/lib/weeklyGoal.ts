import { useCallback, useState } from "react";
import { Platform } from "react-native";
import { useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "@/lib/supabase";
import { Notifications, canNotify } from "@/lib/restNotification";
import { getWeekStart } from "@/utils/weekStats";
import { todayKey } from "@/lib/bodyWeight";
import { getCurrentUser } from "@/lib/currentUser";
import { tr } from "@/i18n";

// Meta semanal e lembrete de treino. O lembrete fica só no aparelho; a meta também
// vai para profiles.weekly_goal, para a sequência sobreviver à troca de celular
export type WeeklyGoal = {
  perWeek: number; // 0 = sem meta
  reminder: boolean;
  hour: number;
  minute: number;
};

export const MIN_GOAL = 1;
export const MAX_GOAL = 7;

const GOAL_KEY = "weekly-goal";
const IDS_KEY = "weekly-goal-reminder-ids";
const CHANNEL_ID = "workout-reminder";
const HORIZON_DAYS = 7;

export const DEFAULT_GOAL: WeeklyGoal = {
  perWeek: 0,
  reminder: false,
  hour: 18,
  minute: 0,
};

export async function loadWeeklyGoal(): Promise<WeeklyGoal> {
  try {
    const raw = await AsyncStorage.getItem(GOAL_KEY);
    if (raw) return { ...DEFAULT_GOAL, ...JSON.parse(raw) };
  } catch (error) {
    console.log("Erro ao ler meta semanal:", error);
    return DEFAULT_GOAL;
  }

  // Aparelho novo: recupera a meta do perfil
  const { data } = await supabase
    .from("profiles")
    .select("weekly_goal")
    .maybeSingle();
  if (!data?.weekly_goal) return DEFAULT_GOAL;
  const goal = { ...DEFAULT_GOAL, perWeek: data.weekly_goal };
  await AsyncStorage.setItem(GOAL_KEY, JSON.stringify(goal)).catch(() => {});
  return goal;
}

export async function saveWeeklyGoal(goal: WeeklyGoal) {
  try {
    await AsyncStorage.setItem(GOAL_KEY, JSON.stringify(goal));
  } catch (error) {
    console.log("Erro ao salvar meta semanal:", error);
  }

  const user = await getCurrentUser();
  if (!user) return;
  const { error } = await supabase
    .from("profiles")
    .update({ weekly_goal: goal.perWeek })
    .eq("user_id", user.id);
  if (error) console.log("Erro ao salvar meta no perfil:", error);
}

// Meta atual na tela; relê ao focar (a Profile pode ter mudado)
export function useWeeklyGoal() {
  const [goal, setGoal] = useState<WeeklyGoal>(DEFAULT_GOAL);

  useFocusEffect(
    useCallback(() => {
      loadWeeklyGoal().then(setGoal);
    }, []),
  );

  return goal;
}

// Ids fixos por dia do horizonte: reagendar com o mesmo id substitui o anterior,
// então chamadas simultâneas (abrir o app + voltar ao foreground) não duplicam
const reminderId = (offset: number) => `${CHANNEL_ID}-${offset}`;

async function cancelOldReminders() {
  const notifications = Notifications;
  if (!notifications) return;
  try {
    // Cancela pelo que está agendado, não por ids salvos: versões antigas perdiam
    // ids e deixavam lembretes órfãos. Só o lembrete usa gatilho "date"; o aviso
    // do descanso usa "timeInterval" e fica intacto
    const scheduled = await notifications.getAllScheduledNotificationsAsync();
    const ids = scheduled
      .filter((n) => (n.trigger as { type?: string } | null)?.type === "date")
      .map((n) => n.identifier);
    await Promise.all(
      ids.map((id) => notifications.cancelScheduledNotificationAsync(id)),
    );
    await AsyncStorage.removeItem(IDS_KEY);
  } catch (error) {
    console.log("Erro ao cancelar lembretes:", error);
  }
}

// Dias treinados desta semana (AAAA-MM-DD). Sem rede, assume que nenhum
async function trainedDaysThisWeek(): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select("started_at")
    .gte("started_at", getWeekStart(new Date()).toISOString());

  if (error || !data) return new Set();
  return new Set(data.map((row) => todayKey(new Date(row.started_at))));
}

// Reagenda os próximos 7 dias: pula hoje se já treinou e pula o resto da semana
// quando a meta já foi batida. Chamar ao abrir o app, ao terminar um treino e
// ao mudar a configuração
export async function refreshReminders(): Promise<void> {
  try {
    if (!Notifications) return;
    await cancelOldReminders();

    const goal = await loadWeeklyGoal();
    if (!goal.reminder || goal.perWeek < MIN_GOAL) return;
    if (!(await canNotify())) return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: tr().profile.goal.channel,
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const trained = await trainedDaysThisWeek();
    const goalMet = trained.size >= goal.perWeek;
    const thisWeekStart = getWeekStart(new Date()).getTime();
    const now = Date.now();

    for (let offset = 0; offset < HORIZON_DAYS; offset++) {
      const when = new Date();
      when.setDate(when.getDate() + offset);
      when.setHours(goal.hour, goal.minute, 0, 0);

      if (when.getTime() <= now) continue;
      if (trained.has(todayKey(when))) continue;
      if (goalMet && getWeekStart(when).getTime() === thisWeekStart) continue;

      await Notifications.scheduleNotificationAsync({
        identifier: reminderId(offset),
        content: {
          title: tr().profile.goal.notificationTitle,
          body: tr().profile.goal.notificationBody(
            Math.max(1, goal.perWeek - trained.size),
          ),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: when,
          channelId: CHANNEL_ID,
        },
      });
    }
  } catch (error) {
    console.log("Erro ao agendar lembretes:", error);
  }
}
