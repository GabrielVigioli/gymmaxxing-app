import { supabase } from "@/lib/supabase";

export type PastSet = {
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number;
};

export type ExerciseHistory = {
  lastTime: Record<string, { date: string; sets: PastSet[] }>;
  bestWeight: Record<string, number>;
};

export const emptyHistory: ExerciseHistory = { lastTime: {}, bestWeight: {} };

export async function loadExerciseHistory(
  exerciseNames: string[],
): Promise<ExerciseHistory> {
  if (exerciseNames.length === 0) return emptyHistory;

  const { data, error } = await supabase
    .from("workout_sessions")
    .select(
      "started_at, session_exercises!inner(name, session_sets(set_number, weight, reps, rpe))",
    )
    .in("session_exercises.name", exerciseNames)
    .order("started_at", { ascending: false });

  if (error) {
    console.log("Erro ao buscar histórico dos exercícios:", error);
    return emptyHistory;
  }

  const lastTime: ExerciseHistory["lastTime"] = {};
  const bestWeight: ExerciseHistory["bestWeight"] = {};

  data.forEach((session) => {
    session.session_exercises.forEach((exercise) => {
      if (exercise.session_sets.length === 0) return;

      const sets = [...exercise.session_sets]
        .sort((a, b) => a.set_number - b.set_number)
        .map((set) => ({
          setNumber: set.set_number,
          weight: set.weight,
          reps: set.reps,
          rpe: set.rpe,
        }));

      if (!lastTime[exercise.name]) {
        lastTime[exercise.name] = { date: session.started_at, sets };
      }

      const heaviest = Math.max(...sets.map((set) => set.weight));
      bestWeight[exercise.name] = Math.max(
        bestWeight[exercise.name] ?? 0,
        heaviest,
      );
    });
  });

  return { lastTime, bestWeight };
}
