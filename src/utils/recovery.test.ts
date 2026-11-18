import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import { tr } from "@/i18n";
import {
  computeRecovery,
  getRecoveryLabel,
  recentMuscleWork,
  workoutReadiness,
} from "@/utils/recovery";

const HOUR_MS = 60 * 60 * 1000;
const now = Date.UTC(2025, 9, 15, 12);
const hoursAgo = (hours: number) => new Date(now - hours * HOUR_MS).toISOString();

describe("computeRecovery", () => {
  test("sem treinos: todos os músculos 100%", () => {
    const recovery = computeRecovery([], now);
    expect(Object.keys(recovery)).toEqual(MUSCLE_GROUPS);
    expect(Object.values(recovery).every((value) => value === 100)).toBe(true);
  });

  test("logo depois de 6+ séries o músculo está 0%", () => {
    expect(
      computeRecovery([{ startedAt: hoursAgo(0), muscleGroup: "Chest", sets: 8 }], now)
        .Chest,
    ).toBe(0);
  });

  test("poucas séries cansam proporcionalmente", () => {
    // 3 de 6 séries: metade do cansaço
    expect(
      computeRecovery([{ startedAt: hoursAgo(0), muscleGroup: "Biceps", sets: 3 }], now)
        .Biceps,
    ).toBe(50);
  });

  test("músculo grande leva 72 h com 8 séries, recupera linearmente", () => {
    const at = (hours: number) =>
      computeRecovery([{ startedAt: hoursAgo(hours), muscleGroup: "Chest", sets: 8 }], now)
        .Chest;
    expect(at(36)).toBe(50);
    expect(at(72)).toBe(100);
    expect(at(200)).toBe(100);
  });

  test("músculo pequeno leva 48 h com 8 séries", () => {
    const work = [{ startedAt: hoursAgo(24), muscleGroup: "Biceps", sets: 8 }];
    expect(computeRecovery(work, now).Biceps).toBe(50);
  });

  test("volume alto aumenta o tempo até 1,5x", () => {
    // 24 séries → fator 1,5 (limite): 108 h para o peito; 54 h = metade
    const work = [{ startedAt: hoursAgo(54), muscleGroup: "Chest", sets: 24 }];
    expect(computeRecovery(work, now).Chest).toBe(50);
  });

  test("séries do mesmo músculo no mesmo treino somam", () => {
    const startedAt = hoursAgo(0);
    const recovery = computeRecovery(
      [
        { startedAt, muscleGroup: "Triceps", sets: 3 },
        { startedAt, muscleGroup: "Triceps", sets: 3 },
      ],
      now,
    );
    expect(recovery.Triceps).toBe(0);
  });

  test("treinos diferentes: vale o mais cansativo, sem somar", () => {
    const recovery = computeRecovery(
      [
        { startedAt: hoursAgo(0), muscleGroup: "Biceps", sets: 3 },
        { startedAt: hoursAgo(1), muscleGroup: "Biceps", sets: 3 },
      ],
      now,
    );
    expect(recovery.Biceps).toBe(50);
  });

  test("zero séries não cansa", () => {
    expect(
      computeRecovery([{ startedAt: hoursAgo(0), muscleGroup: "Abs", sets: 0 }], now).Abs,
    ).toBe(100);
  });

  test("grupo fora da lista (legado) não aparece no resultado", () => {
    const recovery = computeRecovery(
      [{ startedAt: hoursAgo(0), muscleGroup: "Back", sets: 8 }],
      now,
    );
    expect(recovery).not.toHaveProperty("Back");
  });

  // BUG: treino com horário no futuro (relógio do aparelho adiantado, ou
  // sincronizado de outro aparelho) deixa a recuperação abaixo de 0%.
  // src/utils/recovery.ts:56 não limita (hoursNeeded - hoursSince) / hoursNeeded a 1
  test("treino no futuro não deixa a recuperação negativa", () => {
    const work = [{ startedAt: hoursAgo(-2), muscleGroup: "Chest", sets: 8 }];
    expect(computeRecovery(work, now).Chest).toBeGreaterThanOrEqual(0);
  });
});

describe("getRecoveryLabel", () => {
  test("faixas de 100, 70 e 40%", () => {
    const labels = tr().stats.recovery;
    expect(getRecoveryLabel(100)).toBe(labels.ready);
    expect(getRecoveryLabel(99)).toBe(labels.almostReady);
    expect(getRecoveryLabel(70)).toBe(labels.almostReady);
    expect(getRecoveryLabel(69)).toBe(labels.recovering);
    expect(getRecoveryLabel(40)).toBe(labels.recovering);
    expect(getRecoveryLabel(39)).toBe(labels.fatigued);
    expect(getRecoveryLabel(0)).toBe(labels.fatigued);
  });
});

describe("recentMuscleWork", () => {
  test("lista vazia: nada", () => {
    expect(recentMuscleWork([], now)).toEqual([]);
  });

  test("inclui secundários pelo peso e ignora treinos com mais de 7 dias", () => {
    const work = recentMuscleWork(
      [
        {
          startedAt: hoursAgo(24),
          exercises: [{ name: "Barbell Curl", muscleGroup: "Biceps", sets: 4 }],
        },
        {
          startedAt: hoursAgo(7 * 24 + 1),
          exercises: [{ name: "Leg Press", muscleGroup: "Quads", sets: 4 }],
        },
      ],
      now,
    );
    expect(work).toEqual(
      expect.arrayContaining([
        { startedAt: hoursAgo(24), muscleGroup: "Biceps", sets: 4 },
        { startedAt: hoursAgo(24), muscleGroup: "Forearms", sets: expect.any(Number) },
      ]),
    );
    expect(work.find((item) => item.muscleGroup === "Forearms")!.sets).toBeLessThan(4);
    expect(work.some((item) => item.muscleGroup === "Quads")).toBe(false);
  });

  test("treino de exatamente 7 dias atrás ainda entra", () => {
    const work = recentMuscleWork(
      [
        {
          startedAt: hoursAgo(7 * 24),
          exercises: [{ name: "Custom", muscleGroup: "Calves", sets: 3 }],
        },
      ],
      now,
    );
    expect(work).toEqual([{ startedAt: hoursAgo(7 * 24), muscleGroup: "Calves", sets: 3 }]);
  });
});

describe("workoutReadiness", () => {
  test("sem exercícios: 100", () => {
    expect(workoutReadiness([], {})).toBe(100);
  });

  test("músculo sem dado de recuperação conta como 100", () => {
    expect(
      workoutReadiness([{ name: "Custom", muscleGroup: "Calves", targetSets: 3 }], {}),
    ).toBe(100);
  });

  test("pesa pelos sets planejados", () => {
    expect(
      workoutReadiness(
        [
          { name: "Custom A", muscleGroup: "Calves", targetSets: 3 },
          { name: "Custom B", muscleGroup: "Abs", targetSets: 1 },
        ],
        { Calves: 0, Abs: 100 },
      ),
    ).toBe(25);
  });

  test("exercício com 0 séries não pesa", () => {
    expect(
      workoutReadiness(
        [{ name: "Custom", muscleGroup: "Calves", targetSets: 0 }],
        { Calves: 0 },
      ),
    ).toBe(100);
  });
});
