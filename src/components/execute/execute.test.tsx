import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { tr } from "@/i18n";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import FinishWorkoutSheet from "@/components/execute/FinishWorkoutSheet";
import RestTimer from "@/components/execute/RestTimer";
import SetEffortPicker from "@/components/execute/SetEffortPicker";
import SetStepper from "@/components/execute/SetStepper";
import SwapExerciseSheet from "@/components/execute/SwapExerciseSheet";
import WorkoutLoadIssue from "@/components/execute/WorkoutLoadIssue";
import ExerciseGuideSheet from "@/components/execute/ExerciseGuideSheet";
import ExerciseListSheet from "@/components/execute/ExerciseListSheet";
import WorkoutSummary from "@/components/execute/WorkoutSummary";
import { ExerciseSession } from "@/types/workoutSession";
import { mockTable } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));

const t = tr();

describe("ConfirmDialog", () => {
  const props = () => ({
    visible: true,
    title: "Apagar?",
    message: "Sem volta",
    confirmLabel: "Apagar",
    cancelLabel: "Cancelar",
    onConfirm: jest.fn(),
    onCancel: jest.fn(),
  });

  test("confirmar e cancelar chamam o callback certo", async () => {
    const p = props();
    await render(<ConfirmDialog {...p} />);
    expect(screen.getByText("Sem volta")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText("Apagar"));
    expect(p.onConfirm).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByText("Cancelar"));
    expect(p.onCancel).toHaveBeenCalledTimes(1);
  });
});

describe("FinishWorkoutSheet", () => {
  const props = (over: object = {}) => ({
    visible: true,
    durationSeconds: 3600,
    totalSets: 12,
    totalVolume: 5000,
    remainingSets: 0,
    saving: false,
    saveFailed: false,
    feeling: null,
    onFeeling: jest.fn(),
    notes: "",
    onNotes: jest.fn(),
    onFinish: jest.fn(),
    onKeepGoing: jest.fn(),
    onDiscard: jest.fn(),
    ...over,
  });

  test("tudo feito: título de concluído e botão de terminar", async () => {
    const p = props();
    await render(<FinishWorkoutSheet {...p} />);
    expect(screen.getByText(t.execute.finishSheet.doneTitle)).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.execute.finishWorkout));
    expect(p.onFinish).toHaveBeenCalled();
  });

  test("séries faltando avisa quantas", async () => {
    await render(<FinishWorkoutSheet {...props({ remainingSets: 3 })} />);
    expect(screen.getByText(t.execute.finishSheet.earlyTitle)).toBeOnTheScreen();
    expect(screen.getByText(t.execute.finishSheet.earlyText(3))).toBeOnTheScreen();
  });

  test("falha ao salvar mostra o erro e 'tentar de novo'", async () => {
    await render(<FinishWorkoutSheet {...props({ saveFailed: true })} />);
    expect(screen.getByText(t.execute.finishSheet.saveFailed)).toBeOnTheScreen();
    expect(screen.getByText(t.common.tryAgain)).toBeOnTheScreen();
  });

  test("sentimento do dia: toca marca, toca de novo desmarca", async () => {
    const p = props();
    const { rerender } = await render(<FinishWorkoutSheet {...p} />);
    const tired = t.execute.finishSheet.feeling.labels[2];
    await fireEvent.press(screen.getByLabelText(tired));
    expect(p.onFeeling).toHaveBeenLastCalledWith(2);
    await rerender(<FinishWorkoutSheet {...p} feeling={2} />);
    await fireEvent.press(screen.getByLabelText(tired));
    expect(p.onFeeling).toHaveBeenLastCalledWith(null);
  });

  test("treino livre pede nome e opção de salvar como treino", async () => {
    const free = {
      name: "Pernas",
      onName: jest.fn(),
      saveTemplate: false,
      onSaveTemplate: jest.fn(),
    };
    await render(<FinishWorkoutSheet {...props({ free })} />);
    expect(screen.getByDisplayValue("Pernas")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.execute.finishSheet.free.saveTemplate));
    expect(free.onSaveTemplate).toHaveBeenCalledWith(true);
  });

  test("treino montado não mostra nome nem salvar como treino", async () => {
    await render(<FinishWorkoutSheet {...props()} />);
    expect(
      screen.queryByText(t.execute.finishSheet.free.saveTemplate),
    ).not.toBeOnTheScreen();
  });

  test("salvando não deixa tocar de novo em terminar", async () => {
    const p = props({ saving: true });
    await render(<FinishWorkoutSheet {...p} />);
    await fireEvent.press(screen.getByText(t.common.saving));
    expect(p.onFinish).not.toHaveBeenCalled();
  });
});

test("RestTimer mostra o tempo e pular chama onSkip", async () => {
  const onSkip = jest.fn();
  await render(
    <RestTimer
      secondsLeft={75}
      totalSeconds={90}
      onSubtract={jest.fn()}
      onAdd={jest.fn()}
      onSkip={onSkip}
      nextLabel="Squat"
      height={120}
    />,
  );
  expect(screen.getByText("1:15")).toBeOnTheScreen();
  expect(screen.getByText("Squat")).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(t.execute.rest.skip));
  expect(onSkip).toHaveBeenCalled();
});

describe("SetEffortPicker", () => {
  const label = (rpe: 6 | 8 | 9 | 10) => t.execute.effortPrompt.labels[rpe];

  test("tocar numa opção marca o rpe dela", async () => {
    const onChange = jest.fn();
    await render(<SetEffortPicker rpe={null} onChange={onChange} />);
    await fireEvent.press(screen.getByText(label(9)));
    expect(onChange).toHaveBeenCalledWith(9);
  });

  test("tocar de novo na marcada desmarca", async () => {
    const onChange = jest.fn();
    await render(<SetEffortPicker rpe={8} onChange={onChange} />);
    await fireEvent.press(screen.getByText(label(8)));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

describe("SetStepper", () => {
  test("mostra valor e unidade; − e + chamam os callbacks", async () => {
    const onIncrease = jest.fn();
    const onDecrease = jest.fn();
    await render(
      <SetStepper label="Carga" value={62.5} unit="kg" onIncrease={onIncrease} onDecrease={onDecrease} />,
    );
    expect(screen.getByText("62.5")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText("−"));
    await fireEvent.press(screen.getByText("+"));
    expect(onDecrease).toHaveBeenCalledTimes(1);
    expect(onIncrease).toHaveBeenCalledTimes(1);
  });

  test("segurar repete a ação até soltar", async () => {
    jest.useFakeTimers();
    try {
      const onIncrease = jest.fn();
      await render(
        <SetStepper label="Reps" value={10} unit="reps" onIncrease={onIncrease} onDecrease={jest.fn()} />,
      );
      const plus = screen.getByText("+");
      await fireEvent(plus, "longPress");
      jest.advanceTimersByTime(1000);
      await fireEvent(plus, "pressOut");
      const count = onIncrease.mock.calls.length;
      expect(count).toBeGreaterThan(3);
      jest.advanceTimersByTime(1000);
      expect(onIncrease).toHaveBeenCalledTimes(count);
    } finally {
      jest.useRealTimers();
    }
  });
});

describe("SwapExerciseSheet", () => {
  test("lista vazia mostra o aviso", async () => {
    await render(
      <SwapExerciseSheet visible muscleGroup="Chest" candidates={[]} onPick={jest.fn()} onClose={jest.fn()} />,
    );
    expect(screen.getByText(t.execute.swap.empty)).toBeOnTheScreen();
  });

  test("escolher um candidato chama onPick com ele", async () => {
    const onPick = jest.fn();
    const dip = { id: "dip", name: "Dip", muscleGroup: "Chest", equipment: "bodyweight" as const };
    await render(
      <SwapExerciseSheet visible muscleGroup="Chest" candidates={[dip]} onPick={onPick} onClose={jest.fn()} />,
    );
    await fireEvent.press(screen.getByText("Dip"));
    expect(onPick).toHaveBeenCalledWith(dip);
  });
});

describe("WorkoutLoadIssue", () => {
  test("sem ação principal mostra só voltar", async () => {
    const onSecondary = jest.fn();
    await render(
      <WorkoutLoadIssue title="Erro" message="Sem rede" secondaryLabel="Voltar" onSecondary={onSecondary} />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
    await fireEvent.press(screen.getByText("Voltar"));
    expect(onSecondary).toHaveBeenCalled();
  });

  test("com ação principal, tentar de novo chama onPrimary", async () => {
    const onPrimary = jest.fn();
    await render(
      <WorkoutLoadIssue
        title="Erro"
        message="Sem rede"
        primaryLabel="Tentar"
        onPrimary={onPrimary}
        secondaryLabel="Voltar"
        onSecondary={jest.fn()}
      />,
    );
    await fireEvent.press(screen.getByText("Tentar"));
    expect(onPrimary).toHaveBeenCalled();
  });
});

describe("ExerciseGuideSheet", () => {
  test("sem guia mostra 'em breve'", async () => {
    await render(
      <ExerciseGuideSheet visible onClose={jest.fn()} name="Bench Press" muscleGroup="Chest" guide={null} />,
    );
    expect(screen.getByText(t.execute.guide.comingSoon)).toBeOnTheScreen();
  });

  test("com guia mostra os passos e 'entendi' fecha", async () => {
    const onClose = jest.fn();
    await render(
      <ExerciseGuideSheet
        visible
        onClose={onClose}
        name="Bench Press"
        muscleGroup="Chest"
        guide={{ setup: ["Deite no banco"], movement: ["Desça a barra"], mistakes: ["Quicar"] }}
      />,
    );
    expect(screen.getByText("Desça a barra")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.execute.guide.gotIt));
    expect(onClose).toHaveBeenCalled();
  });
});

const exercise = (over: Partial<ExerciseSession> = {}): ExerciseSession => ({
  id: "e-1",
  exerciseId: "we-1",
  name: "Bench Press",
  muscleGroup: "Chest",
  targetSets: 2,
  targetReps: 10,
  sets: [
    { id: "s1", setNumber: 1, weight: 60, reps: 10, rpe: 8, completedAt: "2026-11-18T10:00:00Z" },
    { id: "s2", setNumber: 2, weight: 60, reps: 10, rpe: null, completedAt: "2026-11-18T10:03:00Z" },
  ],
  ...over,
});

test("ExerciseListSheet renderiza a lista do treino", async () => {
  mockTable("custom_exercises", { data: [] });
  await render(
    <ExerciseListSheet
      visible
      exercises={[exercise()]}
      currentIndex={0}
      onSelect={jest.fn()}
      onReorder={jest.fn()}
      onAdd={jest.fn()}
      onClose={jest.fn()}
    />,
  );
  expect(screen.getByText(t.execute.list.title)).toBeOnTheScreen();
});

describe("WorkoutSummary", () => {
  // O volume sobe animado (requestAnimationFrame): relógio falso e animação
  // terminada dentro do act
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());
  const settle = () => act(async () => jest.advanceTimersByTime(3000));

  const props = (over: object = {}) => ({
    workoutName: "Push",
    durationSeconds: 3000,
    totalSets: 2,
    totalVolume: 1200,
    exercises: [exercise()],
    personalRecords: [],
    previous: null,
    week: { workoutsThisWeek: 2, streak: 1, bestStreak: 3, totalVolume: 5000 },
    sessionId: "s1",
    onDone: jest.fn(),
    ...over,
  });

  test("primeira vez: sem comparação; 'concluído' chama onDone", async () => {
    const p = props();
    await render(<WorkoutSummary {...p} />);
    await settle();
    expect(screen.getByText(t.execute.summary.complete("Push"))).toBeOnTheScreen();
    expect(screen.getByText(t.execute.summary.firstTime("Push"))).toBeOnTheScreen();
    await fireEvent.press(screen.getByText(t.common.done));
    expect(p.onDone).toHaveBeenCalled();
  });

  test("com recordes mostra a contagem", async () => {
    await render(
      <WorkoutSummary
        {...props({
          personalRecords: [{ name: "Bench Press", records: [{ kind: "weight", previous: 55, current: 60 }] }],
        })}
      />,
    );
    await settle();
    expect(screen.getByText(new RegExp(t.execute.summary.newPrs(1)))).toBeOnTheScreen();
  });
});
