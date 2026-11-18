import { deriveMuscleGroups, exercisesAlsoWorking } from "@/utils/workoutMuscles";

const bench = { name: "bench press", muscleGroup: "Chest" };

describe("deriveMuscleGroups", () => {
  test("principal primeiro, depois secundários com peso >= 0,5", () => {
    const groups = deriveMuscleGroups([bench], []);
    expect(groups[0]).toBe("Chest");
    expect([...groups].sort()).toEqual(["Chest", "Shoulders", "Triceps"]);
  });

  test("exercício fora do catálogo: só o principal", () => {
    expect(
      deriveMuscleGroups([{ name: "Zzz Unknown", muscleGroup: "Calves" }], []),
    ).toEqual(["Calves"]);
  });

  test("sem exercícios usa a lista de reserva", () => {
    expect(deriveMuscleGroups([], ["Abs"])).toEqual(["Abs"]);
  });

  test("ordena pelo peso total", () => {
    const groups = deriveMuscleGroups(
      [
        { name: "X", muscleGroup: "Biceps" },
        { name: "Y", muscleGroup: "Abs" },
        { name: "Z", muscleGroup: "Abs" },
      ],
      [],
    );
    expect(groups).toEqual(["Abs", "Biceps"]);
  });

  test("empate segue a ordem padrão dos músculos", () => {
    const groups = deriveMuscleGroups(
      [
        { name: "X", muscleGroup: "Abs" },
        { name: "Y", muscleGroup: "Chest" },
        { name: "Z", muscleGroup: "Legacy" },
      ],
      [],
    );
    // Grupo fora da lista vai para o fim
    expect(groups).toEqual(["Chest", "Abs", "Legacy"]);
  });
});

describe("exercisesAlsoWorking", () => {
  test("lista exercícios onde o músculo é secundário relevante", () => {
    const names = exercisesAlsoWorking("Triceps").map((e) => e.name);
    expect(names).toContain("Bench Press");
    expect(names).not.toContain("Tricep Pushdown");
  });

  test("músculo desconhecido: lista vazia", () => {
    expect(exercisesAlsoWorking("Tail")).toEqual([]);
  });
});
