import { exercises as catalog } from "@/data/exercises";
import type { ExerciseAdd } from "@/types/exerciseAdd";
import {
  filterExercises,
  findByName,
  primaryMuscles,
  suggestWorkoutName,
  toTemplateExercises,
  toTemplatePayload,
} from "@/utils/workoutBuilder";

const custom: ExerciseAdd = {
  id: "c1",
  name: "Supino Máquina Articulada",
  muscleGroup: "Chest",
  equipment: "machine",
  custom: true,
};
const list = [custom, ...catalog];
const none = { query: "", muscles: [], equipment: [] };

describe("filterExercises", () => {
  it("returns everything without filters", () => {
    expect(filterExercises(list, none)).toHaveLength(list.length);
  });

  it("searches ignoring case and accents", () => {
    const names = filterExercises(list, { ...none, query: "  SUPINO maquina " }).map(
      (e) => e.name,
    );
    expect(names).toEqual(["Supino Máquina Articulada"]);
  });

  it("combines muscle and equipment filters (any of each)", () => {
    const result = filterExercises(list, {
      query: "",
      muscles: ["Chest", "Lats"],
      equipment: ["cable"],
    });
    expect(result.length).toBeGreaterThan(0);
    result.forEach((e) => {
      expect(["Chest", "Lats"]).toContain(e.muscleGroup);
      expect(e.equipment).toBe("cable");
    });
    expect(result.map((e) => e.name)).toContain("Lat Pulldown");
  });

  it("returns nothing when nothing matches", () => {
    expect(filterExercises(list, { ...none, query: "zzz" })).toEqual([]);
  });
});

describe("findByName", () => {
  it("matches the catalog name ignoring case and spaces", () => {
    expect(findByName(list, " bench press ")?.id).toBe("bench-press");
    expect(findByName(list, "supino maquina articulada")?.id).toBe("c1");
    expect(findByName(list, "Bench")).toBeUndefined();
  });
});

describe("primaryMuscles and suggestWorkoutName", () => {
  const ex = (muscleGroup: string) => ({ muscleGroup });

  it("orders by count, ties keep insertion order", () => {
    expect(
      primaryMuscles([ex("Triceps"), ex("Chest"), ex("Chest"), ex("Shoulders")]),
    ).toEqual(["Chest", "Triceps", "Shoulders"]);
  });

  it("builds the name from the main muscles", () => {
    expect(suggestWorkoutName([])).toBe("My workout");
    expect(suggestWorkoutName([ex("Chest")])).toBe("Chest");
    expect(suggestWorkoutName([ex("Chest"), ex("Triceps")])).toBe("Chest & Triceps");
    expect(
      suggestWorkoutName([ex("Chest"), ex("Chest"), ex("Triceps"), ex("Abs")]),
    ).toBe("Chest, Triceps & more");
  });
});

describe("toTemplatePayload", () => {
  it("maps fields and turns missing optionals into null", () => {
    expect(
      toTemplatePayload([
        { id: "a", name: "Bench Press", muscleGroup: "Chest", targetSets: 3, targetReps: 8, targetWeight: 60, restSeconds: 120 },
        { id: "b", name: "Push Up", muscleGroup: "Chest", targetSets: 2, targetReps: 15 },
      ]),
    ).toEqual([
      { id: "a", name: "Bench Press", muscle_group: "Chest", target_sets: 3, target_reps: 8, target_weight: 60, rest_seconds: 120 },
      { id: "b", name: "Push Up", muscle_group: "Chest", target_sets: 2, target_reps: 15, target_weight: null, rest_seconds: null },
    ]);
  });
});

test("treino livre vira treino com as séries e reps do dia, sem carga", () => {
  const set = (reps: number) => ({
    id: String(reps),
    setNumber: 1,
    weight: 40,
    reps,
    rpe: null,
    completedAt: "2026-12-11T10:00:00.000Z",
  });
  const base = { exerciseId: "", muscleGroup: "Legs", targetSets: 3, targetReps: 10 };
  const result = toTemplateExercises([
    { ...base, id: "a", name: "Squat", sets: [set(8), set(7)], restSeconds: 120 },
    { ...base, id: "b", name: "Leg Press", sets: [] },
  ]);
  // Exercício adicionado e não feito fica de fora
  expect(result).toHaveLength(1);
  expect(result[0]).toMatchObject({
    name: "Squat",
    muscleGroup: "Legs",
    targetSets: 2,
    targetReps: 8,
    restSeconds: 120,
  });
  expect(result[0].targetWeight).toBeUndefined();

  // Nada feito: guarda todos com a meta planejada
  expect(
    toTemplateExercises([{ ...base, id: "b", name: "Leg Press", sets: [] }]),
  ).toMatchObject([{ name: "Leg Press", targetSets: 3, targetReps: 10 }]);
});
