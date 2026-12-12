import { supabase } from "@/lib/supabase";
import { cached } from "@/lib/cache";
import { getCurrentUser } from "@/lib/currentUser";

export type PreviousWorkout = {
  volume: number;
  durationSeconds: number;
  totalSets: number;
};

export type WorkoutContext = {
  previous: PreviousWorkout | null;
  pastSessions: { startedAt: string; volume: number }[];
};

export const emptyWorkoutContext: WorkoutContext = {
  previous: null,
  pastSessions: [],
};

type ContextSession = {
  workoutId: string | null;
  startedAt: string;
  durationSeconds: number;
  totalSets: number;
  volume: number;
};

async function fetchSessions(): Promise<ContextSession[]> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select(
      "workout_id, started_at, finished_at, session_exercises(session_sets(weight, reps, is_warmup))",
    )
    .order("started_at", { ascending: false })
    .limit(200);

  if (error) throw error;

  return data.map((session) => {
    const sets = session.session_exercises.flatMap(
      (exercise) => exercise.session_sets,
    );

    return {
      workoutId: session.workout_id,
      startedAt: session.started_at,
      durationSeconds: Math.max(
        0,
        Math.floor(
          (new Date(session.finished_at).getTime() -
            new Date(session.started_at).getTime()) /
            1000,
        ),
      ),
      // Volume inclui o aquecimento; a contagem de séries é só de trabalho
      totalSets: sets.filter((set) => !set.is_warmup).length,
      volume: sets.reduce((acc, set) => acc + set.weight * set.reps, 0),
    };
  });
}

// Com cache: sem internet o resumo ainda compara com o último treino e conta
// a semana certa, em vez de dizer "seu primeiro treino"
// workoutId nulo (treino livre): sem "último treino igual", mas conta a semana
export async function loadWorkoutContext(
  workoutId: string | null,
): Promise<WorkoutContext> {
  let sessions: ContextSession[];
  try {
    const user = await getCurrentUser();
    if (!user) return emptyWorkoutContext;
    sessions = (await cached(user.id, "workout-context", fetchSessions)).data;
  } catch (error) {
    console.log("Erro ao buscar contexto do treino:", error);
    return emptyWorkoutContext;
  }

  const last =
    workoutId ?
      sessions.find((session) => session.workoutId === workoutId)
    : undefined;

  return {
    previous:
      last ?
        {
          volume: last.volume,
          durationSeconds: last.durationSeconds,
          totalSets: last.totalSets,
        }
      : null,
    pastSessions: sessions.map((session) => ({
      startedAt: session.startedAt,
      volume: session.volume,
    })),
  };
}
