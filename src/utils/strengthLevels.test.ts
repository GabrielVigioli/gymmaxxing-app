import { tr } from "@/i18n";
import {
  STRENGTH_LIFTS,
  estimateOneRepMax,
  getStrengthLevel,
  strengthLevelName,
} from "@/utils/strengthLevels";

describe("estimateOneRepMax (Epley)", () => {
  test("1 rep é a própria carga", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  test("aplica a fórmula de Epley", () => {
    expect(estimateOneRepMax(100, 10)).toBeCloseTo(133.33, 2);
  });

  test("12 reps ainda vale, 13 não", () => {
    expect(estimateOneRepMax(60, 12)).toBeCloseTo(84, 10);
    expect(estimateOneRepMax(60, 13)).toBe(0);
  });

  test("0 ou reps negativas: sem estimativa", () => {
    expect(estimateOneRepMax(100, 0)).toBe(0);
    expect(estimateOneRepMax(100, -3)).toBe(0);
  });

  test("peso 0: estimativa 0", () => {
    expect(estimateOneRepMax(0, 8)).toBe(0);
  });
});

describe("getStrengthLevel", () => {
  test("levantamento fora da tabela: null", () => {
    expect(getStrengthLevel("Leg Press", 200, 80, "male")).toBeNull();
  });

  test("peso corporal 0 ou negativo: null", () => {
    expect(getStrengthLevel("Bench Press", 100, 0, "male")).toBeNull();
    expect(getStrengthLevel("Bench Press", 100, -70, "male")).toBeNull();
  });

  test("abaixo do primeiro limite: nível 0 com progresso parcial", () => {
    // 30 / 80 = 0,375, metade de 0,75
    const result = getStrengthLevel("Bench Press", 30, 80, "male")!;
    expect(result.levelIndex).toBe(0);
    expect(result.progressInLevel).toBeCloseTo(0.5, 10);
    expect(result.nextLevelWeight).toBe(60);
  });

  test("exatamente no limite sobe de nível", () => {
    // 80 / 80 = 1,0: passou 0,75 e 1,0
    const result = getStrengthLevel("Bench Press", 80, 80, "male")!;
    expect(result.levelIndex).toBe(2);
    expect(result.progressInLevel).toBe(0);
    expect(result.nextLevelWeight).toBe(120);
    expect(result.bodyweightRatio).toBe(1);
  });

  test("acima do último limite: nível máximo, sem próximo", () => {
    const result = getStrengthLevel("Bench Press", 250, 80, "male")!;
    expect(result.levelIndex).toBe(5);
    expect(result.progressInLevel).toBe(1);
    expect(result.nextLevelWeight).toBeNull();
  });

  test("tabela feminina é diferente da masculina", () => {
    expect(getStrengthLevel("Bench Press", 48, 80, "female")!.levelIndex).toBe(2);
    expect(getStrengthLevel("Bench Press", 48, 80, "male")!.levelIndex).toBe(0);
  });

  test("1RM 0: nível 0 sem progresso", () => {
    const result = getStrengthLevel("Deadlift", 0, 80, "male")!;
    expect(result.levelIndex).toBe(0);
    expect(result.progressInLevel).toBe(0);
  });

  test("todo levantamento tem tabela para os dois sexos", () => {
    for (const lift of STRENGTH_LIFTS) {
      expect(getStrengthLevel(lift, 100, 80, "male")).not.toBeNull();
      expect(getStrengthLevel(lift, 100, 80, "female")).not.toBeNull();
    }
  });
});

describe("strengthLevelName", () => {
  test("usa o nome traduzido", () => {
    expect(strengthLevelName(0)).toBe(tr().stats.strengthLevels[0]);
  });

  test("índice fora da lista: vazio", () => {
    expect(strengthLevelName(99)).toBe("");
  });
});
