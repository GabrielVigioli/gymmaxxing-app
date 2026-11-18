import { tr } from "@/i18n";
import { computeWeekStats, formatDaysAgo } from "@/utils/weekStats";

// Quarta-feira, 15/10/2025 ao meio-dia (hora local); semana começa em 13/10
const now = new Date(2025, 9, 15, 12);
const at = (date: number, hour = 18) => new Date(2025, 9, date, hour).toISOString();

describe("computeWeekStats", () => {
  test("sem treinos: tudo zero", () => {
    expect(computeWeekStats([], 3, now)).toEqual({
      workoutsThisWeek: 0,
      totalVolume: 0,
      streak: 0,
      bestStreak: 0,
    });
  });

  test("conta só a semana atual, a partir de segunda 0h", () => {
    const stats = computeWeekStats(
      [
        { startedAt: at(13, 0), volume: 1000.4 },
        { startedAt: at(14), volume: 500.3 },
        { startedAt: at(12, 23), volume: 9999 }, // domingo anterior
      ],
      0,
      now,
    );
    expect(stats.workoutsThisWeek).toBe(2);
    expect(stats.totalVolume).toBe(1501);
  });

  test("sequência usa a meta semanal", () => {
    const sessions = [at(13), at(6), at(7)].map((startedAt) => ({ startedAt, volume: 0 }));
    expect(computeWeekStats(sessions, 2, now)).toMatchObject({ streak: 1, bestStreak: 1 });
    expect(computeWeekStats(sessions, 0, now)).toMatchObject({ streak: 2, bestStreak: 2 });
  });
});

describe("formatDaysAgo", () => {
  const dates = () => tr().dates;

  test("hoje, inclusive data no futuro", () => {
    expect(formatDaysAgo(at(15, 1), now)).toBe(dates().doneToday);
    expect(formatDaysAgo(at(16), now)).toBe(dates().doneToday);
  });

  test("ontem conta pelo dia do calendário, não por 24 h", () => {
    expect(formatDaysAgo(at(14, 23), now)).toBe(dates().doneYesterday);
    expect(formatDaysAgo(at(14, 0), now)).toBe(dates().doneYesterday);
  });

  test("vários dias atrás", () => {
    expect(formatDaysAgo(at(10), now)).toBe(dates().doneDaysAgo(5));
  });
});
