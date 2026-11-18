import { supabase } from "@/lib/supabase";
import { WorkoutExercise } from "@/types/workoutExercise";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";
import { primaryMuscles, toTemplatePayload } from "@/utils/workoutBuilder";

// Cria (workoutId null) ou edita o treino com os exercícios numa transação só.
// Devolve o id do treino, ou null se nada foi salvo
export async function saveWorkoutTemplate(
  workoutId: string | null,
  name: string,
  exercises: WorkoutExercise[],
): Promise<string | null> {
  const { data, error } = await supabase.rpc("save_workout_template", {
    p_workout_id: workoutId,
    p_name: name,
    p_exercises: toTemplatePayload(exercises),
    p_muscle_groups: primaryMuscles(exercises),
    p_estimated_time: calculateEstimateTime(exercises),
  });

  if (error) {
    console.log("Erro ao salvar treino:", error);
    return null;
  }
  return data;
}
