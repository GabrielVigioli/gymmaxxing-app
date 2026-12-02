import { isBodyweight } from "@/data/exercises";
import { estimateOneRepMax } from "@/utils/strengthLevels";

type StagnationSession = {
  startedAt: string;
  exercises: { name: string; sets: { weight: number; reps: number }[] }[];
};

export type StalledExercise = { name: string; weeks: number };

const DAY_MS = 24 * 60 * 60 * 1000;
// Três semanas sem recorde, com pelo menos dois treinos depois dele, é estagnação;
// exercício que não aparece há duas semanas já saiu da rotina
const STALL_DAYS = 21;
const MIN_SESSIONS_AFTER = 2;
const ACTIVE_DAYS = 14;
const EPSILON = 0.01;

// ponytail: no peso do corpo vale só o máximo de reps (carga extra ignorada)
const scoreOf = (name: string, sets: { weight: number; reps: number }[]) =>
  Math.max(
    0,
    ...sets.map((set) =>
      isBodyweight(name) ? set.reps : estimateOneRepMax(set.weight, set.reps),
    ),
  );

// Exercícios parados: melhor marca (1RM estimado) há 3 semanas ou mais,
// do mais parado ao menos parado
export const stalledExercises = (
  sessions: StagnationSession[],
  now = Date.now(),
  limit = 3,
): StalledExercise[] => {
  const byExercise = new Map<string, { at: number; score: number }[]>();
  sessions.forEach((session) =>
    session.exercises.forEach((exercise) => {
      const score = scoreOf(exercise.name, exercise.sets);
      if (score <= 0) return;
      const list = byExercise.get(exercise.name) ?? [];
      list.push({ at: new Date(session.startedAt).getTime(), score });
      byExercise.set(exercise.name, list);
    }),
  );

  const stalled: (StalledExercise & { days: number })[] = [];
  byExercise.forEach((list, name) => {
    list.sort((a, b) => a.at - b.at);
    if (now - list[list.length - 1].at > ACTIVE_DAYS * DAY_MS) return;
    const best = Math.max(...list.map((item) => item.score));
    const bestIndex = list.findIndex((item) => item.score >= best - EPSILON);
    const days = (now - list[bestIndex].at) / DAY_MS;
    if (days < STALL_DAYS || list.length - 1 - bestIndex < MIN_SESSIONS_AFTER)
      return;
    stalled.push({ name, weeks: Math.floor(days / 7), days });
  });

  return stalled
    .sort((a, b) => b.days - a.days)
    .slice(0, limit)
    .map(({ name, weeks }) => ({ name, weeks }));
};
