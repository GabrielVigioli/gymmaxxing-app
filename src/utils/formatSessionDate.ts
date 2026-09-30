import { tr } from "@/i18n";

export const formatSessionDate = (iso: string) => {
  const { dates } = tr();
  const date = new Date(iso);
  const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return dates.today(time);
  if (date.toDateString() === yesterday.toDateString()) {
    return dates.yesterday(time);
  }

  return dates.dayMonth(
    dates.weekdaysShort[date.getDay()],
    date.getDate(),
    dates.monthsShort[date.getMonth()],
  );
};
