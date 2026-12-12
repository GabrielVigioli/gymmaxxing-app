import { loadWorkoutContext } from "@/lib/workoutContext";
import { mockTable, signIn } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const row = {
  workout_id: "w-1",
  started_at: "2026-11-18T10:00:00Z",
  finished_at: "2026-11-18T10:30:00Z",
  session_exercises: [
    {
      session_sets: [
        { weight: 20, reps: 10, is_warmup: true },
        { weight: 40, reps: 10, is_warmup: false },
      ],
    },
  ],
};

test("sem internet usa o último contexto guardado", async () => {
  signIn();
  mockTable("workout_sessions", { data: [row] }, { error: { message: "offline" } });

  const online = await loadWorkoutContext("w-1");
  expect(online.previous).toEqual({ volume: 600, durationSeconds: 1800, totalSets: 1 });

  const offline = await loadWorkoutContext("w-1");
  expect(offline).toEqual(online);
});

test("treino livre (sem id) conta a semana, sem comparar com treino anterior", async () => {
  signIn();
  mockTable("workout_sessions", { data: [{ ...row, workout_id: null }] });

  const free = await loadWorkoutContext(null);
  expect(free.previous).toBeNull();
  expect(free.pastSessions).toHaveLength(1);
});
