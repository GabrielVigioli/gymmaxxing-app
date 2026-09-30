import { supabase } from "@/lib/supabase";
import { Tables } from "@/types/database.types";
import { Workout } from "@/types/workout";
import { WorkoutExercise } from "@/types/workoutExercise";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";

type WorkoutRow = Tables<"workouts"> & {
  workout_exercises: Tables<"workout_exercises">[];
};

const toWorkout = (row: WorkoutRow): Workout => {
  const exercises: WorkoutExercise[] = row.workout_exercises.map(
    (exercise) => ({
      id: exercise.id,
      name: exercise.name,
      muscleGroup: exercise.muscle_group,
      targetSets: exercise.target_sets,
      targetReps: exercise.target_reps,
      targetWeight: exercise.target_weight ?? undefined,
      restSeconds: exercise.rest_seconds ?? undefined,
    }),
  );

  return {
    id: row.id,
    name: row.name ?? "Workout",
    muscleGroups: row.muscle_groups,
    // Calculado na hora para treinos antigos também usarem a conta atual
    estimatedTime: calculateEstimateTime(exercises),
    exercises,
  };
};

export async function fetchWorkouts(userId: string): Promise<Workout[] | null> {
  const { data, error } = await supabase
    .from("workouts")
    .select("*, workout_exercises(*)")
    .eq("user_id", userId)
    .order("position")
    .order("created_at")
    .order("position", { referencedTable: "workout_exercises" });

  if (error) {
    console.log("Erro ao buscar workouts:", error);
    return null;
  }

  return data.map(toWorkout);
}

export async function fetchWorkout(id: string): Promise<Workout | null> {
  const { data, error } = await supabase
    .from("workouts")
    .select("*, workout_exercises(*)")
    .eq("id", id)
    .order("position", { referencedTable: "workout_exercises" })
    .maybeSingle();

  if (error || !data) {
    console.log("Erro ao buscar workout:", error);
    return null;
  }

  return toWorkout(data);
}

// Salva a ordem da lista na coluna position
export async function saveExerciseOrder(exercises: WorkoutExercise[]) {
  const results = await Promise.all(
    exercises.map((exercise, index) =>
      supabase
        .from("workout_exercises")
        .update({ position: index })
        .eq("id", exercise.id),
    ),
  );
  const failed = results.find((result) => result.error);

  if (failed) {
    console.log("Erro ao salvar ordem dos exercícios:", failed.error);
    return false;
  }
  return true;
}

export async function saveWorkoutOrder(workouts: Workout[]) {
  const results = await Promise.all(
    workouts.map((workout, index) =>
      supabase
        .from("workouts")
        .update({ position: index })
        .eq("id", workout.id),
    ),
  );
  const failed = results.find((result) => result.error);

  if (failed) {
    console.log("Erro ao salvar ordem dos treinos:", failed.error);
    return false;
  }
  return true;
}
