import { estimateOneRepMax } from "@/utils/strengthLevels";

type SetRow = { weight: number; reps: number };

export type RecordKind = "weight" | "oneRepMax" | "volume";

export type ExerciseBests = Record<RecordKind, number>;

export type BeatenRecord = {
  kind: RecordKind;
  previous: number;
  current: number;
};

export const RECORD_LABELS: Record<RecordKind, string> = {
  weight: "Heaviest",
  oneRepMax: "Est. 1RM",
  volume: "Volume",
};

// Diferenças menores que isso são arredondamento, não recorde
const EPSILON = 0.01;

export const emptyBests: ExerciseBests = { weight: 0, oneRepMax: 0, volume: 0 };

const setOneRepMax = (set: SetRow) => estimateOneRepMax(set.weight, set.reps);

// Melhores marcas de um exercício em um treino
export const bestsOf = (sets: SetRow[]): ExerciseBests => ({
  weight: Math.max(0, ...sets.map((set) => set.weight)),
  oneRepMax: Math.max(0, ...sets.map(setOneRepMax)),
  volume: sets.reduce((acc, set) => acc + set.weight * set.reps, 0),
});

export const mergeBests = (
  a: ExerciseBests,
  b: ExerciseBests,
): ExerciseBests => ({
  weight: Math.max(a.weight, b.weight),
  oneRepMax: Math.max(a.oneRepMax, b.oneRepMax),
  volume: Math.max(a.volume, b.volume),
});

const beats = (current: number, previous: number) =>
  current > 0 && current > previous + EPSILON;

// Recordes batidos pelo exercício no treino. Sem histórico não há recorde:
// a primeira vez é a base a ser batida
export const beatenRecords = (
  sets: SetRow[],
  previous: ExerciseBests | undefined,
): BeatenRecord[] => {
  if (!previous || sets.length === 0) return [];

  const current = bestsOf(sets);
  return (Object.keys(RECORD_LABELS) as RecordKind[])
    .filter((kind) => beats(current[kind], previous[kind]))
    .map((kind) => ({ kind, previous: previous[kind], current: current[kind] }));
};

// Índices das séries que bateram carga ou 1RM estimado na hora em que foram
// feitas, contando as séries anteriores do mesmo treino
export const recordSetIndexes = (
  sets: SetRow[],
  previous: ExerciseBests | undefined,
): Set<number> => {
  const indexes = new Set<number>();
  if (!previous) return indexes;

  let best = previous;
  sets.forEach((set, index) => {
    if (
      beats(set.weight, best.weight) ||
      beats(setOneRepMax(set), best.oneRepMax)
    ) {
      indexes.add(index);
    }
    best = mergeBests(best, bestsOf([set]));
  });

  return indexes;
};

type SessionRow = {
  id: string;
  startedAt: string;
  exercises: { name: string; sets: SetRow[] }[];
};

// Quantos recordes cada treino bateu, olhando só os treinos anteriores a ele
export const countRecordsBySession = (
  sessions: SessionRow[],
): Record<string, number> => {
  const bestByName = new Map<string, ExerciseBests>();
  const counts: Record<string, number> = {};

  [...sessions]
    .sort(
      (a, b) =>
        new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
    )
    .forEach((session) => {
      counts[session.id] = 0;

      session.exercises.forEach(({ name, sets }) => {
        if (sets.length === 0) return;

        const previous = bestByName.get(name);
        counts[session.id] += beatenRecords(sets, previous).length;
        bestByName.set(
          name,
          previous ? mergeBests(previous, bestsOf(sets)) : bestsOf(sets),
        );
      });
    });

  return counts;
};
