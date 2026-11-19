import { exercises, isBodyweight } from "@/data/exercises";
import { exerciseNamesPt } from "@/data/exerciseNamesPt";
import { formatLoad, formatSetList } from "@/utils/units";

describe("formatLoad", () => {
  test("exercício com carga mostra só o peso", () => {
    expect(formatLoad(80, "metric", false)).toBe("80 kg");
    expect(formatLoad(0, "metric", false)).toBe("0 kg");
  });

  test("peso do corpo: BW sem carga extra, BW + carga com", () => {
    expect(formatLoad(0, "metric", true)).toBe("BW");
    expect(formatLoad(10, "metric", true)).toBe("BW + 10 kg");
    expect(formatLoad(10, "imperial", true)).toBe("BW + 22 lbs");
  });

  test("sem unidade", () => {
    expect(formatLoad(80, "metric", false, false)).toBe("80");
    expect(formatLoad(10, "metric", true, false)).toBe("BW + 10");
    expect(formatLoad(0, "metric", true, false)).toBe("BW");
  });
});

describe("formatSetList", () => {
  test("unidade só na primeira série", () => {
    expect(
      formatSetList(
        [
          { weight: 80, reps: 8 },
          { weight: 80, reps: 7 },
        ],
        "metric",
        false,
      ),
    ).toBe("80 kg × 8, 80 × 7");
  });

  test("peso do corpo", () => {
    expect(
      formatSetList(
        [
          { weight: 0, reps: 12 },
          { weight: 5, reps: 8 },
        ],
        "metric",
        true,
      ),
    ).toBe("BW × 12, BW + 5 × 8");
  });

  test("lista vazia", () => {
    expect(formatSetList([], "metric", false)).toBe("");
  });
});

describe("isBodyweight", () => {
  test("pelo nome do catálogo, sem ligar para maiúsculas", () => {
    expect(isBodyweight("Pull Up")).toBe(true);
    expect(isBodyweight("pull up")).toBe(true);
    expect(isBodyweight("Bench Press")).toBe(false);
  });

  test("nome fora do catálogo conta como exercício com carga", () => {
    expect(isBodyweight("Meu exercício")).toBe(false);
  });
});

describe("catálogo", () => {
  test("ids e nomes únicos", () => {
    expect(new Set(exercises.map((e) => e.id)).size).toBe(exercises.length);
    expect(new Set(exercises.map((e) => e.name)).size).toBe(exercises.length);
  });

  test("todo exercício tem nome em português", () => {
    expect(exercises.filter((e) => !exerciseNamesPt[e.name])).toEqual([]);
  });
});
