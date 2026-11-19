import { isBodyweight } from "@/data/exercises";
import { getMuscleInvolvement } from "@/utils/muscleWork";
import { WeekVolume, computeWeeklyVolume } from "@/utils/progressStats";
import { estimateOneRepMax } from "@/utils/strengthLevels";

// Progresso por treino e por músculo. Aquecimento fica fora de tudo aqui:
// a tendência mede só as séries de trabalho

export type StatSet = { weight: number; reps: number; isWarmup?: boolean };

export type StatSession = {
  id: string;
  startedAt: string;
  finishedAt: string;
  workoutId: string | null;
  workoutName: string;
  exercises: { name: string; muscleGroup: string; sets: StatSet[] }[];
};

export type Trend = "up" | "down" | "same" | "new";

export type ExerciseTrend = {
  name: string;
  latest: StatSet;
  previous: StatSet | null;
  trend: Trend;
};

const workingSets = (sets: StatSet[]) => sets.filter((set) => !set.isWarmup);

const setVolume = (sets: StatSet[]) =>
  sets.reduce((acc, set) => acc + set.weight * set.reps, 0);

const byDate = (a: StatSession, b: StatSession) =>
  new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime();

// Peso do corpo: mais reps, depois mais carga extra. Com carga: maior 1RM
// estimado (0 acima de 12 reps), depois carga, depois reps
const setScore = ({ weight, reps }: StatSet, bodyweight: boolean) =>
  bodyweight ?
    [reps, weight]
  : [estimateOneRepMax(weight, reps), weight, reps];

// > 0 quando a é melhor que b
export const compareSets = (a: StatSet, b: StatSet, bodyweight: boolean) => {
  const scoreA = setScore(a, bodyweight);
  const scoreB = setScore(b, bodyweight);
  for (let i = 0; i < scoreA.length; i++) {
    if (scoreA[i] !== scoreB[i]) return scoreA[i] - scoreB[i];
  }
  return 0;
};

export const bestSet = (sets: StatSet[], bodyweight: boolean) =>
  workingSets(sets).reduce<StatSet | null>(
    (best, set) =>
      !best || compareSets(set, best, bodyweight) > 0 ? set : best,
    null,
  );

const toTrend = (
  name: string,
  latest: StatSet,
  previous: StatSet | null,
): ExerciseTrend => {
  if (!previous) return { name, latest, previous, trend: "new" };
  const diff = compareSets(latest, previous, isBodyweight(name));
  return {
    name,
    latest,
    previous,
    trend:
      diff > 0 ? "up"
      : diff < 0 ? "down"
      : "same",
  };
};

export type WorkoutSessionStat = {
  id: string;
  startedAt: string;
  durationSeconds: number;
  volume: number;
};

export type WorkoutGroup = {
  key: string;
  name: string;
  // Do mais antigo ao mais novo
  sessions: WorkoutSessionStat[];
};

// Treino de origem; sem treino (avulso ou apagado) agrupa pelo nome
export const workoutKey = (session: StatSession) =>
  session.workoutId ?? `name:${session.workoutName}`;

// Sessões agrupadas pelo treino de origem. O nome mostrado é o da sessão mais recente, e os
// treinos feitos mais recentemente vêm primeiro
export const groupByWorkout = (sessions: StatSession[]): WorkoutGroup[] => {
  const groups = new Map<string, WorkoutGroup>();

  [...sessions].sort(byDate).forEach((session) => {
    const key = workoutKey(session);
    const group = groups.get(key) ?? { key, name: "", sessions: [] };
    group.name = session.workoutName;
    group.sessions.push({
      id: session.id,
      startedAt: session.startedAt,
      durationSeconds: Math.max(
        0,
        Math.floor(
          (new Date(session.finishedAt).getTime() -
            new Date(session.startedAt).getTime()) /
            1000,
        ),
      ),
      volume: session.exercises.reduce(
        (acc, exercise) => acc + setVolume(workingSets(exercise.sets)),
        0,
      ),
    });
    groups.set(key, group);
  });

  const lastTime = (group: WorkoutGroup) =>
    new Date(group.sessions[group.sessions.length - 1].startedAt).getTime();

  return [...groups.values()].sort((a, b) => lastTime(b) - lastTime(a));
};

// Melhor série de cada exercício da última sessão contra a sessão anterior
// do mesmo treino, na ordem em que foram feitos
export const compareLastTwoSessions = (
  sessions: StatSession[],
): ExerciseTrend[] => {
  const [latest, previous] = [...sessions].sort(byDate).reverse();
  if (!latest) return [];

  return latest.exercises.flatMap((exercise) => {
    const bodyweight = isBodyweight(exercise.name);
    const best = bestSet(exercise.sets, bodyweight);
    if (!best) return [];
    const before = previous?.exercises.find(
      (item) => item.name === exercise.name,
    );
    return [
      toTrend(
        exercise.name,
        best,
        before ? bestSet(before.sets, bodyweight) : null,
      ),
    ];
  });
};

// Crédito do músculo na sessão: o principal vale 1 e os secundários pelo peso
// do catálogo, igual a "Séries por músculo"
const muscleCredit = (session: StatSession, muscle: string) =>
  session.exercises.reduce(
    (acc, exercise) => {
      const share = getMuscleInvolvement(exercise.name, exercise.muscleGroup)[
        muscle
      ];
      if (!share) return acc;
      const sets = workingSets(exercise.sets);
      return {
        sets: acc.sets + sets.length * share,
        volume: acc.volume + setVolume(sets) * share,
      };
    },
    { sets: 0, volume: 0 },
  );

export type MuscleWeeks = { sets: WeekVolume[]; volume: WeekVolume[] };

// Séries e volume do músculo por semana; "workouts" conta as sessões que
// trabalharam o músculo
export const computeMuscleWeeks = (
  sessions: StatSession[],
  muscle: string,
  weeks: number,
  now = new Date(),
): MuscleWeeks => {
  const credited = sessions
    .map((session) => ({
      startedAt: session.startedAt,
      ...muscleCredit(session, muscle),
    }))
    .filter((item) => item.sets > 0);

  return {
    sets: computeWeeklyVolume(
      credited.map((item) => ({ startedAt: item.startedAt, volume: item.sets })),
      weeks,
      now,
    ),
    volume: computeWeeklyVolume(credited, weeks, now),
  };
};

const windowStart = (weeks: number, now: Date) =>
  computeWeeklyVolume([], weeks, now)[0].weekStart;

const inWindow = (sessions: StatSession[], weeks: number, now: Date) => {
  const start = windowStart(weeks, now);
  return sessions.filter(
    (session) => new Date(session.startedAt).getTime() >= start,
  );
};

// Músculos com ao menos 1 série efetiva na janela, os mais treinados primeiro
export const trainedMuscles = (
  sessions: StatSession[],
  weeks: number,
  now = new Date(),
) => {
  const totals = new Map<string, number>();
  inWindow(sessions, weeks, now).forEach((session) =>
    session.exercises.forEach((exercise) => {
      const sets = workingSets(exercise.sets).length;
      Object.entries(
        getMuscleInvolvement(exercise.name, exercise.muscleGroup),
      ).forEach(([muscle, share]) =>
        totals.set(muscle, (totals.get(muscle) ?? 0) + sets * share),
      );
    }),
  );

  return [...totals.entries()]
    .filter(([, sets]) => sets >= 1)
    .sort((a, b) => b[1] - a[1])
    .map(([muscle]) => muscle);
};

export type MuscleExerciseTrend = ExerciseTrend & { primary: boolean };

// Exercícios que pegaram o músculo na janela, com a melhor série da última
// vez contra a vez anterior (olhando o histórico todo). Os que têm o músculo
// como principal vêm primeiro, depois os feitos mais recentemente
export const computeMuscleExerciseTrends = (
  sessions: StatSession[],
  muscle: string,
  weeks: number,
  now = new Date(),
): MuscleExerciseTrend[] => {
  const recent = new Set(
    inWindow(sessions, weeks, now).flatMap((session) =>
      session.exercises
        .filter(
          (exercise) =>
            getMuscleInvolvement(exercise.name, exercise.muscleGroup)[muscle] &&
            workingSets(exercise.sets).length > 0,
        )
        .map((exercise) => exercise.name),
    ),
  );

  // Melhores séries por exercício, da mais nova para a mais antiga
  const history = new Map<
    string,
    { best: StatSet; primary: boolean; time: number }[]
  >();
  [...sessions]
    .sort(byDate)
    .reverse()
    .forEach((session) =>
      session.exercises.forEach((exercise) => {
        if (!recent.has(exercise.name)) return;
        const best = bestSet(exercise.sets, isBodyweight(exercise.name));
        if (!best) return;
        const list = history.get(exercise.name) ?? [];
        list.push({
          best,
          primary: exercise.muscleGroup === muscle,
          time: new Date(session.startedAt).getTime(),
        });
        history.set(exercise.name, list);
      }),
    );

  return [...history.entries()]
    .sort(
      ([, a], [, b]) =>
        Number(b[0].primary) - Number(a[0].primary) || b[0].time - a[0].time,
    )
    .map(([name, [latest, previous]]) => ({
      ...toTrend(name, latest.best, previous?.best ?? null),
      primary: latest.primary,
    }));
};
