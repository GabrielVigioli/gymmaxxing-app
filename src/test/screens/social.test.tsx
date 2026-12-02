import { Share } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { tr } from "@/i18n";
import Friends from "@/app/(tabs)/Friends";
import Challenge from "@/app/Challenge";
import FriendProfile from "@/app/FriendProfile";
import PersonalRecords from "@/app/PersonalRecords";
import { router, searchParams } from "@/test/routerMock";
import { mockTable, signIn, supabase } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-router", () => require("@/test/routerMock"));
jest.mock("@expo/vector-icons", () => require("@/test/iconsMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const t = tr();

// Respostas por nome de RPC; as não listadas devolvem lista vazia
const rpcs = (responses: Record<string, { data?: unknown; error?: { message: string } }>) =>
  supabase.rpc.mockImplementation(async (name: string) => ({
    data: null,
    error: null,
    ...(responses[name] ?? { data: [] }),
  }));

describe("Friends", () => {
  test("sem username pede para escolher um", async () => {
    signIn();
    mockTable("profiles", { data: { username: null } });
    await render(<Friends />);
    expect(await screen.findByText(t.social.chooseTitle)).toBeOnTheScreen();
    expect(screen.queryByText(t.social.invite.button)).toBeNull();
  });

  test("username inválido não chama o servidor; válido salva", async () => {
    signIn();
    mockTable("profiles", { data: { username: null } });
    await render(<Friends />);
    const input = await screen.findByPlaceholderText(t.social.placeholder);
    await fireEvent.changeText(input, "ab");
    await fireEvent.press(screen.getByText(t.social.save));
    expect(supabase.rpc).not.toHaveBeenCalledWith("set_username", expect.anything());

    rpcs({});
    await fireEvent.changeText(input, "ana_b");
    await fireEvent.press(screen.getByText(t.social.save));
    expect(supabase.rpc).toHaveBeenCalledWith("set_username", { p_username: "ana_b" });
  });

  test("com username mostra o convite com o link codificado", async () => {
    signIn();
    rpcs({});
    mockTable("profiles", { data: { username: "ana_b" } });
    const share = jest.spyOn(Share, "share").mockResolvedValue({ action: "sharedAction", activityType: undefined });
    await render(<Friends />);
    // O primeiro é o do cabeçalho (o gerenciador de amigos repete o botão)
    await fireEvent.press((await screen.findAllByText(t.social.invite.button))[0]);
    expect(share).toHaveBeenCalledWith({
      message: t.social.invite.message("https://gymmaxxing.vercel.app/i/ana_b"),
    });
  });

  test("erro ao carregar mostra o aviso e tenta de novo", async () => {
    signIn();
    mockTable("profiles", { error: { message: "offline" } }, { data: { username: null } });
    await render(<Friends />);
    expect(await screen.findByText(t.social.loadError)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.social.retry));
    expect(screen.queryByText(t.social.loadError)).toBeNull();
  });
});

describe("Challenge", () => {
  const scoreboard = (over: object = {}) => ({
    data: {
      id: "c1",
      name: "Novembro",
      metrics: ["workouts"],
      starts_at: "2026-11-01T00:00:00Z",
      ends_at: "2099-01-01T00:00:00Z",
      creator_username: "bia",
      my_status: "discover",
      is_creator: false,
      rows: [
        { user_id: "u2", username: "bia", scores: { workouts: 3 }, is_me: false },
        { user_id: "u1", username: null, scores: { workouts: 1 }, is_me: true },
      ],
      ...over,
    },
  });

  beforeEach(() => {
    searchParams.current = { id: "c1" };
  });

  test("desafio cheio: entrar mostra o erro traduzido", async () => {
    rpcs({ challenge_scoreboard: scoreboard(), join_challenge: { error: { message: "challenge_full" } } });
    await render(<Challenge />);
    await fireEvent.press(await screen.findByText(t.social.challenges.join));
    expect(supabase.rpc).toHaveBeenCalledWith("join_challenge", { p_id: "c1" });
    expect(await screen.findByText(t.social.challenges.errors.challenge_full)).toBeOnTheScreen();
  });

  test("convite: aceitar responde ao convite e recarrega", async () => {
    rpcs({ challenge_scoreboard: scoreboard({ my_status: "invited" }) });
    await render(<Challenge />);
    await fireEvent.press(await screen.findByText(t.social.accept));
    expect(supabase.rpc).toHaveBeenCalledWith("respond_challenge_invite", { p_id: "c1", p_accept: true });
    expect(supabase.rpc.mock.calls.filter(([name]) => name === "challenge_scoreboard")).toHaveLength(2);
  });

  test("sair do desafio volta para a tela anterior", async () => {
    rpcs({ challenge_scoreboard: scoreboard({ my_status: "joined" }) });
    await render(<Challenge />);
    await fireEvent.press(await screen.findByText(t.social.challenges.leave));
    expect(supabase.rpc).toHaveBeenCalledWith("leave_challenge", { p_id: "c1" });
    expect(router.back).toHaveBeenCalled();
  });

  test("criador exclui depois de confirmar", async () => {
    rpcs({ challenge_scoreboard: scoreboard({ my_status: "joined", is_creator: true }) });
    await render(<Challenge />);
    await fireEvent.press(await screen.findByText(t.social.challenges.deleteChallenge));
    expect(supabase.rpc).not.toHaveBeenCalledWith("delete_challenge", expect.anything());
    // O diálogo repete o rótulo; o último é o botão de confirmar
    await fireEvent.press(screen.getAllByText(t.social.challenges.deleteChallenge).at(-1)!);
    expect(supabase.rpc).toHaveBeenCalledWith("delete_challenge", { p_id: "c1" });
  });

  test("desafio inexistente mostra o erro", async () => {
    rpcs({ challenge_scoreboard: { error: { message: "not_found" } } });
    await render(<Challenge />);
    expect(await screen.findByText(t.social.challenges.errors.not_found)).toBeOnTheScreen();
  });
});

describe("FriendProfile", () => {
  beforeEach(() => {
    searchParams.current = { userId: "u2", username: "bia" };
  });

  test.each([
    ["private_profile", t.social.profilePrivate],
    ["not_friends", t.social.notFriends],
  ])("erro %p mostra o aviso", async (code, message) => {
    // Perfil privado/não amigo: o servidor recusa todas as RPCs do perfil
    const refused = { error: { message: code } };
    rpcs({ friend_sessions: refused, friend_workouts: refused, challenge_medals: refused, duel_record: refused });
    await render(<FriendProfile />);
    expect(await screen.findByText(message)).toBeOnTheScreen();
  });

  test("copiar o treino do amigo cria o treino e marca como copiado", async () => {
    signIn();
    rpcs({
      challenge_medals: { data: { first: 0, second: 0, third: 0 } },
      duel_record: { data: { wins: 0, losses: 0 } },
      friend_workouts: {
        data: [
          {
            id: "fw1",
            name: "Push",
            muscle_groups: ["Chest"],
            exercises: [{ name: "Dip", muscle_group: "Chest", target_sets: 3, target_reps: 8, rest_seconds: null }],
          },
        ],
      },
    });
    mockTable("workouts", { data: [] }, { data: { id: "copy" } });
    await render(<FriendProfile />);
    await fireEvent.press(await screen.findByText(t.social.copyWorkout));
    expect(await screen.findByText(t.social.copied)).toBeOnTheScreen();
  });
});

describe("PersonalRecords", () => {
  test("sem treinos mostra o vazio", async () => {
    mockTable("workout_sessions", { data: [] });
    await render(<PersonalRecords />);
    expect(await screen.findByText(t.progress.records.emptyTitle)).toBeOnTheScreen();
  });

  test("lista os recordes das sessões", async () => {
    mockTable("workout_sessions", {
      data: [
        {
          id: "s1",
          started_at: "2026-11-10T10:00:00Z",
          session_exercises: [{ name: "Bench Press", session_sets: [{ weight: 80, reps: 5 }] }],
        },
      ],
    });
    await render(<PersonalRecords />);
    expect((await screen.findAllByText("Bench Press")).length).toBeGreaterThan(0);
    expect(supabase.from).toHaveBeenCalledWith("workout_sessions");
  });

  test("erro: tocar recarrega", async () => {
    mockTable("workout_sessions", { error: { message: "offline" } }, { data: [] });
    await render(<PersonalRecords />);
    await fireEvent.press(await screen.findByText(t.progress.records.loadFailed));
    expect(await screen.findByText(t.progress.records.emptyTitle)).toBeOnTheScreen();
  });
});
