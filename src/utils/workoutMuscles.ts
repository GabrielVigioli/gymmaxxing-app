import { exercises as catalog } from "@/data/exercises";
import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import { ExerciseAdd } from "@/types/exerciseAdd";

// Secundário só entra no rótulo do treino a partir deste peso
const MIN_WEIGHT = 0.5;

const catalogByName = new Map(
  catalog.map((exercise) => [exercise.name.toLowerCase(), exercise]),
);

const order = (muscle: string) => {
  const index = MUSCLE_GROUPS.indexOf(muscle as never);
  return index === -1 ? MUSCLE_GROUPS.length : index;
};

// Músculos do treino a partir dos exercícios: o principal sempre conta, os
// secundários só com peso >= 0.5. Ordenado pelo peso total (maior primeiro).
export const deriveMuscleGroups = (
  exercises: { name: string; muscleGroup: string }[],
  fallback: string[],
): string[] => {
  if (exercises.length === 0) return fallback;

  const totals = new Map<string, number>();
  const add = (muscle: string, weight: number) =>
    totals.set(muscle, (totals.get(muscle) ?? 0) + weight);

  exercises.forEach(({ name, muscleGroup }) => {
    add(muscleGroup, 1);
    Object.entries(catalogByName.get(name.toLowerCase())?.secondary ?? {})
      .filter(([, weight]) => weight >= MIN_WEIGHT)
      .forEach(([muscle, weight]) => add(muscle, weight));
  });

  return [...totals.keys()].sort(
    (a, b) => totals.get(b)! - totals.get(a)! || order(a) - order(b),
  );
};

// Exercícios do catálogo que trabalham o músculo como secundário relevante
export const exercisesAlsoWorking = (muscle: string): ExerciseAdd[] => {
  const weight = (exercise: ExerciseAdd) =>
    (exercise.secondary as Record<string, number> | undefined)?.[muscle] ?? 0;

  return catalog
    .filter(
      (exercise) =>
        exercise.muscleGroup !== muscle && weight(exercise) >= MIN_WEIGHT,
    )
    .sort((a, b) => weight(b) - weight(a));
};
