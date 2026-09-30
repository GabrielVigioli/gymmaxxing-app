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

export type RecordMark = { value: number; sessionId: string; date: string };

export type ExerciseRecords = {
  name: string;
  marks: Partial<Record<RecordKind, RecordMark>>;
  // Data do recorde mais recente, para ordenar a lista
  lastRecordAt: string;
};

export type RecordEvent = BeatenRecord & {
  name: string;
  sessionId: string;
  date: string;
};

// Recordes atuais de cada exercício e a linha do tempo dos recordes batidos,
// do mais recente ao mais antigo
export const buildRecordBoard = (
  sessions: SessionRow[],
): { exercises: ExerciseRecords[]; events: RecordEvent[] } => {
  const byName = new Map<string, ExerciseRecords>();
  const bestByName = new Map<string, ExerciseBests>();
  const events: RecordEvent[] = [];

  [...sessions]
    .sort(
      (a, b) =>
        new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
    )
    .forEach((session) => {
      session.exercises.forEach(({ name, sets }) => {
        if (sets.length === 0) return;

        const previous = bestByName.get(name);
        const current = bestsOf(sets);
        const entry = byName.get(name) ?? {
          name,
          marks: {},
          lastRecordAt: session.startedAt,
        };

        (Object.keys(RECORD_LABELS) as RecordKind[]).forEach((kind) => {
          const mark = entry.marks[kind];
          if (current[kind] > 0 && (!mark || beats(current[kind], mark.value))) {
            entry.marks[kind] = {
              value: current[kind],
              sessionId: session.id,
              date: session.startedAt,
            };
          }
        });

        const beaten = beatenRecords(sets, previous);
        if (beaten.length > 0) entry.lastRecordAt = session.startedAt;
        beaten.forEach((record) =>
          events.push({
            ...record,
            name,
            sessionId: session.id,
            date: session.startedAt,
          }),
        );

        byName.set(name, entry);
        bestByName.set(name, previous ? mergeBests(previous, current) : current);
      });
    });

  return {
    exercises: [...byName.values()].sort(
      (a, b) =>
        new Date(b.lastRecordAt).getTime() - new Date(a.lastRecordAt).getTime(),
    ),
    events: events.reverse(),
  };
};
