import { exercises as catalog } from "@/data/exercises";
import {
  DAYS_RANGE,
  PROGRAMS,
  PlanAnswers,
  PlanEquipment,
  allPlanExerciseNames,
  generatePlan,
} from "@/utils/workoutPlan";

const answers = (overrides: Partial<PlanAnswers> = {}): PlanAnswers => ({
  goal: "muscle",
  experience: "intermediate",
  daysPerWeek: 3,
  minutesPerSession: 60,
  equipment: "gym",
  ...overrides,
});

const catalogNames = new Set(catalog.map((exercise) => exercise.name));

test("toda opção do gerador existe no catálogo", () => {
  expect(allPlanExerciseNames().filter((name) => !catalogNames.has(name))).toEqual([]);
});

describe("generatePlan", () => {
  const equipments: PlanEquipment[] = ["gym", "dumbbells", "bodyweight"];
  const cases = equipments.flatMap((equipment) =>
    [2, 3, 4, 5, 6].flatMap((daysPerWeek) =>
      [30, 45, 60, 75].map((minutesPerSession) => ({
        equipment,
        daysPerWeek,
        minutesPerSession,
      })),
    ),
  );

  test.each(cases)(
    "$equipment, $daysPerWeek dias, $minutesPerSession min: plano válido",
    (overrides) => {
      const plan = generatePlan(answers(overrides));
      const limit =
        overrides.minutesPerSession <= 30 ? 4
        : overrides.minutesPerSession <= 45 ? 5
        : overrides.minutesPerSession <= 60 ? 6
        : 7;

      expect(plan).toHaveLength(overrides.daysPerWeek);
      for (const day of plan) {
        const names = day.exercises.map((exercise) => exercise.name);
        expect(day.exercises.length).toBeGreaterThan(0);
        expect(day.exercises.length).toBeLessThanOrEqual(limit);
        // Sem exercício repetido no mesmo dia
        expect(new Set(names).size).toBe(names.length);
        expect(names.every((name) => catalogNames.has(name))).toBe(true);
        expect(day.muscleGroups).not.toContain("Other");
        expect(day.name).not.toBe("");
      }
      const ids = plan.flatMap((day) => day.exercises.map((exercise) => exercise.id));
      expect(new Set(ids).size).toBe(ids.length);
    },
  );

  test("força: compostos com 5 reps e 4 séries", () => {
    const [day] = generatePlan(answers({ goal: "strength" }));
    // Full Body A começa com agachamento (composto)
    expect(day.exercises[0]).toMatchObject({ name: "Barbell Squat", targetReps: 5, targetSets: 4 });
  });

  test("iniciante faz 3 séries e hipertrofia 8 reps nos compostos", () => {
    const [day] = generatePlan(answers({ experience: "beginner" }));
    expect(day.exercises[0]).toMatchObject({ targetReps: 8, targetSets: 3 });
  });

  test("isolados: 3 séries de 12 em hipertrofia", () => {
    const [day] = generatePlan(answers({ minutesPerSession: 75 }));
    const isolation = day.exercises.find((exercise) => exercise.name === "Lateral Raise");
    expect(isolation).toMatchObject({ targetSets: 3, targetReps: 12 });
  });

  test("menos que o mínimo de dias ainda gera 2 treinos", () => {
    expect(generatePlan(answers({ daysPerWeek: DAYS_RANGE.min - 1 }))).toHaveLength(2);
  });

  test("programas prontos geram um treino por dia da semana", () => {
    for (const program of PROGRAMS) {
      expect(generatePlan(program.answers)).toHaveLength(program.answers.daysPerWeek);
    }
  });
});
