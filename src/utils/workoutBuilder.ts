import { exerciseLabel, foldText, muscleLabel, tr } from "@/i18n";
import type { Equipment, ExerciseAdd } from "@/types/exerciseAdd";
import type { WorkoutExercise } from "@/types/workoutExercise";
import type { ExerciseSession } from "@/types/workoutSession";
import { createUuid } from "@/utils/uuid";

export type ExerciseFilters = {
  query: string;
  muscles: string[];
  equipment: Equipment[];
};

const matchesQuery = (exercise: ExerciseAdd, query: string) =>
  foldText(exercise.name).includes(query) ||
  foldText(exerciseLabel(exercise.name)).includes(query);

// Busca sem acento no nome em inglês e no rótulo do idioma atual. Cada filtro
// aceita "qualquer um dos escolhidos"; filtro vazio não restringe
export const filterExercises = (
  list: ExerciseAdd[],
  { query, muscles, equipment }: ExerciseFilters,
) => {
  const folded = foldText(query.trim());
  return list.filter(
    (exercise) =>
      (muscles.length === 0 || muscles.includes(exercise.muscleGroup)) &&
      (equipment.length === 0 || equipment.includes(exercise.equipment)) &&
      (folded === "" || matchesQuery(exercise, folded)),
  );
};

// Exercício com o mesmo nome (inglês ou traduzido), sem ligar para acentos
export const findByName = (list: ExerciseAdd[], name: string) => {
  const folded = foldText(name.trim());
  return list.find(
    (exercise) =>
      foldText(exercise.name) === folded ||
      foldText(exerciseLabel(exercise.name)) === folded,
  );
};

// Músculos principais dos exercícios, do que aparece mais ao que aparece menos
// (empate fica na ordem em que entraram)
export const primaryMuscles = (exercises: { muscleGroup: string }[]) => {
  const counts = new Map<string, number>();
  exercises.forEach(({ muscleGroup }) =>
    counts.set(muscleGroup, (counts.get(muscleGroup) ?? 0) + 1),
  );
  return [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!);
};

export const suggestWorkoutName = (exercises: { muscleGroup: string }[]) => {
  const { builder } = tr().workout;
  const labels = primaryMuscles(exercises).map(muscleLabel);
  if (labels.length === 0) return builder.defaultName;
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return builder.nameAnd(labels[0], labels[1]);
  return builder.nameMore(labels[0], labels[1]);
};

// Formato que a RPC save_workout_template espera; a ordem do array vira position
export const toTemplatePayload = (exercises: WorkoutExercise[]) =>
  exercises.map((exercise) => ({
    id: exercise.id,
    name: exercise.name,
    muscle_group: exercise.muscleGroup,
    target_sets: exercise.targetSets,
    target_reps: exercise.targetReps,
    target_weight: exercise.targetWeight ?? null,
    rest_seconds: exercise.restSeconds ?? null,
  }));

// Treino livre salvo como treino: os exercícios feitos, com as séries e reps
// do dia como meta. Sem carga: a sugestão vem do histórico
export const toTemplateExercises = (
  exercises: ExerciseSession[],
): WorkoutExercise[] => {
  const done = exercises.filter((exercise) => exercise.sets.length > 0);
  return (done.length > 0 ? done : exercises).map((exercise) => ({
    id: createUuid(),
    name: exercise.name,
    muscleGroup: exercise.muscleGroup,
    targetSets: exercise.sets.length || exercise.targetSets,
    targetReps: exercise.sets[0]?.reps ?? exercise.targetReps,
    restSeconds: exercise.restSeconds,
  }));
};
