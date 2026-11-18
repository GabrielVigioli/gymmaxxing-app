import {
  WeekVolume,
  buildExerciseSeries,
  computeWeeklyMuscleSets,
  computeWeeklyVolume,
  percentChange,
  trimLeadingEmptyWeeks,
} from "@/utils/progressStats";
import { estimateOneRepMax } from "@/utils/strengthLevels";

// Quarta-feira, 15/10/2025 ao meio-dia (hora local); semana começa em 13/10
const now = new Date(2025, 9, 15, 12);
const day = (date: number, month = 9) => new Date(2025, month, date, 18).toISOString();
const set = (weight: number, reps: number) => ({ weight, reps });

describe("buildExerciseSeries", () => {
  test("lista vazia: nada", () => {
    expect(buildExerciseSeries([])).toEqual([]);
  });

  test("pontos do mais antigo ao mais novo com carga, volume e 1RM", () => {
    const series = buildExerciseSeries([
      { id: "b", startedAt: day(8), exercises: [{ name: "Squat", sets: [set(105, 5)] }] },
      { id: "a", startedAt: day(1), exercises: [{ name: "Squat", sets: [set(100, 5), set(80, 10)] }] },
    ]);
    expect(series).toEqual([
      {
        name: "Squat",
        points: [
          {
            sessionId: "a",
            date: day(1),
            heaviest: 100,
            volume: 1300,
            oneRepMax: Math.max(estimateOneRepMax(100, 5), estimateOneRepMax(80, 10)),
          },
          {
            sessionId: "b",
            date: day(8),
            heaviest: 105,
            volume: 525,
            oneRepMax: estimateOneRepMax(105, 5),
          },
        ],
      },
    ]);
  });

  test("só séries com mais de 12 reps: 1RM 0", () => {
    const [series] = buildExerciseSeries([
      { id: "a", startedAt: day(1), exercises: [{ name: "Curl", sets: [set(10, 20)] }] },
    ]);
    expect(series.points[0].oneRepMax).toBe(0);
  });

  test("exercício sem séries não gera ponto", () => {
    expect(
      buildExerciseSeries([
        { id: "a", startedAt: day(1), exercises: [{ name: "Curl", sets: [] }] },
      ]),
    ).toEqual([]);
  });

  test("mais treinados primeiro; empate vai para o feito mais recente", () => {
    const series = buildExerciseSeries([
      { id: "a", startedAt: day(1), exercises: [{ name: "A", sets: [set(1, 1)] }, { name: "B", sets: [set(1, 1)] }] },
      { id: "b", startedAt: day(2), exercises: [{ name: "B", sets: [set(1, 1)] }] },
      { id: "c", startedAt: day(3), exercises: [{ name: "C", sets: [set(1, 1)] }] },
    ]);
    expect(series.map((item) => item.name)).toEqual(["B", "C", "A"]);
  });
});

describe("computeWeeklyVolume", () => {
  test("cria as semanas pedidas, da mais antiga até a atual, mesmo sem treino", () => {
    const weeks = computeWeeklyVolume([], 3, now);
    expect(weeks.map((week) => new Date(week.weekStart))).toEqual([
      new Date(2025, 8, 29),
      new Date(2025, 9, 6),
      new Date(2025, 9, 13),
    ]);
    expect(weeks.every((week) => week.volume === 0 && week.workouts === 0)).toBe(true);
  });

  test("soma volume e treinos por semana e ignora fora da janela", () => {
    const weeks = computeWeeklyVolume(
      [
        { startedAt: day(13), volume: 1000 },
        { startedAt: day(19), volume: 500 }, // domingo, ainda a semana atual
        { startedAt: day(12), volume: 300 }, // domingo da semana passada
        { startedAt: day(1, 8), volume: 9999 }, // muito antigo
      ],
      2,
      now,
    );
    expect(weeks.map(({ volume, workouts }) => [volume, workouts])).toEqual([
      [300, 1],
      [1500, 2],
    ]);
  });

  test("semanas seguidas atravessando o fim do horário de verão", () => {
    // Nova York volta ao horário padrão em 2/11/2025
    const weeks = computeWeeklyVolume([], 3, new Date(2025, 10, 12, 12));
    expect(weeks.map((week) => new Date(week.weekStart))).toEqual([
      new Date(2025, 9, 27),
      new Date(2025, 10, 3),
      new Date(2025, 10, 10),
    ]);
  });
});

describe("trimLeadingEmptyWeeks", () => {
  const week = (workouts: number): WeekVolume => ({ weekStart: 0, volume: 0, workouts });

  test("tira as semanas vazias antes do primeiro treino", () => {
    expect(trimLeadingEmptyWeeks([week(0), week(0), week(1), week(0)])).toEqual([
      week(1),
      week(0),
    ]);
  });

  test("tudo vazio: sobra só a semana atual", () => {
    expect(trimLeadingEmptyWeeks([week(0), week(0)])).toEqual([week(0)]);
  });

  test("lista vazia: vazia", () => {
    expect(trimLeadingEmptyWeeks([])).toEqual([]);
  });
});

describe("percentChange", () => {
  test("sem base: null", () => {
    expect(percentChange(100, 0)).toBeNull();
    expect(percentChange(100, -5)).toBeNull();
  });

  test("aumento, queda e arredondamento", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
    expect(percentChange(0, 100)).toBe(-100);
    expect(percentChange(1, 3)).toBe(-67);
  });
});

describe("computeWeeklyMuscleSets", () => {
  test("sem treinos: nada", () => {
    expect(computeWeeklyMuscleSets([], now)).toEqual([]);
  });

  test("esta semana e a passada, só músculos treinados nas últimas 4 semanas", () => {
    const result = computeWeeklyMuscleSets(
      [
        { startedAt: day(14), exercises: [{ name: "Custom", muscleGroup: "Calves", sets: 4 }] },
        { startedAt: day(7), exercises: [{ name: "Custom", muscleGroup: "Calves", sets: 3 }] },
        // 3 semanas atrás: entra na lista, com 0 nas duas semanas
        { startedAt: day(23, 8), exercises: [{ name: "Custom", muscleGroup: "Abs", sets: 2 }] },
        // 5 semanas atrás: fora
        { startedAt: day(8, 8), exercises: [{ name: "Custom", muscleGroup: "Biceps", sets: 5 }] },
      ],
      now,
    );
    expect(result).toEqual([
      { group: "Calves", thisWeek: 4, lastWeek: 3 },
      { group: "Abs", thisWeek: 0, lastWeek: 0 },
    ]);
  });

  test("secundário com menos de 1 série efetiva fica de fora", () => {
    const result = computeWeeklyMuscleSets(
      [{ startedAt: day(14), exercises: [{ name: "Lateral Raise", muscleGroup: "Shoulders", sets: 1 }] }],
      now,
    );
    expect(result.map((item) => item.group)).toEqual(["Shoulders"]);
  });
});
