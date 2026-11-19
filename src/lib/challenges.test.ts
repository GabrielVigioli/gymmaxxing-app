import {
  createChallenge,
  fetchChallengeMedals,
  fetchChallengeScoreboard,
  fetchDuelRecord,
  joinChallenge,
  listChallenges,
} from "@/lib/challenges";
import { supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const rpcOk = (data: unknown) =>
  supabase.rpc.mockResolvedValueOnce({ data, error: null });
const rpcFail = (message: string) =>
  supabase.rpc.mockResolvedValueOnce({ data: null, error: { message } });

const row = (over: object = {}) => ({
  id: "c1",
  name: "Novembro",
  metrics: ["volume", "bogus", "workouts"],
  starts_at: "a",
  ends_at: "b",
  creator_username: "ana",
  my_status: "joined",
  ...over,
});

describe("listChallenges", () => {
  test("métricas em ordem canônica, sem valores desconhecidos; participantes numéricos", async () => {
    rpcOk([row({ participants: "4" })]);
    expect(await listChallenges()).toEqual([
      {
        id: "c1",
        name: "Novembro",
        metrics: ["workouts", "volume"],
        startsAt: "a",
        endsAt: "b",
        creatorUsername: "ana",
        myStatus: "joined",
        participants: 4,
      },
    ]);
  });

  test.each([
    ["invited", "invited"],
    ["joined", "joined"],
    ["anything", "discover"],
  ])("status %p vira %p", async (status, expected) => {
    rpcOk([row({ my_status: status, participants: 1 })]);
    expect((await listChallenges())[0].myStatus).toBe(expected);
  });

  test("erro lança", async () => {
    rpcFail("boom");
    await expect(listChallenges()).rejects.toEqual({ message: "boom" });
  });
});

describe("erros do servidor", () => {
  test.each([
    "invalid_name",
    "too_many_challenges",
    "challenge_full",
    "challenge_ended",
    "not_friends",
    "not_found",
  ])("código %p é reconhecido na mensagem", async (code) => {
    rpcFail(`ERROR: ${code} (P0001)`);
    expect(await joinChallenge("c1")).toEqual({ ok: false, error: code });
  });

  test("mensagem sem código vira unknown", async () => {
    rpcFail("network");
    expect(await joinChallenge("c1")).toEqual({ ok: false, error: "unknown" });
  });
});

test("createChallenge envia os parâmetros e devolve o id", async () => {
  rpcOk("new-id");
  const input = { name: "Nov", metrics: ["prs" as const], days: 7 as const, invitees: ["u2"] };
  expect(await createChallenge(input)).toEqual({ ok: true, id: "new-id" });
  expect(supabase.rpc).toHaveBeenCalledWith("create_challenge", {
    p_name: "Nov",
    p_metrics: ["prs"],
    p_days: 7,
    p_invitees: ["u2"],
  });
});

test("placar: só métricas conhecidas, valores numéricos, is_creator estrito", async () => {
  rpcOk({
    ...row(),
    is_creator: "yes",
    rows: [
      { user_id: "u1", username: "ana", scores: { volume: "1500", workouts: 3, bogus: 9 }, is_me: true },
    ],
  });
  const result = await fetchChallengeScoreboard("c1");
  expect(result.ok && result.challenge).toMatchObject({
    isCreator: false,
    rows: [{ userId: "u1", username: "ana", scores: { workouts: 3, volume: 1500 }, isMe: true }],
  });
  expect(result.ok && Object.keys(result.challenge.rows[0].scores)).toEqual(["workouts", "volume"]);
});

test("medalhas e duelo convertem para número; erro devolve null", async () => {
  rpcOk({ first: "2", second: 0, third: "1" });
  expect(await fetchChallengeMedals("u1")).toEqual({ first: 2, second: 0, third: 1 });
  rpcFail("private_profile");
  expect(await fetchChallengeMedals("u1")).toBeNull();

  rpcOk({ wins: "3", losses: 1 });
  expect(await fetchDuelRecord("u2")).toEqual({ wins: 3, losses: 1 });
  rpcFail("boom");
  expect(await fetchDuelRecord("u2")).toBeNull();
});
