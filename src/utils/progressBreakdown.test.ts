import {
  StatSession,
  bestSet,
  compareLastTwoSessions,
  computeMuscleExerciseTrends,
  computeMuscleWeeks,
  groupByWorkout,
  trainedMuscles,
} from "@/utils/progressBreakdown";

// Quarta-feira, 15/10/2025 ao meio-dia (hora local); semana começa em 13/10
const now = new Date(2025, 9, 15, 12);
const day = (date: number, month = 9, hour = 18) =>
  new Date(2025, month, date, hour).toISOString();
const set = (weight: number, reps: number) => ({ weight, reps });
const warmup = (weight: number, reps: number) => ({ weight, reps, isWarmup: true });

let nextId = 0;
const session = (
  startedAt: string,
  exercises: StatSession["exercises"],
  extra: Partial<StatSession> = {},
): StatSession => ({
  id: `s${++nextId}`,
  startedAt,
  finishedAt: new Date(new Date(startedAt).getTime() + 3600_000).toISOString(),
  workoutId: "push",
  workoutName: "Push",
  exercises,
  ...extra,
});
const bench = (...sets: StatSession["exercises"][number]["sets"]) => ({
  name: "Bench Press",
  muscleGroup: "Chest",
  sets,
});
const pullUp = (...sets: StatSession["exercises"][number]["sets"]) => ({
  name: "Pull Up",
  muscleGroup: "Lats",
  sets,
});

describe("bestSet", () => {
  test("sem séries de trabalho: null", () => {
    expect(bestSet([], false)).toBeNull();
    expect(bestSet([warmup(100, 5)], false)).toBeNull();
  });

  test("com carga: maior 1RM estimado, aquecimento fora", () => {
    expect(bestSet([warmup(120, 1), set(100, 5), set(90, 10)], false)).toEqual(
      set(90, 10),
    );
  });

  test("peso do corpo: mais reps vence carga extra", () => {
    expect(bestSet([set(10, 6), set(0, 12)], true)).toEqual(set(0, 12));
    expect(bestSet([set(0, 8), set(5, 8)], true)).toEqual(set(5, 8));
  });
});

describe("groupByWorkout", () => {
  test("vazio: nada", () => {
    expect(groupByWorkout([])).toEqual([]);
  });

  test("agrupa por treino, sem aquecimento no volume, recentes primeiro", () => {
    const groups = groupByWorkout([
      session(day(1), [bench(warmup(40, 10), set(100, 5))]),
      session(day(8), [bench(set(100, 6))], { workoutName: "Push day" }),
      session(day(5), [pullUp(set(0, 10))], {
        workoutId: null,
        workoutName: "Quick",
      }),
    ]);
    expect(groups.map((group) => group.name)).toEqual(["Push day", "Quick"]);
    expect(groups[0].sessions.map((item) => item.volume)).toEqual([500, 600]);
    expect(groups[0].sessions[0].durationSeconds).toBe(3600);
    // Peso do corpo sem carga extra não soma volume
    expect(groups[1].sessions[0].volume).toBe(0);
  });
});

describe("compareLastTwoSessions", () => {
  test("vazio: nada", () => {
    expect(compareLastTwoSessions([])).toEqual([]);
  });

  test("melhor série da última contra a anterior", () => {
    const trends = compareLastTwoSessions([
      session(day(8), [bench(set(100, 6)), pullUp(set(0, 8)), {
        name: "Dips",
        muscleGroup: "Chest",
        sets: [set(0, 10)],
      }]),
      session(day(1), [bench(set(100, 5)), pullUp(set(10, 8))]),
      session(day(4), [bench(set(105, 5)), pullUp(set(0, 8))]),
    ]);
    expect(trends.map((item) => [item.name, item.trend])).toEqual([
      ["Bench Press", "down"],
      ["Pull Up", "same"],
      ["Dips", "new"],
    ]);
    expect(trends[0].previous).toEqual(set(105, 5));
  });

  test("exercício só com aquecimento fica fora", () => {
    expect(compareLastTwoSessions([session(day(8), [bench(warmup(60, 5))])])).toEqual(
      [],
    );
  });

  test("peso do corpo: mais reps sobe mesmo sem carga extra", () => {
    const [trend] = compareLastTwoSessions([
      session(day(1), [pullUp(set(0, 8))]),
      session(day(8), [pullUp(set(0, 10))]),
    ]);
    expect(trend.trend).toBe("up");
  });
});

describe("computeMuscleWeeks", () => {
  test("vazio: semanas zeradas", () => {
    const weeks = computeMuscleWeeks([], "Chest", 12, now);
    expect(weeks.sets).toHaveLength(12);
    expect(weeks.sets.every((week) => week.volume === 0)).toBe(true);
  });

  test("conta secundários pelo peso e separa as semanas na segunda", () => {
    const weeks = computeMuscleWeeks(
      [
        // Domingo 12/10, 23h: semana anterior
        session(day(12, 9, 23), [bench(warmup(40, 10), set(100, 5), set(100, 5))]),
        // Segunda 13/10, 0h30: semana atual
        session(day(13, 9, 0), [pullUp(set(0, 10))]),
        session(day(14), [bench(set(100, 5))]),
      ],
      "Triceps",
      12,
      now,
    );
    const [lastWeek, thisWeek] = [weeks.sets.at(-2)!, weeks.sets.at(-1)!];
    // Bench dá crédito parcial ao tríceps; o pull up não pega tríceps
    expect(lastWeek.volume).toBeGreaterThan(0);
    expect(lastWeek.volume).toBeLessThan(2);
    expect(lastWeek.workouts).toBe(1);
    expect(thisWeek.volume).toBeCloseTo(lastWeek.volume / 2);
    expect(thisWeek.workouts).toBe(1);
    expect(weeks.volume.at(-2)!.volume).toBeCloseTo(1000 * lastWeek.volume / 2);
  });

  test("principal conta séries inteiras", () => {
    const weeks = computeMuscleWeeks(
      [session(day(14), [pullUp(warmup(0, 5), set(0, 10), set(0, 8))])],
      "Lats",
      12,
      now,
    );
    expect(weeks.sets.at(-1)!.volume).toBe(2);
    expect(weeks.volume.at(-1)!.volume).toBe(0);
  });
});

describe("trainedMuscles", () => {
  test("vazio: nada", () => {
    expect(trainedMuscles([], 12, now)).toEqual([]);
  });

  test("ignora fora da janela e só aquecimento; mais séries primeiro", () => {
    const muscles = trainedMuscles(
      [
        session(day(1, 2), [bench(set(100, 5))]),
        session(day(14), [bench(set(100, 5)), pullUp(set(0, 10), set(0, 10))]),
        session(day(14), [{ name: "Squat", muscleGroup: "Quads", sets: [warmup(60, 5)] }]),
      ],
      12,
      now,
    );
    expect(muscles[0]).toBe("Lats");
    expect(muscles).toContain("Chest");
    expect(muscles).not.toContain("Quads");
  });
});

describe("computeMuscleExerciseTrends", () => {
  test("vazio: nada", () => {
    expect(computeMuscleExerciseTrends([], "Chest", 12, now)).toEqual([]);
  });

  test("principal primeiro, compara com a vez anterior fora da janela também", () => {
    const trends = computeMuscleExerciseTrends(
      [
        session(day(1, 2), [bench(set(100, 5))]),
        session(day(14), [pullUp(set(0, 10))]),
        session(day(10), [bench(set(102.5, 5)), {
          name: "Overhead Press",
          muscleGroup: "Shoulders",
          sets: [warmup(30, 5)],
        }]),
      ],
      "Chest",
      12,
      now,
    );
    expect(trends).toEqual([
      expect.objectContaining({ name: "Bench Press", trend: "up", primary: true }),
    ]);
  });

  test("peso do corpo como secundário", () => {
    const trends = computeMuscleExerciseTrends(
      [
        session(day(7), [pullUp(set(0, 10))]),
        session(day(14), [pullUp(set(0, 9))]),
      ],
      "Biceps",
      12,
      now,
    );
    expect(trends).toEqual([
      expect.objectContaining({ name: "Pull Up", trend: "down", primary: false }),
    ]);
  });
});
