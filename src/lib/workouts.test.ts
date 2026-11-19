import { createWorkout, fetchWorkouts, toWorkout } from "@/lib/workouts";
import { mockTable, queries } from "@/test/supabaseMock";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const exerciseRow = (over: object = {}) => ({
  id: "we-1",
  workout_id: "w-1",
  name: "Bench Press",
  muscle_group: "Chest",
  target_sets: 3,
  target_reps: 10,
  target_weight: null,
  rest_seconds: null,
  position: 0,
  created_at: "2026-01-01T00:00:00Z",
  ...over,
});

const workoutRow = (over: object = {}) => ({
  id: "w-1",
  user_id: "user-1",
  name: "Push",
  muscle_groups: ["Back"],
  estimated_time: 999,
  position: 0,
  created_at: "2026-01-01T00:00:00Z",
  workout_exercises: [exerciseRow()],
  ...over,
});

describe("toWorkout", () => {
  test("mapeia colunas snake_case para o tipo do app", () => {
    const workout = toWorkout(
      workoutRow({
        workout_exercises: [exerciseRow({ target_weight: 60, rest_seconds: 90 })],
      }),
    );
    expect(workout.exercises).toEqual([
      {
        id: "we-1",
        name: "Bench Press",
        muscleGroup: "Chest",
        targetSets: 3,
        targetReps: 10,
        targetWeight: 60,
        restSeconds: 90,
      },
    ]);
    expect(workout.focusMuscles).toEqual(["Back"]);
  });

  test("nulos do banco viram undefined", () => {
    const [exercise] = toWorkout(workoutRow()).exercises;
    expect(exercise.targetWeight).toBeUndefined();
    expect(exercise.restSeconds).toBeUndefined();
  });

  test("treino sem nome vira 'Workout'", () => {
    expect(toWorkout(workoutRow({ name: null })).name).toBe("Workout");
  });

  test("tempo estimado é recalculado, não lido da coluna", () => {
    const workout = toWorkout(workoutRow());
    expect(workout.estimatedTime).not.toBe(999);
    expect(workout.estimatedTime).toBe(calculateEstimateTime(workout.exercises));
  });

  test("músculos vêm dos exercícios; o foco salvo só vale sem exercícios", () => {
    expect(toWorkout(workoutRow()).muscleGroups[0]).toBe("Chest");
    expect(
      toWorkout(workoutRow({ workout_exercises: [] })).muscleGroups,
    ).toEqual(["Back"]);
  });
});

describe("fetchWorkouts", () => {
  test("erro do banco devolve null", async () => {
    mockTable("workouts", { error: { message: "boom" } });
    expect(await fetchWorkouts("user-1")).toBeNull();
  });

  test("filtra pelo usuário e mapeia as linhas", async () => {
    mockTable("workouts", { data: [workoutRow()] });
    const workouts = await fetchWorkouts("user-1");
    expect(workouts?.map((w) => w.id)).toEqual(["w-1"]);
    expect(queries[0].calls).toContainEqual(["eq", ["user_id", "user-1"]]);
  });
});

describe("createWorkout", () => {
  const input = {
    name: "Push",
    muscleGroups: ["Chest"],
    exercises: [
      { id: "x", name: "Bench Press", muscleGroup: "Chest", targetSets: 3, targetReps: 10 },
    ],
  };

  test("insere o treino e os exercícios com posição e nulos", async () => {
    mockTable("workouts", { data: { id: "new-w" } });
    expect(await createWorkout("user-1", input, 4)).toBe("new-w");

    const exerciseInsert = queries.find((q) => q.table === "workout_exercises")!;
    expect(exerciseInsert.calls[0]).toEqual([
      "insert",
      [
        [
          {
            workout_id: "new-w",
            position: 0,
            name: "Bench Press",
            muscle_group: "Chest",
            target_sets: 3,
            target_reps: 10,
            target_weight: null,
            rest_seconds: null,
          },
        ],
      ],
    ]);
  });

  test("falha nos exercícios apaga o treino criado e devolve null", async () => {
    mockTable("workouts", { data: { id: "new-w" } });
    mockTable("workout_exercises", { error: { message: "boom" } });

    expect(await createWorkout("user-1", input, 0)).toBeNull();
    const rollback = queries.filter((q) => q.table === "workouts")[1];
    expect(rollback.calls).toEqual([
      ["delete", []],
      ["eq", ["id", "new-w"]],
    ]);
  });

  test("falha ao criar o treino não insere exercícios", async () => {
    mockTable("workouts", { error: { message: "boom" } });
    expect(await createWorkout("user-1", input, 0)).toBeNull();
    expect(queries.some((q) => q.table === "workout_exercises")).toBe(false);
  });
});
