import AsyncStorage from "@react-native-async-storage/async-storage";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { tr } from "@/i18n";
import ChallengeMedalsCard from "@/components/profile/ChallengeMedalsCard";
import MuscleMap from "@/components/profile/MuscleMap";
import StrengthLevelRow from "@/components/profile/StrengthLevelRow";
import WeeklyGoalCard from "@/components/profile/WeeklyGoalCard";
import { refreshReminders } from "@/lib/weeklyGoal";
import { strengthLevelName } from "@/utils/strengthLevels";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-notifications", () => ({}));
// Lembretes agendam notificações do sistema; aqui só importa que foram refeitos
jest.mock("@/lib/weeklyGoal", () => ({
  ...jest.requireActual("@/lib/weeklyGoal"),
  refreshReminders: jest.fn(async () => {}),
}));

const t = tr();

describe("ChallengeMedalsCard", () => {
  test("sem dados não renderiza nada", async () => {
    await render(<ChallengeMedalsCard medals={null} />);
    expect(screen.queryByText(t.social.challenges.medalsTitle)).toBeNull();
  });

  test("perfil de amigo sem medalhas some (hideEmpty)", async () => {
    await render(<ChallengeMedalsCard medals={{ first: 0, second: 0, third: 0 }} hideEmpty />);
    expect(screen.queryByText(t.social.challenges.medalsTitle)).toBeNull();
  });

  test("vazio com dica mostra o incentivo", async () => {
    await render(<ChallengeMedalsCard medals={{ first: 0, second: 0, third: 0 }} showEmptyHint />);
    expect(screen.getByText(t.social.challenges.medalsEmpty)).toBeOnTheScreen();
  });

  test("mostra a contagem de cada lugar", async () => {
    await render(<ChallengeMedalsCard medals={{ first: 3, second: 1, third: 7 }} showEmptyHint />);
    ["3", "1", "7"].forEach((n) => expect(screen.getByText(n)).toBeOnTheScreen());
    expect(screen.queryByText(t.social.challenges.medalsEmpty)).toBeNull();
  });
});

describe("MuscleMap", () => {
  const props = { intensityByGroup: {}, colors: ["#111", "#222"], legend: { low: "pouco", high: "muito" }, emptyText: "Nada ainda" };

  test("sem linhas mostra o texto vazio", async () => {
    await render(<MuscleMap {...props} rows={[]} />);
    expect(screen.getByText("Nada ainda")).toBeOnTheScreen();
  });

  test("mostra cada músculo e o detalhe", async () => {
    await render(
      <MuscleMap {...props} rows={[{ group: "Peito", detail: "12 séries", fraction: 1.5, color: "#0f0" }]} />,
    );
    expect(screen.getByText("Peito")).toBeOnTheScreen();
    expect(screen.queryByText("Nada ainda")).toBeNull();
  });
});

describe("StrengthLevelRow", () => {
  test("mostra o nível e quanto falta para o próximo", async () => {
    await render(
      <StrengthLevelRow
        lift="Bench Press"
        unitSystem="metric"
        result={{ levelIndex: 1, oneRepMax: 80, bodyweightRatio: 1, progressInLevel: 0.5, nextLevelWeight: 100 }}
      />,
    );
    expect(screen.getByText(strengthLevelName(1))).toBeOnTheScreen();
    expect(screen.queryByText(t.profile.strength.top)).toBeNull();
  });

  test("no último nível mostra 'topo'", async () => {
    await render(
      <StrengthLevelRow
        lift="Squat"
        unitSystem="imperial"
        result={{ levelIndex: 5, oneRepMax: 200, bodyweightRatio: 2.5, progressInLevel: 1, nextLevelWeight: null }}
      />,
    );
    expect(screen.getByText(t.profile.strength.top)).toBeOnTheScreen();
  });
});

describe("WeeklyGoalCard", () => {
  const text = t.profile.goal;
  const saved = async () => JSON.parse((await AsyncStorage.getItem("weekly-goal"))!);

  beforeEach(() => AsyncStorage.clear());

  test("sem meta mostra 'desligado' e esconde o lembrete", async () => {
    await AsyncStorage.setItem("weekly-goal", JSON.stringify({ perWeek: 0 }));
    await render(<WeeklyGoalCard />);
    expect(await screen.findByText(text.off)).toBeOnTheScreen();
    expect(screen.queryByText(text.reminder)).toBeNull();
  });

  test("+ aumenta a meta, salva e refaz os lembretes", async () => {
    await AsyncStorage.setItem("weekly-goal", JSON.stringify({ perWeek: 3 }));
    await render(<WeeklyGoalCard />);
    await screen.findByText("3");
    await fireEvent.press(screen.getByLabelText(text.more));
    expect(screen.getByText("4")).toBeOnTheScreen();
    expect((await saved()).perWeek).toBe(4);
    expect(refreshReminders).toHaveBeenCalled();
  });

  test("meta máxima não passa de 7", async () => {
    await AsyncStorage.setItem("weekly-goal", JSON.stringify({ perWeek: 7 }));
    await render(<WeeklyGoalCard />);
    await screen.findByText("7");
    await fireEvent.press(screen.getByLabelText(text.more));
    expect((await saved()).perWeek).toBe(7);
  });

  test("hora do lembrete dá a volta na meia-noite", async () => {
    await AsyncStorage.setItem(
      "weekly-goal",
      JSON.stringify({ perWeek: 3, reminder: true, hour: 0, minute: 0 }),
    );
    await render(<WeeklyGoalCard />);
    await screen.findByText(/00.*00/);
    await fireEvent.press(screen.getByLabelText(text.earlier));
    expect(await saved()).toMatchObject({ hour: 23, minute: 30 });
  });
});
