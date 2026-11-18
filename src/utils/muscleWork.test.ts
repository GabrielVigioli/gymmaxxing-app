import { exercises as catalog } from "@/data/exercises";
import { tr } from "@/i18n";
import {
  effectiveSets,
  formatMuscleSets,
  getMuscleInvolvement,
  sumMuscleSets,
  toIntensityLevels,
} from "@/utils/muscleWork";

const benchSecondary = catalog.find((e) => e.name === "Bench Press")!.secondary!;

describe("getMuscleInvolvement", () => {
  test("principal vale 1 e os secundários vêm do catálogo", () => {
    expect(getMuscleInvolvement("Bench Press", "Chest")).toEqual({
      ...benchSecondary,
      Chest: 1,
    });
  });

  test("nome sem diferenciar maiúsculas", () => {
    expect(getMuscleInvolvement("bench press", "Chest")).toEqual(
      getMuscleInvolvement("Bench Press", "Chest"),
    );
  });

  test("exercício fora do catálogo: só o principal", () => {
    expect(getMuscleInvolvement("My Custom Move", "Calves")).toEqual({ Calves: 1 });
  });

  test("músculo principal escolhido vale 1 mesmo se for secundário no catálogo", () => {
    expect(getMuscleInvolvement("Bench Press", "Triceps").Triceps).toBe(1);
  });
});

describe("sumMuscleSets", () => {
  test("lista vazia: nada", () => {
    expect(sumMuscleSets([])).toEqual({});
  });

  test("principal conta inteiro, secundário pelo peso", () => {
    const result = sumMuscleSets([
      { name: "Bench Press", muscleGroup: "Chest", sets: 4 },
      { name: "Tricep Pushdown", muscleGroup: "Triceps", sets: 3 },
    ]);
    expect(result.Chest).toEqual({ direct: 4, indirect: 0 });
    expect(result.Triceps).toEqual({
      direct: 3,
      indirect: 4 * (benchSecondary.Triceps ?? 0),
    });
  });

  test("0 séries ainda cria a entrada zerada", () => {
    expect(sumMuscleSets([{ name: "X", muscleGroup: "Abs", sets: 0 }])).toEqual({
      Abs: { direct: 0, indirect: 0 },
    });
  });
});

describe("effectiveSets", () => {
  test("soma diretas e indiretas", () => {
    expect(effectiveSets({ direct: 3, indirect: 1.5 })).toBe(4.5);
  });
});

describe("toIntensityLevels", () => {
  test("sem valores ou tudo zero: vazio", () => {
    expect(toIntensityLevels({}, 4)).toEqual({});
    expect(toIntensityLevels({ Chest: 0 }, 4)).toEqual({});
  });

  test("relativo ao maior, mínimo 1, zeros saem", () => {
    expect(toIntensityLevels({ Chest: 10, Biceps: 5, Abs: 0.1, Calves: 0 }, 4)).toEqual({
      Chest: 4,
      Biceps: 2,
      Abs: 1,
    });
  });
});

describe("formatMuscleSets", () => {
  const t = () => tr();

  test("só diretas", () => {
    expect(formatMuscleSets({ direct: 3, indirect: 0 })).toBe(t().common.sets(3));
  });

  test("indiretas abaixo de 0,5 não aparecem junto das diretas", () => {
    expect(formatMuscleSets({ direct: 3, indirect: 0.4 })).toBe(t().common.sets(3));
  });

  test("diretas e indiretas", () => {
    expect(formatMuscleSets({ direct: 3, indirect: 1.25 })).toBe(
      `${t().common.sets(3)} + ${t().stats.muscleSets.indirect("1.3")}`,
    );
  });

  test("só indiretas", () => {
    expect(formatMuscleSets({ direct: 0, indirect: 2 })).toBe(
      t().stats.muscleSets.indirect("2"),
    );
  });
});
