import {
  normalizeReview,
  reviewMarkdown,
  trainingStats,
  type StatSession,
} from "../../supabase/functions/_shared/coach";

const s = (date: string, name: string, sets: [number, number][], warmup = false): StatSession => ({
  date,
  exercises: [{ name, sets: sets.map(([weight, reps]) => ({ weight, reps, warmup })) }],
});

describe("trainingStats", () => {
  it("mede a evolução por 1RM estimado e ignora aquecimento", () => {
    const stats = trainingStats(
      [
        s("2026-10-05", "Bench Press", [[80, 5]]),
        { date: "2026-10-12", exercises: [
          { name: "Bench Press", sets: [{ weight: 120, reps: 5, warmup: true }, { weight: 85, reps: 5, warmup: false }] },
        ] },
      ],
      3,
      "2026-10-20",
    );
    const bench = stats.exerciseTrends[0];
    expect(bench.metric).toBe("e1rmKg");
    expect(bench.first.value).toBe(93.3);
    expect(bench.last.value).toBe(99.2);
    expect(bench.changePct).toBe(6.2);
    expect(bench.stalled).toBe(false);
  });

  it("marca parado: sem recorde há 21+ dias em 2+ treinos", () => {
    const stats = trainingStats(
      [
        s("2026-09-01", "Squat", [[100, 5]]),
        s("2026-09-08", "Squat", [[110, 5]]),
        s("2026-09-15", "Squat", [[105, 5]]),
        s("2026-10-01", "Squat", [[110, 4]]),
      ],
      null,
      "2026-10-02",
    );
    expect(stats.exerciseTrends[0].daysSinceBest).toBe(23);
    expect(stats.stalledExercises).toEqual(["Squat"]);
  });

  it("peso do corpo compara reps", () => {
    const stats = trainingStats(
      [s("2026-10-01", "Pull Up", [[0, 6]]), s("2026-10-08", "Pull Up", [[0, 9]])],
      null,
      "2026-10-09",
    );
    expect(stats.exerciseTrends[0]).toMatchObject({ metric: "reps", changePct: 50 });
  });

  it("conta treinos por semana contra a meta, sem a semana atual", () => {
    // 2026-10-05 é segunda
    const stats = trainingStats(
      [
        s("2026-10-05", "A", [[10, 10]]),
        s("2026-10-07", "A", [[10, 10]]),
        s("2026-10-21", "A", [[10, 10]]),
        s("2026-10-27", "A", [[10, 10]]),
      ],
      2,
      "2026-10-28",
    );
    expect(stats.adherence).toMatchObject({
      completeWeeks: 3,
      averagePerWeek: 1,
      weeksAtGoal: 1,
      currentWeekSoFar: 1,
    });
    expect(stats.adherence.byWeek.map((w) => w.workouts)).toEqual([2, 0, 1]);
  });
});

describe("normalizeReview", () => {
  it("prende os números e corta listas", () => {
    const review = normalizeReview({
      summary: " ok ",
      score: 14,
      actions: [1, 2, 3, 4].map((n) => ({ title: `a${n}`, detail: "d" })),
      sections: [{ title: "", body: "x" }, { title: "S", body: "b" }],
      plan: {
        overview: "o",
        progressionRule: "p",
        days: [
          { name: "Push", exercises: [
            { name: "Bench Press", label: "Supino", muscleGroup: "Peito", sets: 30, reps: 0, loadKg: -5, rpe: 3, note: "" },
          ] },
          { name: "Vazio", exercises: [] },
        ],
      },
    });
    expect(review.summary).toBe("ok");
    expect(review.score).toBe(10);
    expect(review.actions).toHaveLength(3);
    expect(review.sections).toEqual([{ title: "S", body: "b" }]);
    expect(review.plan.days).toHaveLength(1);
    expect(review.plan.days[0].exercises[0]).toMatchObject({
      muscleGroup: "Chest", sets: 10, reps: 1, loadKg: 0, rpe: 0,
    });
  });

  it("vira markdown com a carga na unidade do usuário", () => {
    const md = reviewMarkdown(
      normalizeReview({
        summary: "s", score: 7, actions: [{ title: "T", detail: "D" }], sections: [],
        plan: { overview: "o", progressionRule: "p", days: [
          { name: "Dia A", exercises: [{ name: "Squat", label: "Agachamento", muscleGroup: "Quads", sets: 3, reps: 5, loadKg: 100, rpe: 8, note: "" }] },
        ] },
      }),
      "pt-BR",
      true,
    );
    expect(md).toContain("**Nota: 7/10**");
    expect(md).toContain("1. **T** D");
    expect(md).toContain("- Agachamento: 3 x 5, 220 lb, RPE 8");
  });
});
