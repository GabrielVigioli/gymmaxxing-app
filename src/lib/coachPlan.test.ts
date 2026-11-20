import { planDayToExercises } from "@/lib/coachPlan";
import { ExerciseAdd } from "@/types/exerciseAdd";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));

const known: ExerciseAdd[] = [
  { id: "1", name: "Bench Press", muscleGroup: "Chest", equipment: "barbell" },
];

const base = { label: "", muscleGroup: "Lats", sets: 3, reps: 8, rpe: 0, note: "" };

describe("planDayToExercises", () => {
  it("casa o nome sem ligar para caixa e usa o catálogo", () => {
    const [match, other] = planDayToExercises(
      {
        name: "Push A",
        exercises: [
          { ...base, name: "bench press", loadKg: 60 },
          { ...base, name: "Mystery Row", loadKg: 0 },
        ],
      },
      known,
      () => "id",
    );
    expect(match).toEqual({
      id: "id",
      name: "Bench Press",
      muscleGroup: "Chest",
      targetSets: 3,
      targetReps: 8,
      targetWeight: 60,
    });
    expect(other.name).toBe("Mystery Row");
    expect(other.muscleGroup).toBe("Lats");
    expect(other.targetWeight).toBeUndefined();
  });
});
