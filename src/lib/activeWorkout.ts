import AsyncStorage from "@react-native-async-storage/async-storage";
import { WorkoutSession } from "@/types/workoutSession";

const STORAGE_KEY = "active-workout";

export type ActiveWorkout = {
  session: WorkoutSession;
  workoutName: string;
  currentExerciseIndex: number;
  weight: number;
  reps: number;
  rpe: number;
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

export async function clearActiveWorkout() {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.log("Erro ao limpar treino em andamento:", error);
  }
}
