import { exercises } from "@/data/exercises";
import { ExerciseAdd } from "@/types/exerciseAdd";

export const HEAVY_REST_SECONDS = 180;
export const COMPOUND_REST_SECONDS = 120;
export const ISOLATION_REST_SECONDS = 75;
// Exercício fora do catálogo (nome antigo ou personalizado)
export const UNKNOWN_REST_SECONDS = 90;

export const MIN_REST_SECONDS = 30;
export const MAX_REST_SECONDS = 300;
export const REST_STEP_SECONDS = 15;

// Levantamentos pesados com barra: precisam de mais tempo entre séries
const heavyLifts = new Set([
  "Barbell Squat",
  "Front Squat",
  "Deadlift",
  "Sumo Deadlift",
  "Trap Bar Deadlift",
  "Rack Pull",
  "Romanian Deadlift",
  "Bench Press",
  "Incline Bench Press",
  "Overhead Press",
  "Push Press",
  "Barbell Row",
  "Pendlay Row",
]);

// Onde a regra geral erraria o tipo
const compoundOverrides = new Set([
  "Hip Thrust",
  "Hip Thrust Machine",
  "Smith Machine Hip Thrust",
  "Glute-Ham Raise",
]);
const isolationOverrides = new Set([
  "Face Pull",
  "Reverse Fly",
  "Reverse Pec Deck",
  "Cable Y-Raise",
  "Upright Row",
  "Copenhagen Plank",
]);

const catalogByName = new Map(
  exercises.map((exercise) => [exercise.name.toLowerCase(), exercise]),
);

// Composto = trabalha bastante outro músculo além do principal
// (antebraço não conta: toda rosca pega antebraço)
const isCompound = (exercise: ExerciseAdd) =>
  Object.entries(exercise.secondary ?? {}).some(
    ([group, weight]) => group !== "Forearms" && (weight ?? 0) >= 0.5,
  );

export const getDefaultRestSeconds = (name: string) => {
  const exercise = catalogByName.get(name.toLowerCase());
  if (!exercise) return UNKNOWN_REST_SECONDS;
  if (heavyLifts.has(exercise.name)) return HEAVY_REST_SECONDS;
  if (compoundOverrides.has(exercise.name)) return COMPOUND_REST_SECONDS;
  if (isolationOverrides.has(exercise.name)) return ISOLATION_REST_SECONDS;
  return isCompound(exercise) ? COMPOUND_REST_SECONDS : ISOLATION_REST_SECONDS;
};

export const getRestSeconds = (exercise: {
  name: string;
  restSeconds?: number;
}) => exercise.restSeconds ?? getDefaultRestSeconds(exercise.name);

export const formatRest = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
};
