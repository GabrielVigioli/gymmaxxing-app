import { supabase } from "@/lib/supabase";
import { WorkoutSession } from "@/types/workoutSession";

// Uma chamada só: o banco salva sessão, exercícios e séries juntos, ou nada.
// session.id precisa ser um UUID fixo para reenvios não duplicarem o treino.
export async function saveWorkoutSession(
  session: WorkoutSession,
  workoutName: string,
): Promise<boolean> {
  const { error } = await supabase.rpc("save_workout_session", {
    p_session_id: session.id,
    p_workout_id: session.workoutId,
    p_workout_name: workoutName,
    p_started_at: session.startedAt,
    p_finished_at: session.finishedAt ?? new Date().toISOString(),
    p_exercises: session.exercises.map((exercise) => ({
      workout_exercise_id: exercise.exerciseId,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      target_sets: exercise.targetSets,
      target_reps: exercise.targetReps,
      target_weight: exercise.targetWeight ?? null,
      sets: exercise.sets.map((set) => ({
        set_number: set.setNumber,
        weight: set.weight,
        reps: set.reps,
        rpe: set.rpe,
        completed_at: set.completedAt,
      })),
    })),
  });

  if (error) {
    console.log("Erro ao salvar treino:", error);
    return false;
  }

  return true;
}
