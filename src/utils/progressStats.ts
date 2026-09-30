import { estimateOneRepMax } from "@/utils/strengthLevels";
import { getWeekStart } from "@/utils/weekStats";
import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import { ExerciseSets, effectiveSets, sumMuscleSets } from "@/utils/muscleWork";

const DAY_MS = 24 * 60 * 60 * 1000;

type SetRow = { weight: number; reps: number };

type SessionRow = {
  id: string;
  startedAt: string;
  exercises: { name: string; sets: SetRow[] }[];
};

export type ExercisePoint = {
  sessionId: string;
  date: string;
  heaviest: number;
  volume: number;
  // 0 quando nenhuma série teve 12 reps ou menos (a estimativa não vale)
  oneRepMax: number;
};

export type ExerciseSeries = {
  name: string;
  points: ExercisePoint[];
};

// Uma série por exercício, do treino mais antigo ao mais novo, com os mais
// treinados primeiro (e os feitos mais recentemente desempatando)
export const buildExerciseSeries = (
  sessions: SessionRow[],
): ExerciseSeries[] => {
  const byName = new Map<string, ExercisePoint[]>();

  [...sessions]
    .sort(
      (a, b) =>
        new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
    )
    .forEach((session) => {
      session.exercises.forEach(({ name, sets }) => {
        if (sets.length === 0) return;

        const points = byName.get(name) ?? [];
        points.push({
          sessionId: session.id,
          date: session.startedAt,
          heaviest: Math.max(...sets.map((set) => set.weight)),
          volume: sets.reduce((acc, set) => acc + set.weight * set.reps, 0),
          oneRepMax: Math.max(
            ...sets.map((set) => estimateOneRepMax(set.weight, set.reps)),
          ),
        });
        byName.set(name, points);
      });
    });

  const lastTime = (points: ExercisePoint[]) =>
    new Date(points[points.length - 1].date).getTime();

  return [...byName.entries()]
    .map(([name, points]) => ({ name, points }))
    .sort(
      (a, b) =>
        b.points.length - a.points.length ||
        lastTime(b.points) - lastTime(a.points),
    );
};

export type WeekVolume = {
  weekStart: number;
  volume: number;
  workouts: number;
};

// Volume por semana (segunda a domingo), da mais antiga até a atual
export const computeWeeklyVolume = (
  sessions: { startedAt: string; volume: number }[],
  weeks: number,
  now = new Date(),
): WeekVolume[] => {
  const starts: number[] = [getWeekStart(now).getTime()];
  while (starts.length < weeks) {
    // Volta um dia e acha a segunda-feira, assim o horário de verão não atrapalha
    starts.unshift(getWeekStart(new Date(starts[0] - DAY_MS)).getTime());
  }

  const byWeek = new Map(
    starts.map((weekStart) => [
      weekStart,
      { weekStart, volume: 0, workouts: 0 },
    ]),
  );

  sessions.forEach((session) => {
    const week = byWeek.get(
      getWeekStart(new Date(session.startedAt)).getTime(),
    );
    if (!week) return;
    week.volume += session.volume;
    week.workouts += 1;
  });

  return starts.map((weekStart) => byWeek.get(weekStart)!);
};

// Tira as semanas vazias antes do primeiro treino registrado, para o gráfico
// começar na primeira semana de verdade (sempre sobra ao menos a atual)
export const trimLeadingEmptyWeeks = (weeks: WeekVolume[]) => {
  const first = weeks.findIndex((week) => week.workouts > 0);
  return first === -1 ? weeks.slice(-1) : weeks.slice(first);
};

// Variação em %, ou null quando não há base para comparar
export const percentChange = (current: number, previous: number) =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

// Referência comum para hipertrofia: 10 a 20 séries por músculo por semana
export const WEEKLY_SETS_TARGET = { min: 10, max: 20 };
const RELEVANT_WEEKS = 4;

export type MuscleWeek = {
  group: string;
  thisWeek: number;
  lastWeek: number;
};

// Séries efetivas por músculo (diretas + indiretas pelo peso) nesta semana e
// na passada, só para músculos treinados nas últimas 4 semanas
export const computeWeeklyMuscleSets = (
  sessions: { startedAt: string; exercises: ExerciseSets[] }[],
  now = new Date(),
): MuscleWeek[] => {
  const thisWeekStart = getWeekStart(now).getTime();
  const lastWeekStart = getWeekStart(
    new Date(thisWeekStart - DAY_MS),
  ).getTime();
  let windowStart = thisWeekStart;
  for (let i = 1; i < RELEVANT_WEEKS; i++) {
    windowStart = getWeekStart(new Date(windowStart - DAY_MS)).getTime();
  }

  const setsBetween = (from: number, to: number) =>
    sumMuscleSets(
      sessions
        .filter((session) => {
          const time = new Date(session.startedAt).getTime();
          return time >= from && time < to;
        })
        .flatMap((session) => session.exercises),
    );

  const end = Number.POSITIVE_INFINITY;
  const thisWeek = setsBetween(thisWeekStart, end);
  const lastWeek = setsBetween(lastWeekStart, thisWeekStart);
  const recent = setsBetween(windowStart, end);

  return MUSCLE_GROUPS.filter(
    (group) => recent[group] && effectiveSets(recent[group]) >= 1,
  ).map((group) => ({
    group,
    thisWeek: thisWeek[group] ? effectiveSets(thisWeek[group]) : 0,
    lastWeek: lastWeek[group] ? effectiveSets(lastWeek[group]) : 0,
  }));
};
