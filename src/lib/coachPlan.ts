import { exercises as catalogExercises } from "@/data/exercises";
import { fetchCustomExercises } from "@/lib/customExercises";
import { saveWorkoutTemplate } from "@/lib/saveWorkoutTemplate";
import { PlanDay } from "@/lib/aiReview";
import { ExerciseAdd } from "@/types/exerciseAdd";
import { WorkoutExercise } from "@/types/workoutExercise";
import { createUuid } from "@/utils/uuid";
import { findByName } from "@/utils/workoutBuilder";

// Nome do plano casa com o catálogo sem olhar maiúsculas nem acentos; sem
// par, mantém o nome e o músculo que o plano trouxe
export function planDayToExercises(
  day: PlanDay,
  known: ExerciseAdd[],
  newId: () => string = createUuid,
): WorkoutExercise[] {
  return day.exercises.map((exercise) => {
    const match = findByName(known, exercise.name);
    return {
      id: newId(),
      name: match?.name ?? exercise.name,
      muscleGroup: match?.muscleGroup ?? exercise.muscleGroup,
      targetSets: exercise.sets,
      targetReps: exercise.reps,
      targetWeight: exercise.loadKg > 0 ? exercise.loadKg : undefined,
    };
  });
}

// Cria um treino por dia do plano. Devolve quantos foram salvos
export async function createRoutinesFromPlan(days: PlanDay[]): Promise<number> {
  const known = [...catalogExercises, ...(await fetchCustomExercises())];
  let created = 0;
  for (const day of days) {
    const exercises = planDayToExercises(day, known);
    if (exercises.length === 0) continue;
    if (await saveWorkoutTemplate(null, day.name, exercises)) created += 1;
  }
  return created;
}
