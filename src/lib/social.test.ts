import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  copyFriendWorkout,
  fetchFriendFeed,
  fetchFriendSessions,
  fetchFriendWorkouts,
  fetchWeeklyLeaderboard,
  FriendWorkout,
  getMyUsername,
  isValidUsername,
  listFriendships,
  nudgeFriend,
  respondFriendRequest,
  savePendingInvite,
  sendFriendRequest,
  setUsername,
  takePendingInvite,
  toggleReaction,
} from "@/lib/social";
import { mockTable, queries, signIn, supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const rpcOk = (data: unknown) =>
  supabase.rpc.mockResolvedValueOnce({ data, error: null });
const rpcFail = (message: string) =>
  supabase.rpc.mockResolvedValueOnce({ data: null, error: { message } });

beforeEach(() => AsyncStorage.clear());

describe("isValidUsername", () => {
  test.each(["ana", "ana_bia_99", "a".repeat(20), "  ANA  "])("aceita %p", (name) => {
    expect(isValidUsername(name)).toBe(true);
  });

  test.each(["ab", "a".repeat(21), "ana bia", "ana-bia", "anã", ""])("recusa %p", (name) => {
    expect(isValidUsername(name)).toBe(false);
  });
});

describe("setUsername", () => {
  test("sucesso", async () => {
    expect(await setUsername("ana")).toEqual({ ok: true });
    expect(supabase.rpc).toHaveBeenCalledWith("set_username", { p_username: "ana" });
  });

  test.each([
    ["invalid_username", "invalid_username"],
    ["username_taken", "username_taken"],
    ["timeout", "unknown"],
  ])("erro %p do servidor vira %p", async (message, expected) => {
    rpcFail(message);
    expect(await setUsername("ana")).toEqual({ ok: false, error: expected });
  });
});

describe("getMyUsername", () => {
  test("sem conta devolve null sem consultar", async () => {
    expect(await getMyUsername()).toBeNull();
    expect(queries).toHaveLength(0);
  });

  test("perfil sem username devolve null; erro lança", async () => {
    signIn();
    mockTable("profiles", { data: { username: null } }, { error: { message: "boom" } });
    expect(await getMyUsername()).toBeNull();
    await expect(getMyUsername()).rejects.toEqual({ message: "boom" });
  });
});

describe("pedidos de amizade", () => {
  test("enviar: ok devolve o status do servidor", async () => {
    rpcOk("pending");
    expect(await sendFriendRequest("bia")).toEqual({ ok: true, status: "pending" });
  });

  test("enviar: usuário inexistente vira not_found; outro erro, unknown", async () => {
    rpcFail("not_found");
    expect(await sendFriendRequest("x")).toEqual({ ok: false, error: "not_found" });
    rpcFail("boom");
    expect(await sendFriendRequest("x")).toEqual({ ok: false, error: "unknown" });
  });

  test("responder devolve false no erro", async () => {
    expect(await respondFriendRequest("f1", true)).toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith("respond_friend_request", {
      p_id: "f1",
      p_accept: true,
    });
    rpcFail("boom");
    expect(await respondFriendRequest("f1", false)).toBe(false);
  });

  test("listFriendships mapeia e normaliza status/direção desconhecidos", async () => {
    rpcOk([
      { friendship_id: "f1", user_id: "u2", username: "bia", status: "accepted", direction: "outgoing", last_workout_at: null },
      { friendship_id: "f2", user_id: "u3", username: "caio", status: "weird", direction: "weird", last_workout_at: "2026-11-01" },
    ]);
    expect(await listFriendships()).toEqual([
      { id: "f1", userId: "u2", username: "bia", status: "accepted", direction: "outgoing", lastWorkoutAt: null },
      { id: "f2", userId: "u3", username: "caio", status: "pending", direction: "outgoing", lastWorkoutAt: "2026-11-01" },
    ]);
  });

  test("listFriendships lança o erro do RPC", async () => {
    rpcFail("boom");
    await expect(listFriendships()).rejects.toEqual({ message: "boom" });
  });
});

describe("treinos do amigo", () => {
  test.each(["private_profile", "not_friends"])("sessões: erro %p é repassado", async (code) => {
    rpcFail(code);
    expect(await fetchFriendSessions("u2")).toEqual({ ok: false, error: code });
  });

  test("sessões: muscle_group nulo vira '' e warmup_volume vira número", async () => {
    rpcOk([
      {
        id: "s1",
        workout_name: "Push",
        started_at: "a",
        finished_at: "b",
        exercises: [
          { name: "Bench Press", muscle_group: null, warmup_volume: "120", sets: [{ weight: 60, reps: 10 }] },
          { name: "Dip", muscle_group: "Chest", sets: [] },
        ],
      },
    ]);
    const result = await fetchFriendSessions("u2");
    expect(result).toEqual({
      ok: true,
      sessions: [
        {
          id: "s1",
          workoutName: "Push",
          startedAt: "a",
          finishedAt: "b",
          exercises: [
            { name: "Bench Press", muscleGroup: "", warmupVolume: 120, sets: [{ weight: 60, reps: 10 }] },
            { name: "Dip", muscleGroup: "Chest", warmupVolume: 0, sets: [] },
          ],
        },
      ],
    });
  });

  test("planos: erro desconhecido vira unknown; nome nulo vira 'Workout'", async () => {
    rpcFail("boom");
    expect(await fetchFriendWorkouts("u2")).toEqual({ ok: false, error: "unknown" });

    rpcOk([
      {
        id: "w1",
        name: null,
        muscle_groups: ["Chest"],
        exercises: [{ name: "Dip", muscle_group: "Chest", target_sets: 3, target_reps: 8, rest_seconds: null }],
      },
    ]);
    const result = await fetchFriendWorkouts("u2");
    expect(result.ok && result.workouts[0]).toEqual({
      id: "w1",
      name: "Workout",
      muscleGroups: ["Chest"],
      exercises: [{ name: "Dip", muscleGroup: "Chest", targetSets: 3, targetReps: 8, restSeconds: undefined }],
    });
  });

  test("copiar treino limita séries/reps às constraints do banco e vai para o fim da lista", async () => {
    signIn("user-1");
    mockTable("workouts", { data: [{ workout_exercises: [] }, { workout_exercises: [] }] }, { data: { id: "copy" } });
    const workout: FriendWorkout = {
      id: "w1",
      name: "Push",
      muscleGroups: ["Chest"],
      exercises: [
        { name: "Dip", muscleGroup: "Chest", targetSets: 0, targetReps: 5000 },
        { name: "Fly", muscleGroup: "Chest", targetSets: 150, targetReps: -1 },
      ],
    };

    expect(await copyFriendWorkout(workout)).toBe(true);
    const insert = queries.filter((q) => q.table === "workouts")[1].calls[0][1][0] as any;
    expect(insert.position).toBe(2);
    const exercises = queries.find((q) => q.table === "workout_exercises")!.calls[0][1][0] as any[];
    expect(exercises.map((e) => [e.target_sets, e.target_reps])).toEqual([
      [1, 999],
      [99, 1],
    ]);
  });

  test("copiar sem conta não grava", async () => {
    expect(await copyFriendWorkout({ id: "w", name: "x", muscleGroups: [], exercises: [] })).toBe(false);
    expect(queries).toHaveLength(0);
  });
});

describe("ranking e feed", () => {
  test("ranking envia a semana em ISO e converte volume para número", async () => {
    rpcOk([{ user_id: "u1", username: null, workouts: 3, volume: "12500.5", is_me: true }]);
    const weekStart = new Date("2026-11-16T05:00:00.000Z");
    expect(await fetchWeeklyLeaderboard(weekStart)).toEqual([
      { userId: "u1", username: null, workouts: 3, volume: 12500.5, isMe: true },
    ]);
    expect(supabase.rpc).toHaveBeenCalledWith("weekly_leaderboard", {
      p_week_start: "2026-11-16T05:00:00.000Z",
    });
  });

  test("feed mapeia treinos e medalhas com valores padrão", async () => {
    rpcOk([
      { type: "workout", id: "s1", owner_id: "u1", username: "ana", at: "t1", reactions: [], data: { name: "Push", volume: "1000", prs: [{ name: "Dip", weight: "40" }] } },
      { type: "medal", id: "c1", owner_id: "u2", username: null, at: "t2", reactions: [], data: { name: "Novembro" } },
    ]);
    const [workout, medal] = await fetchFriendFeed("cursor");
    expect(supabase.rpc).toHaveBeenCalledWith("friend_feed", { p_before: "cursor" });
    expect(workout).toMatchObject({ type: "workout", name: "Push", minutes: null, volume: 1000, prs: [{ name: "Dip", weight: 40 }] });
    expect(medal).toMatchObject({ type: "medal", place: 3, challengeName: "Novembro", ownerId: "u2" });
  });

  test("reação: devolve o estado do servidor ou null no erro", async () => {
    const item = { type: "workout", id: "s1", ownerId: "u1" } as any;
    rpcOk(true);
    expect(await toggleReaction(item, "fire")).toBe(true);
    expect(supabase.rpc).toHaveBeenCalledWith("toggle_reaction", {
      p_owner: "u1",
      p_type: "workout",
      p_event: "s1",
      p_emoji: "fire",
    });
    rpcFail("boom");
    expect(await toggleReaction(item, "fire")).toBeNull();
  });

  test("cutucar: enviado, já cutucado hoje, ou falha", async () => {
    rpcOk(true);
    expect(await nudgeFriend("u2")).toBe("sent");
    rpcOk(false);
    expect(await nudgeFriend("u2")).toBe("already");
    rpcFail("boom");
    expect(await nudgeFriend("u2")).toBe("failed");
  });
});

describe("convite pendente", () => {
  test("é lido uma vez só", async () => {
    await savePendingInvite("bia");
    expect(await takePendingInvite()).toBe("bia");
    expect(await takePendingInvite()).toBeNull();
  });

  test("erro do armazenamento devolve null", async () => {
    jest.spyOn(AsyncStorage, "getItem").mockRejectedValueOnce(new Error("x"));
    expect(await takePendingInvite()).toBeNull();
  });
});
