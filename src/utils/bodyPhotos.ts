// Caminho no bucket progress-photos: a primeira pasta precisa ser o id do
// usuário, porque as políticas do Storage só liberam a pasta do dono
export const photoPath = (userId: string, photoId: string) =>
  `${userId}/${photoId}.jpg`;

// Dias inteiros entre duas datas AAAA-MM-DD, sem sinal. Em UTC para o horário
// de verão não tirar ou somar uma hora
export const daysBetween = (a: string, b: string) => {
  const toUtc = (date: string) => {
    const [y, m, d] = date.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round(Math.abs(toUtc(a) - toUtc(b)) / 86_400_000);
};

export type MonthGroup<T> = { year: number; month: number; items: T[] }; // month 0-11

// Agrupa por mês, do mais novo ao mais antigo (dentro do mês também)
export function groupByMonth<T extends { date: string }>(
  items: T[],
): MonthGroup<T>[] {
  const sorted = [...items].sort((x, y) => y.date.localeCompare(x.date));
  const groups: MonthGroup<T>[] = [];
  for (const item of sorted) {
    const [year, month] = item.date.split("-").map(Number);
    const last = groups[groups.length - 1];
    if (last && last.year === year && last.month === month - 1) {
      last.items.push(item);
    } else {
      groups.push({ year, month: month - 1, items: [item] });
    }
  }
  return groups;
}

// Data da foto pelo EXIF ("2026:11:18 09:30:00" → "2026-11-18"), ou null se
// não houver ou for inválida
export function exifDate(exif: Record<string, unknown> | null | undefined) {
  const raw = exif?.DateTimeOriginal ?? exif?.DateTime;
  if (typeof raw !== "string") return null;
  const match = /^(\d{4})[:-](\d{2})[:-](\d{2})/.exec(raw);
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  if (date.getMonth() !== Number(m) - 1 || date.getDate() !== Number(d)) {
    return null;
  }
  return `${y}-${m}-${d}`;
}
