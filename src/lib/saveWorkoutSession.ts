import { supabase } from "@/lib/supabase";
import { WorkoutSession } from "@/types/workoutSession";

export async function saveWorkoutSession(
  session: WorkoutSession,
  workoutName: string,
): Promise<boolean> {
  const { data: savedSession, error: sessionError } = await supabase
    .from("workout_sessions")
    .insert({
      workout_id: session.workoutId,
      workout_name: workoutName,
      started_at: session.startedAt,
      finished_at: session.finishedAt ?? new Date().toISOString(),
    })
    .select()
    .single();

  if (sessionError) {
    console.log("Erro ao salvar sessão:", sessionError);
    return false;
  }

  const rollback = async () => {
    await supabase.from("workout_sessions").delete().eq("id", savedSession.id);
  };

  const { data: savedExercises, error: exercisesError } = await supabase
    .from("session_exercises")
    .insert(
      session.exercises.map((exercise, index) => ({
        session_id: savedSession.id,
        workout_exercise_id: exercise.exerciseId,
        position: index,
        name: exercise.name,
        muscle_group: exercise.muscleGroup,
        target_sets: exercise.targetSets,
        target_reps: exercise.targetReps,
        target_weight: exercise.targetWeight ?? null,
      })),
    )
    .select();

  if (exercisesError) {
    console.log("Erro ao salvar exercícios da sessão:", exercisesError);
    await rollback();
    return false;
  }

  const idByPosition = new Map(
    savedExercises.map((exercise) => [exercise.position, exercise.id]),
  );

  const setsToInsert = session.exercises.flatMap((exercise, index) =>
    exercise.sets.map((set) => ({
      session_exercise_id: idByPosition.get(index)!,
      set_number: set.setNumber,
      weight: set.weight,
      reps: set.reps,
      rpe: set.rpe,
      completed_at: set.completedAt,
    })),
  );

  if (setsToInsert.length > 0) {
    const { error: setsError } = await supabase
      .from("session_sets")
      .insert(setsToInsert);

    if (setsError) {
      console.log("Erro ao salvar séries:", setsError);
      await rollback();
      return false;
    }
  }

  return true;
}
