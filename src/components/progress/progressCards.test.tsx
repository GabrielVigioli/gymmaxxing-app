import { fireEvent, render, screen } from "@testing-library/react-native";
import { tr } from "@/i18n";
import BodyMeasurementsCard from "@/components/progress/BodyMeasurementsCard";
import BodyWeightCard from "@/components/progress/BodyWeightCard";
import CalendarPicker from "@/components/progress/CalendarPicker";
import CardioCard from "@/components/progress/CardioCard";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import WeeklyMuscleSets from "@/components/progress/WeeklyMuscleSets";
import WorkoutCalendar from "@/components/progress/WorkoutCalendar";
import WorkoutProgress from "@/components/progress/WorkoutProgress";
import { todayKey } from "@/lib/bodyWeight";
import { mockTable, queries, signIn } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-router", () => require("@/test/routerMock"));
jest.mock("@expo/vector-icons", () => require("@/test/iconsMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

const t = tr();

describe("CalendarPicker", () => {
  test("tocar num dia devolve a data AAAA-MM-DD", async () => {
    const onSelect = jest.fn();
    await render(<CalendarPicker value="2026-03-10" max="2026-03-20" onSelect={onSelect} />);
    expect(screen.getByText(`${t.dates.months[2]} 2026`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText("5"));
    expect(onSelect).toHaveBeenCalledWith("2026-03-05");
  });

  test("dias depois do máximo não podem ser escolhidos", async () => {
    const onSelect = jest.fn();
    await render(<CalendarPicker value="2026-03-10" max="2026-03-20" onSelect={onSelect} />);
    await fireEvent.press(screen.getByText("25"));
    expect(onSelect).not.toHaveBeenCalled();
  });

  test("não avança além do mês do máximo, mas volta", async () => {
    await render(<CalendarPicker value="2026-03-10" max="2026-03-20" onSelect={jest.fn()} />);
    await fireEvent.press(screen.getByTestId("icon-chevron-forward"));
    expect(screen.getByText(`${t.dates.months[2]} 2026`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("icon-chevron-back"));
    expect(screen.getByText(`${t.dates.months[1]} 2026`)).toBeOnTheScreen();
  });
});

describe("WorkoutCalendar", () => {
  const layout = () =>
    fireEvent(
      screen.container.queryAll((node) => typeof node.props.onLayout === "function")[0],
      "layout",
      { nativeEvent: { layout: { width: 280 } } },
    );

  test("dia treinado abre a sessão; mês conta os treinos", async () => {
    const onDayPress = jest.fn();
    const now = new Date();
    await render(<WorkoutCalendar sessions={[{ id: "s1", startedAt: now.toISOString() }]} onDayPress={onDayPress} />);
    await layout();
    expect(screen.getByText(t.common.workouts(1))).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(String(now.getDate())));
    expect(onDayPress).toHaveBeenCalledWith("s1");
  });

  test("dia com dois treinos lista os dois para escolher", async () => {
    const onDayPress = jest.fn();
    const now = new Date();
    const earlier = new Date(now);
    earlier.setHours(0, 5);
    await render(
      <WorkoutCalendar
        sessions={[
          { id: "s1", startedAt: earlier.toISOString(), workoutName: "Push" },
          { id: "s2", startedAt: now.toISOString(), workoutName: "Pull" },
        ]}
        onDayPress={onDayPress}
      />,
    );
    await layout();
    await fireEvent.press(screen.getByText(String(now.getDate())));
    expect(onDayPress).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText("Pull"));
    expect(onDayPress).toHaveBeenCalledWith("s2");
    expect(screen.getByText("Push")).toBeOnTheScreen();
  });

  test("dia sem treino não faz nada", async () => {
    const onDayPress = jest.fn();
    await render(<WorkoutCalendar sessions={[]} onDayPress={onDayPress} />);
    await layout();
    await fireEvent.press(screen.getByText("1"));
    expect(onDayPress).not.toHaveBeenCalled();
    expect(screen.getByText(t.common.workouts(0))).toBeOnTheScreen();
  });
});

test("WeeklyMuscleSets marca abaixo, na meta e acima da faixa 10–20", async () => {
  await render(
    <WeeklyMuscleSets
      muscles={[
        { group: "Chest", thisWeek: 4, lastWeek: 2 },
        { group: "Back", thisWeek: 15, lastWeek: 12 },
        { group: "Quads", thisWeek: 22.25, lastWeek: 20 },
      ]}
    />,
  );
  const m = t.progress.muscleSets;
  [m.below, m.onTarget, m.above].forEach((label) =>
    expect(screen.getByText(new RegExp(label))).toBeOnTheScreen(),
  );
  expect(screen.getByText("22.3")).toBeOnTheScreen();
});

describe("ExerciseProgressChart", () => {
  const points = [
    { sessionId: "a", date: "2026-11-01T12:00:00", value: 60 },
    { sessionId: "b", date: "2026-11-08T12:00:00", value: 62.5 },
  ];

  test("mostra o último valor e a diferença desde o primeiro", async () => {
    await render(<ExerciseProgressChart points={points} unit="kg" />);
    expect(screen.getByText("62.5 kg")).toBeOnTheScreen();
    expect(screen.getByText("+2.5 kg")).toBeOnTheScreen();
  });

  test("tocar na data abre a sessão do ponto", async () => {
    const onOpenSession = jest.fn();
    await render(
      <ExerciseProgressChart points={points} unit="kg" onOpenSession={onOpenSession} formatDate={() => "8 nov"} />,
    );
    // O primeiro "8 nov" é a data do ponto ativo; os outros, o eixo
    await fireEvent.press(screen.getAllByText(/8 nov/)[0]);
    expect(onOpenSession).toHaveBeenCalledWith("b");
  });
});

describe("BodyWeightCard", () => {
  const entries = [
    { id: "w1", date: "2026-11-01", weightKg: 82 },
    { id: "w2", date: "2026-11-08", weightKg: 81 },
  ];

  test("sem registros mostra o vazio", async () => {
    await render(<BodyWeightCard entries={[]} unitSystem="metric" onChanged={jest.fn()} />);
    expect(screen.getByText(t.progress.bodyWeight.empty)).toBeOnTheScreen();
  });

  test("registrar em libras salva em kg e avisa a tela", async () => {
    signIn();
    const onChanged = jest.fn();
    await render(<BodyWeightCard entries={[]} unitSystem="imperial" onChanged={onChanged} />);
    await fireEvent.press(screen.getByText(t.progress.bodyWeight.log));
    await fireEvent.changeText(screen.getByPlaceholderText("0"), "176,4");
    await fireEvent.press(screen.getByText(t.common.save));

    const [, [row]] = queries.find((q) => q.table === "body_weights")!.calls[0];
    expect((row as any).weight_kg).toBeCloseTo(80, 1);
    expect((row as any).measured_on).toBe(todayKey());
    expect(onChanged).toHaveBeenCalled();
  });

  test("falha ao salvar mostra o erro e mantém aberto", async () => {
    signIn();
    mockTable("body_weights", { error: { message: "offline" } });
    const onChanged = jest.fn();
    await render(<BodyWeightCard entries={[]} unitSystem="metric" onChanged={onChanged} />);
    await fireEvent.press(screen.getByText(t.progress.bodyWeight.log));
    await fireEvent.changeText(screen.getByPlaceholderText("0"), "80");
    await fireEvent.press(screen.getByText(t.common.save));
    expect(screen.getByText(t.progress.bodyWeight.saveFailed)).toBeOnTheScreen();
    expect(onChanged).not.toHaveBeenCalled();
  });

  test("apagar o mais recente volta o perfil para o peso anterior", async () => {
    signIn();
    const onChanged = jest.fn();
    await render(<BodyWeightCard entries={entries} unitSystem="metric" onChanged={onChanged} />);
    // Lista do mais novo ao mais velho: o primeiro lixo é o w2
    await fireEvent.press(screen.getAllByTestId("icon-trash-outline")[0]);

    expect(queries.map((q) => [q.table, q.calls[0][0]])).toEqual([
      ["body_weights", "delete"],
      ["profiles", "upsert"],
    ]);
    expect(queries[1].calls[0][1][0]).toEqual({ user_id: "user-1", weight_kg: 82 });
    expect(onChanged).toHaveBeenCalled();
  });
});

describe("CardioCard", () => {
  test("erro ao carregar oferece tentar de novo, que recarrega", async () => {
    mockTable("cardio_sessions", { error: { message: "offline" } }, { data: [] });
    await render(<CardioCard />);
    await fireEvent.press(await screen.findByText(t.common.tryAgain));
    expect(await screen.findByText(new RegExp(t.progress.cardio.empty))).toBeOnTheScreen();
  });

  test("lista os registros; apagar pede confirmação e apaga pelo id", async () => {
    mockTable("cardio_sessions", {
      data: [{ id: "c1", performed_on: todayKey(), kind: "run", duration_seconds: 1800, distance_m: 5000 }],
    });
    mockTable("cardio_sessions", {}, { data: [] }); // delete e recarga
    await render(<CardioCard />);
    expect(await screen.findByText(t.progress.cardio.kinds.run)).toBeOnTheScreen();
    await fireEvent.press(screen.getByLabelText(t.common.delete));
    await fireEvent.press(screen.getAllByText(t.common.delete).at(-1)!);
    expect(queries.find((q) => q.calls[0][0] === "delete")?.calls).toEqual([
      ["delete", []],
      ["eq", ["id", "c1"]],
    ]);
  });
});

describe("BodyMeasurementsCard", () => {
  test("sem medidas mostra o vazio", async () => {
    mockTable("body_measurements", { data: [] });
    await render(<BodyMeasurementsCard />);
    expect(await screen.findByText(t.progress.bodyMeasurements.empty)).toBeOnTheScreen();
  });

  test("erro ao carregar: tocar tenta de novo", async () => {
    mockTable("body_measurements", { error: { message: "offline" } }, { data: [] });
    await render(<BodyMeasurementsCard />);
    await fireEvent.press(await screen.findByText(t.progress.bodyMeasurements.loadFailed));
    expect(await screen.findByText(t.progress.bodyMeasurements.empty)).toBeOnTheScreen();
  });
});

describe("WorkoutProgress", () => {
  test("cada opção do seletor tem o próprio nome", async () => {
    const session = {
      id: "s1",
      startedAt: "2026-11-18T10:00:00Z",
      finishedAt: "2026-11-18T11:00:00Z",
      workoutId: "w1",
      workoutName: "Push",
      exercises: [],
    };
    await render(<WorkoutProgress sessions={[session]} unitSystem="metric" onOpenSession={jest.fn()} />);
    expect(screen.getByText(t.progress.byWorkout.volume)).toBeOnTheScreen();
    expect(screen.getByText(t.progress.byWorkout.duration)).toBeOnTheScreen();
  });
});
