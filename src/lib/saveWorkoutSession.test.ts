import {
  saveWorkoutSession,
  updateWorkoutSession,
} from "@/lib/saveWorkoutSession";
import { supabase } from "@/test/supabaseMock";
import { SetLog, WorkoutSession } from "@/types/workoutSession";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const set = (setNumber: number, over: Partial<SetLog> = {}): SetLog => ({
  id: `set-${setNumber}`,
  setNumber,
  weight: 60,
  reps: 10,
  rpe: 8,
  completedAt: "2026-11-18T10:05:00.000Z",
  ...over,
});

const session = (over: Partial<WorkoutSession> = {}): WorkoutSession => ({
  id: "s-1",
  workoutId: "w-1",
  startedAt: "2026-11-18T10:00:00.000Z",
  finishedAt: "2026-11-18T11:00:00.000Z",
  exercises: [
    {
      id: "e-1",
      exerciseId: "we-1",
      name: "Bench Press",
      muscleGroup: "Chest",
      targetSets: 3,
      targetReps: 10,
      targetWeight: 60,
      sets: [set(1), set(2, { rpe: null })],
      warmups: [set(1, { weight: 20, rpe: 5 })],
      notes: "  pegada fechada  ",
    },
  ],
  ...over,
});

const payload = () => supabase.rpc.mock.calls[0][1] as any;

test("chama o RPC transacional com o id fixo da sessão", async () => {
  expect(await saveWorkoutSession(session(), "Push")).toBe(true);
  expect(supabase.rpc).toHaveBeenCalledWith("save_workout_session", expect.anything());
  expect(payload()).toMatchObject({
    p_session_id: "s-1",
    p_workout_id: "w-1",
    p_workout_name: "Push",
    p_started_at: "2026-11-18T10:00:00.000Z",
    p_finished_at: "2026-11-18T11:00:00.000Z",
  });
});

test("aquecimentos vão primeiro, marcados e sem rpe", async () => {
  await saveWorkoutSession(session(), "Push");
  const sets = payload().p_exercises[0].sets;
  expect(sets.map((s: any) => [s.is_warmup, s.weight, s.rpe])).toEqual([
    [true, 20, null],
    [false, 60, 8],
    [false, 60, null],
  ]);
});

test("marca da série vai junto; ausente (rascunho antigo) vira null", async () => {
  const flagged = session();
  flagged.exercises[0].sets[0].flag = "cheat";
  await saveWorkoutSession(flagged, "Push");
  const sets = payload().p_exercises[0].sets;
  expect(sets.map((s: any) => s.flag)).toEqual([undefined, "cheat", null]);
});

test("exercício sem aquecimento (rascunho antigo) envia só as séries", async () => {
  const old = session();
  delete old.exercises[0].warmups;
  await saveWorkoutSession(old, "Push");
  expect(payload().p_exercises[0].sets).toHaveLength(2);
});

test("nota é aparada; vazia ou ausente vira null", async () => {
  await saveWorkoutSession(session(), "Push");
  expect(payload().p_exercises[0].notes).toBe("pegada fechada");

  supabase.rpc.mockClear();
  const blank = session();
  blank.exercises[0].notes = "   ";
  await saveWorkoutSession(blank, "Push");
  expect(payload().p_exercises[0].notes).toBeNull();

  supabase.rpc.mockClear();
  const none = session();
  delete none.exercises[0].notes;
  delete none.exercises[0].targetWeight;
  await saveWorkoutSession(none, "Push");
  expect(payload().p_exercises[0]).toMatchObject({ notes: null, target_weight: null });
});

test("sentimento e nota do treino vão só quando preenchidos", async () => {
  await saveWorkoutSession(session(), "Push");
  expect(payload()).not.toHaveProperty("p_feeling");
  expect(payload()).not.toHaveProperty("p_notes");

  supabase.rpc.mockClear();
  await saveWorkoutSession(session({ feeling: 2, notes: "  dormi 4h  " }), "Push");
  expect(payload()).toMatchObject({ p_feeling: 2, p_notes: "dormi 4h" });
});

test("treino livre vai com p_workout_id nulo", async () => {
  await saveWorkoutSession(session({ workoutId: null }), "Treino livre");
  expect(payload().p_workout_id).toBeNull();
});

test("exercício adicionado no meio do treino mantém workout_exercise_id vazio", async () => {
  const added = session();
  added.exercises[0].exerciseId = "";
  await saveWorkoutSession(added, "Push");
  expect(payload().p_exercises[0].workout_exercise_id).toBe("");
});

test("sem finishedAt usa a hora atual", async () => {
  jest.useFakeTimers({ now: new Date("2026-11-18T12:34:56.000Z") });
  try {
    await saveWorkoutSession(session({ finishedAt: undefined }), "Push");
    expect(payload().p_finished_at).toBe("2026-11-18T12:34:56.000Z");
  } finally {
    jest.useRealTimers();
  }
});

test("erro do RPC devolve false", async () => {
  supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "offline" } });
  expect(await saveWorkoutSession(session(), "Push")).toBe(false);
});

test("updateWorkoutSession repassa os exercícios e indica falha", async () => {
  expect(await updateWorkoutSession("s-1", [])).toBe(true);
  expect(supabase.rpc).toHaveBeenCalledWith("update_workout_session", {
    p_session_id: "s-1",
    p_exercises: [],
  });
  supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "x" } });
  expect(await updateWorkoutSession("s-1", [])).toBe(false);
});
