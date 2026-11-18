import { supabase } from "@/lib/supabase";
import { ExerciseBests, bestsOf, mergeBests } from "@/utils/personalRecords";

export type PastSet = {
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number | null;
};

export type ExerciseHistory = {
  // notes = nota que a pessoa deixou no exercício naquele treino
  lastTime: Record<
    string,
    { date: string; sets: PastSet[]; notes: string | null }
  >;
  // Recordes de cada exercício (carga, 1RM estimado e volume)
  best: Record<string, ExerciseBests>;
};

export const emptyHistory: ExerciseHistory = { lastTime: {}, best: {} };

// Com `before`, considera só os treinos anteriores a essa data
export async function loadExerciseHistory(
  exerciseNames: string[],
  before?: string,
): Promise<ExerciseHistory> {
  if (exerciseNames.length === 0) return emptyHistory;

  let query = supabase
    .from("workout_sessions")
    .select(
      "started_at, session_exercises!inner(name, notes, session_sets(set_number, weight, reps, rpe))",
    )
    .in("session_exercises.name", exerciseNames)
    .eq("session_exercises.session_sets.is_warmup", false);
  if (before) query = query.lt("started_at", before);

  const { data, error } = await query.order("started_at", { ascending: false });

  if (error) {
    console.log("Erro ao buscar histórico dos exercícios:", error);
    return emptyHistory;
  }

  const lastTime: ExerciseHistory["lastTime"] = {};
  const best: ExerciseHistory["best"] = {};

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
        lastTime[exercise.name] = {
          date: session.started_at,
          sets,
          notes: exercise.notes,
        };
      }

      const previous = best[exercise.name];
      best[exercise.name] =
        previous ? mergeBests(previous, bestsOf(sets)) : bestsOf(sets);
    });
  });

  return { lastTime, best };
}
