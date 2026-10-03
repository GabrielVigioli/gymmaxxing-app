import AsyncStorage from "@react-native-async-storage/async-storage";
import { createUuid } from "@/utils/uuid";
import { CardioKind } from "@/lib/cardio";

const STORAGE_KEY = "active-cardio";

// Cronômetro guardado com timestamps, não com contagem: sobrevive ao app ser
// fechado. Tempo parado = accumulatedMs; rodando desde runningSince
export type ActiveCardio = {
  id: string; // vira o id da linha no banco (reenvio não duplica)
  kind: CardioKind;
  gps?: boolean; // distância medida pelo GPS (trilha em gpsTracker)
  startedAt: number;
  accumulatedMs: number;
  runningSince: number | null;
};

export const startActiveCardio = (kind: CardioKind, gps: boolean): ActiveCardio => ({
  id: createUuid(),
  kind,
  gps,
  startedAt: Date.now(),
  accumulatedMs: 0,
  runningSince: Date.now(),
});

export const elapsedMs = (state: ActiveCardio, now = Date.now()) =>
  state.accumulatedMs + (state.runningSince ? now - state.runningSince : 0);

export const pauseActiveCardio = (state: ActiveCardio): ActiveCardio => ({
  ...state,
  accumulatedMs: elapsedMs(state),
  runningSince: null,
});

export const resumeActiveCardio = (state: ActiveCardio): ActiveCardio => ({
  ...state,
  runningSince: Date.now(),
});

export async function saveActiveCardio(state: ActiveCardio) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.log("Erro ao salvar cardio em andamento:", error);
  }
}

export async function loadActiveCardio(): Promise<ActiveCardio | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveCardio) : null;
  } catch (error) {
    console.log("Erro ao ler cardio em andamento:", error);
    return null;
  }
}

export async function clearActiveCardio() {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.log("Erro ao limpar cardio em andamento:", error);
  }
}
