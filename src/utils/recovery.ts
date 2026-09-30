import { MUSCLE_GROUPS } from "@/data/muscleGroups";

export type SessionMuscleWork = {
  startedAt: string;
  muscleGroup: string;
  sets: number;
};

const HOUR_MS = 60 * 60 * 1000;
const REFERENCE_SETS = 8;
// Um pouco de trabalho indireto não deve deixar o músculo um dia inteiro cansado
const MIN_VOLUME_FACTOR = 0.25;

const largeMuscles = [
  "Chest",
  "Lats",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Back",
  "Legs",
];

const getBaseRecoveryHours = (muscleGroup: string) =>
  largeMuscles.includes(muscleGroup) ? 72 : 48;

// sets pode ser fracionado: músculos secundários contam pelo peso deles
export const computeRecovery = (
  work: SessionMuscleWork[],
  now = Date.now(),
): Record<string, number> => {
  const fatigue: Record<string, number> = {};

  // Soma o mesmo músculo dentro do mesmo treino antes de calcular o cansaço
  const setsBySession = new Map<string, SessionMuscleWork>();
  work.forEach((item) => {
    const key = `${item.startedAt}|${item.muscleGroup}`;
    const current = setsBySession.get(key);
    setsBySession.set(key, {
      ...item,
      sets: (current?.sets ?? 0) + item.sets,
    });
  });

  setsBySession.forEach(({ startedAt, muscleGroup, sets }) => {
    if (sets <= 0) return;

    const volumeFactor = Math.min(
      1.5,
      Math.max(MIN_VOLUME_FACTOR, sets / REFERENCE_SETS),
    );
    const hoursNeeded = getBaseRecoveryHours(muscleGroup) * volumeFactor;
    const hoursSince = (now - new Date(startedAt).getTime()) / HOUR_MS;
    const remaining = Math.max(0, (hoursNeeded - hoursSince) / hoursNeeded);

    fatigue[muscleGroup] = Math.max(fatigue[muscleGroup] ?? 0, remaining);
  });

  return Object.fromEntries(
    MUSCLE_GROUPS.map((group) => [
      group,
      Math.round((1 - (fatigue[group] ?? 0)) * 100),
    ]),
  );
};

export const getRecoveryLabel = (percent: number) => {
  if (percent >= 100) return "Ready";
  if (percent >= 70) return "Almost ready";
  if (percent >= 40) return "Recovering";
  return "Fatigued";
};
