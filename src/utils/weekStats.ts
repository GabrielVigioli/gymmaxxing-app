import { tr } from "@/i18n";
import { Week } from "@/types/week";
import { computeStreak, getWeekStart } from "@/utils/streak";

type SessionForStats = {
  startedAt: string;
  volume: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export { getWeekStart };

// goal = treinos por semana (0 = sem meta), usado na sequência
export const computeWeekStats = (
  sessions: SessionForStats[],
  goal = 0,
  now = new Date(),
): Week => {
  const thisWeekStart = getWeekStart(now).getTime();

  const thisWeek = sessions.filter(
    (session) => new Date(session.startedAt).getTime() >= thisWeekStart,
  );
  const streak = computeStreak(
    sessions.map((session) => session.startedAt),
    goal,
    now,
  );

  return {
    workoutsThisWeek: thisWeek.length,
    totalVolume: Math.round(
      thisWeek.reduce((acc, session) => acc + session.volume, 0),
    ),
    streak: streak.current,
    bestStreak: streak.best,
  };
};

export const formatDaysAgo = (iso: string, now = new Date()) => {
  const days = Math.floor(
    (getDayStart(now) - getDayStart(new Date(iso))) / DAY_MS,
  );

  const { dates } = tr();
  if (days <= 0) return dates.doneToday;
  if (days === 1) return dates.doneYesterday;
  return dates.doneDaysAgo(days);
};

const getDayStart = (date: Date) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  return start.getTime();
};
