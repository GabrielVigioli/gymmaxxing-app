import { tr } from "@/i18n";
import { Week } from "@/types/week";

type SessionForStats = {
  startedAt: string;
  volume: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export const getWeekStart = (date: Date) => {
  const start = new Date(date);
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  start.setHours(0, 0, 0, 0);
  return start;
};

export const computeWeekStats = (
  sessions: SessionForStats[],
  now = new Date(),
): Week => {
  const thisWeekStart = getWeekStart(now).getTime();

  const thisWeek = sessions.filter(
    (session) => new Date(session.startedAt).getTime() >= thisWeekStart,
  );

  const trainedWeeks = new Set(
    sessions.map((session) =>
      getWeekStart(new Date(session.startedAt)).getTime(),
    ),
  );

  let streak = 0;
  let week = thisWeekStart;

  if (!trainedWeeks.has(week)) {
    week -= 7 * DAY_MS;
  }

  while (trainedWeeks.has(week)) {
    streak += 1;
    week = getWeekStart(new Date(week - DAY_MS)).getTime();
  }

  return {
    workoutsThisWeek: thisWeek.length,
    totalVolume: Math.round(
      thisWeek.reduce((acc, session) => acc + session.volume, 0),
    ),
    streak,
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
