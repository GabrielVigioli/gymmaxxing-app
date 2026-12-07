import AsyncStorage from "@react-native-async-storage/async-storage";
import { WorkoutSession } from "@/types/workoutSession";
import type { LiveTip } from "../../supabase/functions/_shared/coach";

const STORAGE_KEY = "active-workout";
// Dica e chat do coach por exercício do treino em andamento
const LIVE_COACH_KEY = "active-workout-coach";

export type LiveCoachMessage = { role: "user" | "assistant"; content: string };
export type LiveCoachEntry = {
  tip?: LiveTip;
  // Assinatura das séries quando a dica foi pedida
  tipKey?: string;
  chat?: LiveCoachMessage[];
};
// Por id do exercício no treino (ExerciseSession.id)
export type LiveCoachState = Record<string, LiveCoachEntry>;

export type ActiveWorkout = {
  session: WorkoutSession;
  workoutName: string;
  currentExerciseIndex: number;
  weight: number;
  reps: number;
  restEndsAt: number | null;
  restTotal: number;
};

export async function saveActiveWorkout(state: ActiveWorkout) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.log("Erro ao salvar treino em andamento:", error);
  }
}

export async function loadActiveWorkout(): Promise<ActiveWorkout | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveWorkout) : null;
  } catch (error) {
    console.log("Erro ao ler treino em andamento:", error);
    return null;
  }
}

// Guardado com o id do treino: estado de outro treino não aparece neste
export async function loadLiveCoach(sessionId: string): Promise<LiveCoachState> {
  try {
    const raw = await AsyncStorage.getItem(LIVE_COACH_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    return saved?.sessionId === sessionId ? saved.exercises : {};
  } catch {
    return {};
  }
}

export async function saveLiveCoach(sessionId: string, exercises: LiveCoachState) {
  try {
    await AsyncStorage.setItem(LIVE_COACH_KEY, JSON.stringify({ sessionId, exercises }));
  } catch (error) {
    console.log("Erro ao salvar o coach do treino:", error);
  }
}

export async function clearActiveWorkout() {
  try {
    await AsyncStorage.multiRemove([STORAGE_KEY, LIVE_COACH_KEY]);
  } catch (error) {
    console.log("Erro ao limpar treino em andamento:", error);
  }
}
