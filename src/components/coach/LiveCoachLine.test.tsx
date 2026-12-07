import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import LiveCoachLine from "@/components/coach/LiveCoachLine";
import SessionCoachCard from "@/components/coach/SessionCoachCard";
import { tr } from "@/i18n";
import { clearActiveWorkout, loadLiveCoach } from "@/lib/activeWorkout";
import { askLiveCoach, loadSessionReview, requestLiveTip } from "@/lib/sessionCoach";
import { ExerciseSession } from "@/types/workoutSession";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("@/lib/sessionCoach", () => ({
  coachEnabled: jest.fn(() => Promise.resolve(true)),
  liveChatEnabled: jest.fn(() => true),
  requestLiveTip: jest.fn(),
  askLiveCoach: jest.fn(),
  loadSessionReview: jest.fn(),
  requestSessionReview: jest.fn(),
}));

const t = tr().aiReview.coach.live;
const tipMock = requestLiveTip as jest.Mock;
const askMock = askLiveCoach as jest.Mock;

const exercise = (over: Partial<ExerciseSession> = {}): ExerciseSession => ({
  id: "ex-1",
  exerciseId: "w-1",
  name: "Bench Press",
  muscleGroup: "Chest",
  targetSets: 3,
  targetReps: 8,
  sets: [],
  notes: "pegada fechada",
  ...over,
});

const props = (over: object = {}) => ({
  sessionId: "session-1",
  workoutName: "Push A",
  exercise: exercise(),
  suggestion: null,
  weight: 80,
  reps: 8,
  load: (kg: number) => `${kg} kg`,
  onUse: jest.fn(),
  ...over,
});

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
});

describe("LiveCoachLine", () => {
  test("não pede nada sozinho; só ao tocar em perguntar", async () => {
    tipMock.mockResolvedValue({ call: "up", line: "Suba para 82,5", nextKg: 82.5, nextReps: 8 });
    await render(<LiveCoachLine {...props()} />);
    await screen.findByText(t.ask);
    expect(tipMock).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByText(t.ask));
    expect(await screen.findByText("Suba para 82,5")).toBeOnTheScreen();
    expect(tipMock).toHaveBeenCalledTimes(1);
    // Nota de hoje vai junto
    expect(tipMock.mock.calls[0][0].notes).toBe("pegada fechada");
    // O mesmo toque abriu o chat, sem outro botão
    expect(screen.getByLabelText(t.placeholder)).toBeOnTheScreen();
    // Dica em dia: tocar de novo fecha o chat e não pede outra
    await fireEvent.press(screen.getByText(t.ask));
    expect(screen.queryByLabelText(t.placeholder)).toBeNull();
    expect(tipMock).toHaveBeenCalledTimes(1);
  });

  test("dica e chat continuam depois de sair e voltar; somem ao terminar o treino", async () => {
    tipMock.mockResolvedValue({ call: "hold", line: "Mantenha 80", nextKg: 80, nextReps: 8 });
    askMock.mockResolvedValue({ answer: "Use a pegada fechada." });

    const first = await render(<LiveCoachLine {...props()} />);
    await fireEvent.press(await screen.findByText(t.ask));
    await screen.findByText("Mantenha 80");
    await fireEvent.changeText(screen.getByLabelText(t.placeholder), "Qual pegada?");
    await fireEvent.press(screen.getByLabelText(t.send));
    await screen.findByText("Use a pegada fechada.");
    expect(askMock).toHaveBeenCalledWith(expect.anything(), [], "Qual pegada?");
    await act(() => first.unmount());

    // Volta ao exercício: nada pedido de novo, tudo na tela
    await render(<LiveCoachLine {...props()} />);
    expect(await screen.findByText("Mantenha 80")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(`${t.ask} (1)`));
    expect(screen.getByText("Qual pegada?")).toBeOnTheScreen();
    expect(tipMock).toHaveBeenCalledTimes(1);

    // Segunda pergunta manda a conversa anterior
    askMock.mockResolvedValue({ answer: "Pare se doer." });
    await fireEvent.changeText(screen.getByLabelText(t.placeholder), "E se doer?");
    await fireEvent.press(screen.getByLabelText(t.send));
    await screen.findByText("Pare se doer.");
    expect(askMock).toHaveBeenLastCalledWith(
      expect.anything(),
      [
        { role: "user", content: "Qual pegada?" },
        { role: "assistant", content: "Use a pegada fechada." },
      ],
      "E se doer?",
    );

    await clearActiveWorkout();
    expect(await loadLiveCoach("session-1")).toEqual({});
  });

  test("outro treino não vê o coach do anterior", async () => {
    tipMock.mockResolvedValue({ call: "hold", line: "Mantenha 80", nextKg: 80, nextReps: 8 });
    const first = await render(<LiveCoachLine {...props()} />);
    await fireEvent.press(await screen.findByText(t.ask));
    await screen.findByText("Mantenha 80");
    await act(() => first.unmount());

    await render(<LiveCoachLine {...props({ sessionId: "session-2" })} />);
    await screen.findByText(t.ask);
    expect(screen.queryByText("Mantenha 80")).toBeNull();
  });

  test("depois de outra série a dica fica velha: sem botão de usar, pode pedir de novo", async () => {
    tipMock.mockResolvedValue({ call: "up", line: "Suba para 82,5", nextKg: 82.5, nextReps: 8 });
    const view = await render(<LiveCoachLine {...props()} />);
    await fireEvent.press(await screen.findByText(t.ask));
    expect(await screen.findByText("82.5 kg × 8")).toBeOnTheScreen();

    const set = { id: "s1", setNumber: 1, weight: 82.5, reps: 6, rpe: 10, completedAt: "" };
    await view.rerender(<LiveCoachLine {...props({ exercise: exercise({ sets: [set] }) })} />);
    expect(screen.getByText("Suba para 82,5")).toBeOnTheScreen();
    expect(screen.queryByText("82.5 kg × 8")).toBeNull();
    // Com a dica velha o botão do coach pediria outra: esconder fecha sem pedir
    await fireEvent.press(screen.getByLabelText(t.hide));
    expect(screen.queryByLabelText(t.placeholder)).toBeNull();
    expect(screen.getByText(t.ask)).toBeOnTheScreen();
    expect(tipMock).toHaveBeenCalledTimes(1);
  });

  test("limite diário do chat mostra o aviso", async () => {
    askMock.mockResolvedValue({ error: "rate_limited" });
    tipMock.mockResolvedValue({ call: "hold", line: "Mantenha 80", nextKg: 80, nextReps: 8 });
    await render(<LiveCoachLine {...props()} />);
    await fireEvent.press(await screen.findByText(t.ask));
    await screen.findByText("Mantenha 80");
    await fireEvent.changeText(screen.getByLabelText(t.placeholder), "Oi?");
    await fireEvent.press(screen.getByLabelText(t.send));
    expect(await screen.findByText(t.limit)).toBeOnTheScreen();
  });
});

describe("SessionCoachCard", () => {
  const review = (score: number | null) => ({
    verdict: "good",
    score,
    headline: "Supino subiu 2,5 kg",
    exercises: [],
    focus: "",
  });

  test("mostra a nota de 0 a 10", async () => {
    (loadSessionReview as jest.Mock).mockResolvedValue(review(0));
    await render(<SessionCoachCard sessionId="s-1" />);
    expect(await screen.findByLabelText(`${tr().aiReview.coach.score} 0/10`)).toBeOnTheScreen();
  });

  test("avaliação antiga sem nota não mostra nota", async () => {
    (loadSessionReview as jest.Mock).mockResolvedValue(review(null));
    await render(<SessionCoachCard sessionId="s-1" />);
    await screen.findByText("Supino subiu 2,5 kg");
    expect(screen.queryByText("/10")).toBeNull();
  });
});
