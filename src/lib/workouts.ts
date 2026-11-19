import { supabase } from "@/lib/supabase";
import { Cached, cached, orThrow } from "@/lib/cache";
import { Tables } from "@/types/database.types";
import { Workout } from "@/types/workout";
import { WorkoutExercise } from "@/types/workoutExercise";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";
import { deriveMuscleGroups } from "@/utils/workoutMuscles";

type WorkoutRow = Tables<"workouts"> & {
  workout_exercises: Tables<"workout_exercises">[];
};

export const toWorkout = (row: WorkoutRow): Workout => {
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
    // Vem dos exercícios; a coluna (foco escolhido) só vale se não há exercícios
    muscleGroups: deriveMuscleGroups(exercises, row.muscle_groups),
    focusMuscles: row.muscle_groups,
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

// Lista com cache: sem rede devolve a última guardada. Os treinos já vêm com
// os exercícios, então a lista guardada também serve para iniciar um treino offline
export function fetchWorkoutsCached(userId: string): Promise<Cached<Workout[]>> {
  return cached(userId, "workouts", async () =>
    orThrow(await fetchWorkouts(userId)),
  );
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

// Cria o treino com os exercícios; devolve o id ou null se falhar
export async function createWorkout(
  userId: string,
  workout: { name: string; muscleGroups: string[]; exercises: WorkoutExercise[] },
  position: number,
): Promise<string | null> {
  const { data: created, error } = await supabase
    .from("workouts")
    .insert({
      user_id: userId,
      name: workout.name,
      muscle_groups: workout.muscleGroups,
      estimated_time: calculateEstimateTime(workout.exercises),
      position,
    })
    .select()
    .single();

  if (error) {
    console.log("Erro ao criar workout:", error);
    return null;
  }

  const { error: exerciseError } = await supabase
    .from("workout_exercises")
    .insert(
      workout.exercises.map((exercise, index) => ({
        workout_id: created.id,
        position: index,
        name: exercise.name,
        muscle_group: exercise.muscleGroup,
        target_sets: exercise.targetSets,
        target_reps: exercise.targetReps,
        target_weight: exercise.targetWeight ?? null,
        rest_seconds: exercise.restSeconds ?? null,
      })),
    );

  if (exerciseError) {
    console.log("Erro ao salvar exercícios:", exerciseError);
    // Sem os exercícios o treino ficaria vazio no banco
    await supabase.from("workouts").delete().eq("id", created.id);
    return null;
  }

  return created.id;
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
