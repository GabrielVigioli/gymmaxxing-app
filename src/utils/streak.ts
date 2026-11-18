// Sequência de semanas. Sem imports, para rodar no app e no teste
// (src/utils/streak.test.ts)

const DAY_MS = 24 * 60 * 60 * 1000;

// Semana de segunda a domingo, no fuso do aparelho
export const getWeekStart = (date: Date) => {
  const start = new Date(date);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  start.setHours(0, 0, 0, 0);
  return start;
};

// Recalcula pelo início da semana anterior (horário de verão muda o tamanho do dia)
const previousWeek = (weekStart: number) =>
  getWeekStart(new Date(weekStart - DAY_MS)).getTime();

export type Streak = { current: number; best: number };

// Semanas seguidas com treinos >= meta (sem meta, basta 1 treino). A semana atual
// entra quando já bateu a meta; enquanto não acaba, não quebra a sequência.
// A meta atual vale para as semanas passadas também
export function computeStreak(
  startedAts: string[],
  goal: number,
  now = new Date(),
): Streak {
  const needed = Math.max(1, goal);
  const counts = new Map<number, number>();
  for (const iso of startedAts) {
    const week = getWeekStart(new Date(iso)).getTime();
    counts.set(week, (counts.get(week) ?? 0) + 1);
  }
  const met = (week: number) => (counts.get(week) ?? 0) >= needed;

  const thisWeek = getWeekStart(now).getTime();
  let current = 0;
  let week = met(thisWeek) ? thisWeek : previousWeek(thisWeek);
  while (met(week)) {
    current += 1;
    week = previousWeek(week);
  }

  let best = current;
  let run = 0;
  let last: number | null = null;
  for (const metWeek of [...counts.keys()].filter(met).sort((a, b) => a - b)) {
    run = last !== null && previousWeek(metWeek) === last ? run + 1 : 1;
    best = Math.max(best, run);
    last = metWeek;
  }

  return { current, best };
}
