import { estimateOneRepMax } from "@/utils/strengthLevels";
import { getWeekStart } from "@/utils/weekStats";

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
