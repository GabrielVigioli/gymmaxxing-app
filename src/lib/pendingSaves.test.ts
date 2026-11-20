import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  dropPendingSaves,
  enqueuePendingSave,
  flushPendingSaves,
  listPendingSaves,
} from "@/lib/pendingSaves";
import { signIn, supabase } from "@/test/supabaseMock";
import { WorkoutSession } from "@/types/workoutSession";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const session = (id: string): WorkoutSession => ({
  id,
  workoutId: "w-1",
  startedAt: "2026-11-18T10:00:00.000Z",
  finishedAt: "2026-11-18T11:00:00.000Z",
  exercises: [],
});

const sentIds = () =>
  supabase.rpc.mock.calls.map(([, args]: any) => args.p_session_id);

beforeEach(() => AsyncStorage.clear());

describe("enqueuePendingSave", () => {
  test("sem conta não guarda e avisa que o treino não está seguro", async () => {
    expect(await enqueuePendingSave(session("s-1"), "Push")).toBe(false);
    expect(await AsyncStorage.getItem("pending-workout-saves")).toBeNull();
  });

  test("guarda na fila da conta atual", async () => {
    signIn("user-1");
    expect(await enqueuePendingSave(session("s-1"), "Push")).toBe(true);
    expect(await listPendingSaves("user-1")).toEqual([
      { userId: "user-1", session: session("s-1"), workoutName: "Push" },
    ]);
    expect(await listPendingSaves("user-2")).toEqual([]);
  });

  test("o mesmo treino duas vezes não duplica", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    expect(await enqueuePendingSave(session("s-1"), "Push")).toBe(true);
    expect(await listPendingSaves("user-1")).toHaveLength(1);
  });

  test("falha ao gravar no aparelho devolve false", async () => {
    signIn();
    jest.spyOn(AsyncStorage, "setItem").mockRejectedValueOnce(new Error("disk full"));
    expect(await enqueuePendingSave(session("s-1"), "Push")).toBe(false);
  });

  test("fila corrompida é tratada como vazia", async () => {
    signIn();
    await AsyncStorage.setItem("pending-workout-saves", "{lixo");
    expect(await listPendingSaves("user-1")).toEqual([]);
    expect(await enqueuePendingSave(session("s-1"), "Push")).toBe(true);
  });
});

describe("flushPendingSaves", () => {
  test("sem conta não envia nada", async () => {
    expect(await flushPendingSaves()).toBe(0);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  test("envia do mais antigo ao mais novo com o mesmo id de sessão e esvazia a fila", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    await enqueuePendingSave(session("s-2"), "Pull");

    expect(await flushPendingSaves()).toBe(2);
    expect(sentIds()).toEqual(["s-1", "s-2"]);
    expect(await AsyncStorage.getItem("pending-workout-saves")).toBeNull();
  });

  test("um treino recusado fica na fila e não trava os seguintes", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    await enqueuePendingSave(session("s-2"), "Pull");
    supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "recusado" } });

    expect(await flushPendingSaves()).toBe(1);
    expect(sentIds()).toEqual(["s-1", "s-2"]);
    expect((await listPendingSaves("user-1")).map((p) => p.session.id)).toEqual([
      "s-1",
    ]);
  });

  test("reenvio depois de falhar usa o mesmo id (o RPC ignora repetidos)", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "offline" } });
    await flushPendingSaves();
    await flushPendingSaves();
    expect(sentIds()).toEqual(["s-1", "s-1"]);
  });

  test("não envia treinos de outra conta", async () => {
    signIn("user-2");
    await enqueuePendingSave(session("s-other"), "Push");
    signIn("user-1");

    expect(await flushPendingSaves()).toBe(0);
    expect(await listPendingSaves("user-2")).toHaveLength(1);
  });

  test("treino que entra enquanto a fila é regravada não se perde", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    let late: Promise<boolean> = Promise.resolve(true);
    supabase.rpc.mockImplementationOnce(async () => {
      // Não espera: o enqueue corre junto com a regravação da fila no flush
      late = enqueuePendingSave(session("s-2"), "Pull");
      return { data: null, error: null };
    });

    await flushPendingSaves();
    await late;
    expect((await listPendingSaves("user-1")).map((p) => p.session.id)).toEqual([
      "s-2",
    ]);
  });

  test("treino que entra durante o envio não se perde", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    supabase.rpc.mockImplementationOnce(async () => {
      await enqueuePendingSave(session("s-2"), "Pull");
      return { data: null, error: null };
    });

    await flushPendingSaves();
    // s-2 entrou depois da leitura da fila; fica para o próximo envio
    expect(sentIds()).toEqual(["s-1"]);
    expect((await listPendingSaves("user-1")).map((p) => p.session.id)).toEqual([
      "s-2",
    ]);
  });

  test("duas chamadas ao mesmo tempo não enviam o treino duas vezes", async () => {
    signIn();
    await enqueuePendingSave(session("s-1"), "Push");
    const [a, b] = await Promise.all([flushPendingSaves(), flushPendingSaves()]);
    expect(a + b).toBe(1);
    expect(sentIds()).toEqual(["s-1"]);
  });
});

describe("dropPendingSaves", () => {
  test("remove só os treinos da conta apagada", async () => {
    signIn("user-1");
    await enqueuePendingSave(session("s-1"), "Push");
    signIn("user-2");
    await enqueuePendingSave(session("s-2"), "Pull");

    await dropPendingSaves("user-1");

    expect(await listPendingSaves("user-1")).toEqual([]);
    expect(await listPendingSaves("user-2")).toHaveLength(1);
  });
});
