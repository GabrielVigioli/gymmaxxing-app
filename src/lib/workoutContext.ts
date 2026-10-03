import { supabase } from "@/lib/supabase";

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

export async function loadWorkoutContext(
  workoutId: string,
): Promise<WorkoutContext> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select(
      "workout_id, started_at, finished_at, session_exercises(session_sets(weight, reps, is_warmup))",
    )
    .order("started_at", { ascending: false })
    .limit(200);

  if (error) {
    console.log("Erro ao buscar contexto do treino:", error);
    return emptyWorkoutContext;
  }

  const sessions = data.map((session) => {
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

  const last = sessions.find((session) => session.workoutId === workoutId);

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
