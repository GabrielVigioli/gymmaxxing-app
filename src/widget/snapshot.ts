import { createElement } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { requestWidgetUpdate } from "react-native-android-widget";
import type { Language } from "@/i18n";
import { StreakWidget } from "@/widget/StreakWidget";

// Resumo que o widget lê com o app fechado. A Home grava quando carrega dados
// frescos; o widget só lê, nunca consulta o Supabase
export type WidgetSnapshot = {
  streak: number; // semanas seguidas
  workoutsThisWeek: number;
  weeklyGoal: number; // 0 = sem meta
  nextWorkout: string | null;
  language: Language;
};

export const WIDGET_NAME = "StreakWidget";
const KEY = "widget-snapshot";

export async function loadWidgetSnapshot(): Promise<WidgetSnapshot | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as WidgetSnapshot) : null;
  } catch {
    return null;
  }
}

// Guarda o resumo e manda o widget se redesenhar. Só Android (iOS fora do escopo)
export async function saveWidgetSnapshot(snapshot: WidgetSnapshot) {
  if (Platform.OS !== "android") return;
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(snapshot));
    await requestWidgetUpdate({
      widgetName: WIDGET_NAME,
      renderWidget: () => createElement(StreakWidget, { snapshot }),
    });
  } catch (error) {
    console.log("Erro ao atualizar o widget:", error);
  }
}
