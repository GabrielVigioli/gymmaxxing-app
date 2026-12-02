import { exercises as catalogExercises } from "@/data/exercises";
import { fetchCustomExercises } from "@/lib/customExercises";
import { saveWorkoutTemplate } from "@/lib/saveWorkoutTemplate";
import { PlanDay, RoutineTweak } from "@/lib/aiReview";
import { supabase } from "@/lib/supabase";
import { foldText } from "@/i18n";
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

// Aplica um ajuste do coach numa rotina existente, achando treino e exercício
// pelo nome (sem maiúsculas nem acentos). false = não achou ou falhou
export async function applyRoutineTweak(tweak: RoutineTweak): Promise<boolean> {
  const { data: workouts, error } = await supabase
    .from("workouts")
    .select("id, name, muscle_groups, workout_exercises(id, name)");
  if (error || !workouts) return false;

  const same = (a: string | null, b: string) =>
    foldText(a ?? "") === foldText(b);
  const workout = workouts.find((item) => same(item.name, tweak.workout));
  const exercise = workout?.workout_exercises.find((item) =>
    same(item.name, tweak.exercise),
  );
  if (!workout || !exercise) return false;

  if (tweak.change === "swap") {
    const known = [...catalogExercises, ...(await fetchCustomExercises())];
    const match = findByName(known, tweak.newExercise);
    if (!match) return false;
    const { error: swapError } = await supabase
      .from("workout_exercises")
      .update({ name: match.name, muscle_group: match.muscleGroup })
      .eq("id", exercise.id);
    if (swapError) return false;
    // Músculo novo entra na lista do treino (cartão e prontidão da Home)
    if (!workout.muscle_groups.includes(match.muscleGroup)) {
      await supabase
        .from("workouts")
        .update({
          muscle_groups: [...workout.muscle_groups, match.muscleGroup],
        })
        .eq("id", workout.id);
    }
    return true;
  }

  const patch =
    tweak.change === "sets" ? { target_sets: tweak.sets }
    : tweak.change === "reps" ? { target_reps: tweak.reps }
    : { target_weight: tweak.loadKg };
  const { error: updateError } = await supabase
    .from("workout_exercises")
    .update(patch)
    .eq("id", exercise.id);
  return !updateError;
}
