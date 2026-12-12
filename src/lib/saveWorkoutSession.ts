import { supabase } from "@/lib/supabase";
import { WorkoutSession } from "@/types/workoutSession";
import { SessionExercisePayload } from "@/utils/sessionEdit";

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
    // Só manda quando preenchidos: com o banco ainda sem a migration de
    // feeling/notes, treinos sem eles continuam salvando
    ...(session.feeling ? { p_feeling: session.feeling } : {}),
    ...(session.notes?.trim() ? { p_notes: session.notes.trim() } : {}),
    p_exercises: session.exercises.map((exercise) => ({
      // "" (exercício adicionado no meio do treino) vira nulo no banco
      workout_exercise_id: exercise.exerciseId,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      target_sets: exercise.targetSets,
      target_reps: exercise.targetReps,
      target_weight: exercise.targetWeight ?? null,
      notes: exercise.notes?.trim() || null,
      // Aquecimentos vão primeiro e marcados; as telas de volume e recordes os ignoram
      sets: [
        ...(exercise.warmups ?? []).map((set) => ({
          set_number: set.setNumber,
          weight: set.weight,
          reps: set.reps,
          rpe: null,
          completed_at: set.completedAt,
          is_warmup: true,
        })),
        ...exercise.sets.map((set) => ({
          set_number: set.setNumber,
          weight: set.weight,
          reps: set.reps,
          rpe: set.rpe,
          completed_at: set.completedAt,
          is_warmup: false,
          flag: set.flag ?? null,
          flag_reps: set.flag ? (set.flagReps ?? null) : null,
        })),
      ],
    })),
  });

  if (error) {
    console.log("Erro ao salvar treino:", error);
    return false;
  }

  return true;
}

// Edição de um treino já feito (precisa de internet). Troca exercícios e séries
// numa transação; datas, nome e vínculo com o treino continuam os mesmos.
export async function updateWorkoutSession(
  sessionId: string,
  exercises: SessionExercisePayload[],
): Promise<boolean> {
  const { error } = await supabase.rpc("update_workout_session", {
    p_session_id: sessionId,
    p_exercises: exercises,
  });

  if (error) {
    console.log("Erro ao editar treino:", error);
    return false;
  }

  return true;
}
