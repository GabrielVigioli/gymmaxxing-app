import { stalledExercises } from "./stagnation";

const DAY = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-01T12:00:00Z").getTime();
const at = (daysAgo: number, name: string, weight: number, reps: number) => ({
  startedAt: new Date(now - daysAgo * DAY).toISOString(),
  exercises: [{ name, sets: [{ weight, reps }] }],
});

describe("stalledExercises", () => {
  it("marca exercício sem recorde há 3+ semanas e ainda treinado", () => {
    const sessions = [
      at(35, "Bench Press", 80, 8),
      at(28, "Bench Press", 80, 8),
      at(14, "Bench Press", 80, 7),
      at(3, "Bench Press", 77.5, 8),
    ];
    expect(stalledExercises(sessions, now)).toEqual([
      { name: "Bench Press", weeks: 5 },
    ]);
  });

  it("ignora quem progrediu, quem tem poucos treinos depois do recorde e quem saiu da rotina", () => {
    const sessions = [
      at(35, "Squat", 100, 5),
      at(3, "Squat", 102.5, 5),
      at(30, "Deadlift", 140, 5),
      at(2, "Deadlift", 135, 5),
      at(60, "Row", 70, 10),
      at(40, "Row", 65, 10),
      at(30, "Row", 65, 10),
    ];
    expect(stalledExercises(sessions, now)).toEqual([]);
  });
});
