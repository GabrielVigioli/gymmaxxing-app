import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import { tr } from "@/i18n";
import { ExerciseSets, getMuscleInvolvement } from "@/utils/muscleWork";

export type SessionMuscleWork = {
  startedAt: string;
  muscleGroup: string;
  sets: number;
};

const HOUR_MS = 60 * 60 * 1000;
const REFERENCE_SETS = 8;
// Séries num mesmo treino que deixam o músculo totalmente cansado logo depois;
// menos que isso cansa proporcionalmente (1 série indireta de abs quase não pesa)
const FULL_FATIGUE_SETS = 6;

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

    const volumeFactor = Math.min(1.5, Math.max(0.5, sets / REFERENCE_SETS));
    const hoursNeeded = getBaseRecoveryHours(muscleGroup) * volumeFactor;
    const hoursSince = (now - new Date(startedAt).getTime()) / HOUR_MS;
    const initialFatigue = Math.min(1, sets / FULL_FATIGUE_SETS);
    const remaining =
      initialFatigue * Math.min(1, Math.max(0, (hoursNeeded - hoursSince) / hoursNeeded));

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
  const { recovery } = tr().stats;
  if (percent >= 100) return recovery.ready;
  if (percent >= 70) return recovery.almostReady;
  if (percent >= 40) return recovery.recovering;
  return recovery.fatigued;
};

const DAY_MS = 24 * HOUR_MS;
// Nenhum músculo leva mais que isso para recuperar, então basta olhar 7 dias
export const RECOVERY_LOOKBACK_DAYS = 7;

// Transforma treinos recentes em trabalho por músculo, incluindo os
// secundários na proporção do quanto trabalham
export const recentMuscleWork = (
  sessions: { startedAt: string; exercises: ExerciseSets[] }[],
  now = Date.now(),
): SessionMuscleWork[] =>
  sessions
    .filter(
      (session) =>
        new Date(session.startedAt).getTime() >=
        now - RECOVERY_LOOKBACK_DAYS * DAY_MS,
    )
    .flatMap((session) =>
      session.exercises.flatMap((exercise) =>
        Object.entries(
          getMuscleInvolvement(exercise.name, exercise.muscleGroup),
        ).map(([muscleGroup, weight]) => ({
          startedAt: session.startedAt,
          muscleGroup,
          sets: exercise.sets * weight,
        })),
      ),
    );

// Quanto os músculos do treino estão recuperados (0 a 100), pesando cada
// músculo pelas séries planejadas e pelo quanto ele trabalha
export const workoutReadiness = (
  exercises: { name: string; muscleGroup: string; targetSets: number }[],
  recovery: Record<string, number>,
) => {
  let total = 0;
  let weightSum = 0;

  exercises.forEach((exercise) => {
    Object.entries(
      getMuscleInvolvement(exercise.name, exercise.muscleGroup),
    ).forEach(([group, weight]) => {
      const share = weight * exercise.targetSets;
      total += (recovery[group] ?? 100) * share;
      weightSum += share;
    });
  });

  return weightSum > 0 ? Math.round(total / weightSum) : 100;
};
