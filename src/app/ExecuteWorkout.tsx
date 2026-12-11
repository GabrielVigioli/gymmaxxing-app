import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Vibration,
  AppState,
} from "react-native";
import { useEffect, useRef, useState } from "react";
import { useKeepAwake } from "expo-keep-awake";
import {
  ActiveWorkout,
  clearActiveWorkout,
  loadActiveWorkout,
  saveActiveWorkout,
} from "@/lib/activeWorkout";
import {
  ExerciseHistory,
  emptyHistory,
  loadExerciseHistory,
} from "@/lib/exerciseHistory";
import { router, useLocalSearchParams } from "expo-router";
import {
  WorkoutSession,
  ExerciseSession,
  SetFlag,
  SetLog,
} from "@/types/workoutSession";
import SetStepper from "@/components/execute/SetStepper";
import RestTimer from "@/components/execute/RestTimer";
import { getCurrentUser } from "@/lib/currentUser";
import { fetchWorkoutsCached } from "@/lib/workouts";
import { Cached } from "@/lib/cache";
import OfflineHint from "@/components/OfflineHint";
import ExerciseGuideSheet from "@/components/execute/ExerciseGuideSheet";
import { getExerciseGuide } from "@/data/exerciseGuides";
import { Workout } from "@/types/workout";
import { formatTime } from "@/utils/formatTime";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import WorkoutLoadIssue from "@/components/execute/WorkoutLoadIssue";
import FinishWorkoutSheet from "@/components/execute/FinishWorkoutSheet";
import WorkoutSummary from "@/components/execute/WorkoutSummary";
import LiveCoachLine from "@/components/coach/LiveCoachLine";
import { useKeyboardVisible } from "@/components/workout/useKeyboardVisible";
import { beatenRecords, recordSetIndexes } from "@/utils/personalRecords";
import ExerciseListSheet from "@/components/execute/ExerciseListSheet";
import SwapExerciseSheet from "@/components/execute/SwapExerciseSheet";
import SetEffortPicker, {
  SetFlagPicker,
} from "@/components/execute/SetEffortPicker";
import { exercises as exerciseCatalog, isBodyweight } from "@/data/exercises";
import type { ExerciseAdd } from "@/types/exerciseAdd";
import { Ionicons } from "@expo/vector-icons";
import { saveWorkoutSession } from "@/lib/saveWorkoutSession";
import { saveWorkoutTemplate } from "@/lib/saveWorkoutTemplate";
import { toTemplateExercises } from "@/utils/workoutBuilder";
import { enqueuePendingSave } from "@/lib/pendingSaves";
import { refreshReminders, useWeeklyGoal } from "@/lib/weeklyGoal";
import { createUuid, isUuid } from "@/utils/uuid";
import {
  cancelRestEnd,
  hideRestStatus,
  Notifications,
  REST_ACTIONS,
  scheduleRestEnd,
  setupRestNotifications,
  showRestStatus,
} from "@/lib/restNotification";
import {
  UNKNOWN_REST_SECONDS,
  formatRest,
  getRestSeconds,
} from "@/utils/restTime";
import { suggestFromHistory } from "@/utils/progression";
import { formatCardDate } from "@/utils/formatSessionDate";
import { suspiciousSession } from "@/utils/suspiciousSession";
import {
  WorkoutContext,
  emptyWorkoutContext,
  loadWorkoutContext,
} from "@/lib/workoutContext";
import { computeWeekStats } from "@/utils/weekStats";
import { usePreferences } from "@/lib/preferences";
import {
  UnitSystem,
  formatLoad,
  formatSetList,
  formatVolume,
  fromDisplayWeight,
  toDisplayWeight,
  weightStep,
  weightUnit,
} from "@/utils/units";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

const REST_STEP_SECONDS = 15;
const RECORD_FLASH_MS = 6000;

// Saltos rápidos de carga: uma anilha pequena de cada lado ou um par
const quickWeightSteps = (unitSystem: UnitSystem) =>
  unitSystem === "imperial" ? [-10, -5, 5, 10] : [-5, -2.5, 2.5, 5];

// Alturas do botão de concluir e do "pular exercício"; o timer de descanso ocupa a soma
const WARMUP_REST_SECONDS = 30;
const WARMUP_REPS = 10;
// Fração da carga de trabalho em cada aquecimento (1º, 2º, 3º...)
const WARMUP_FRACTIONS = [0.5, 0.7, 0.85];

// Carga do aquecimento n (0 = primeiro), arredondada de 2,5 em 2,5 na unidade do usuário
const warmupLoad = (working: number, index: number, unitSystem: UnitSystem) => {
  if (working <= 0) return 0;
  const fraction =
    WARMUP_FRACTIONS[Math.min(index, WARMUP_FRACTIONS.length - 1)];
  const display = toDisplayWeight(working * fraction, unitSystem);
  const rounded = Math.max(2.5, Math.round(display / 2.5) * 2.5);
  return fromDisplayWeight(rounded, unitSystem);
};

// Exercício adicionado no meio do treino entra com 3 séries
const ADDED_SETS = 3;
const ADDED_REPS = 10;

const ACTION_HEIGHT = 60;
const SKIP_HEIGHT = 48;

const getStartingValues = (
  exercise: ExerciseSession,
  history: ExerciseHistory,
  unitSystem: UnitSystem,
) => {
  const lastSetToday = exercise.sets[exercise.sets.length - 1];
  const lastTimeFirstSet = history.lastTime[exercise.name]?.sets[0];
  const suggestion = suggestFromHistory(
    history.lastTime[exercise.name],
    exercise.targetReps,
    unitSystem,
  );

  // Primeira série do exercício hoje: começa pela carga sugerida
  if (!lastSetToday && suggestion) {
    return { weight: suggestion.weight, reps: suggestion.reps };
  }

  return {
    weight:
      lastSetToday?.weight ??
      lastTimeFirstSet?.weight ??
      exercise.targetWeight ??
      0,
    reps: lastSetToday?.reps ?? lastTimeFirstSet?.reps ?? exercise.targetReps,
  };
};

export default function ExecuteWorkoutScreen() {
  const { t } = useI18n();
  useKeepAwake();

  const [guideVisible, setGuideVisible] = useState(false);
  const [swapVisible, setSwapVisible] = useState(false);
  // Carga e reps de trabalho do exercício atual enquanto a tela mostra um aquecimento
  const workingRef = useRef<{ weight: number; reps: number } | null>(null);
  // "add" abre direto na busca (treino livre adicionando o próximo exercício)
  const [exerciseListVisible, setExerciseListVisible] = useState<
    false | "list" | "add"
  >(false);
  const { workoutId, resume } = useLocalSearchParams<{
    workoutId?: string;
    resume?: string;
  }>();
  // Treino livre: sem treino montado, os exercícios entram na hora
  const free = !workoutId;
  const [saveTemplate, setSaveTemplate] = useState(false);
  const [templateFailed, setTemplateFailed] = useState(false);
  // Treino criado a partir do treino livre: reenviar não cria outro
  const templateIdRef = useRef<string | null>(null);
  const [history, setHistory] = useState<ExerciseHistory>(emptyHistory);
  const [workoutContext, setWorkoutContext] =
    useState<WorkoutContext>(emptyWorkoutContext);

  useEffect(() => {
    loadWorkoutContext(workoutId || null).then(setWorkoutContext);
  }, [workoutId]);
  const wasResting = useRef(false);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const { unitSystem } = usePreferences();
  const keyboardVisible = useKeyboardVisible();
  const [weight, setWeight] = useState<number>(0);
  const [reps, setReps] = useState<number>(0);
  // Exercício com o campo de nota aberto (com nota escrita fica sempre aberto)
  const [notesOpenFor, setNotesOpenFor] = useState<string | null>(null);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  // Mostra o aviso fixo do descanso atual (ouvinte do app em segundo plano)
  const restStatusRef = useRef<(() => void) | null>(null);
  const [restTotal, setRestTotal] = useState(UNKNOWN_REST_SECONDS);
  const [finishDialogVisible, setFinishDialogVisible] = useState(false);
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  // Treino guardado só no aparelho, esperando rede para ir ao banco
  const [syncPending, setSyncPending] = useState(false);
  const [name, setName] = useState<string>();
  const [pendingActive, setPendingActive] = useState<ActiveWorkout | null>(
    null,
  );
  // Aviso rápido depois de uma série que bateu recorde
  const [recordFlash, setRecordFlash] = useState<{
    exerciseName: string;
    weight: number;
    reps: number;
    until: number;
  } | null>(null);

  const [loadIssue, setLoadIssue] = useState<"error" | "empty" | null>(null);
  // Treino aberto pelo que estava guardado (sem internet)
  const [offline, setOffline] = useState(false);
  const goal = useWeeklyGoal();
  const mounted = useRef(true);

  const getWorkout = async (skipActiveCheck = false) => {
    const saved = skipActiveCheck ? null : await loadActiveWorkout();
    if (!mounted.current) return;

    if (
      resume === "1" &&
      saved &&
      saved.session.workoutId === (workoutId || null)
    ) {
      const loadedHistory = await loadExerciseHistory(
        saved.session.exercises.map((exercise) => exercise.name),
      );
      if (!mounted.current) return;

      setHistory(loadedHistory);
      setName(saved.workoutName);
      setCurrentExerciseIndex(saved.currentExerciseIndex);
      setWeight(saved.weight);
      setReps(saved.reps);
      setRestEndsAt(saved.restEndsAt);
      setRestTotal(saved.restTotal);
      setSession(saved.session);
      return;
    }

    // Rascunho de outro treino (ou resume sem rascunho válido): nunca
    // sobrescrever sem perguntar
    if (saved) {
      setPendingActive(saved);
      return;
    }

    if (!workoutId) {
      setName(t.execute.free.name);
      setSession({
        id: createUuid(),
        workoutId: null,
        startedAt: new Date().toISOString(),
        exercises: [],
      });
      return;
    }

    // Pela lista de treinos com cache: sem internet usa a última lista guardada
    const user = await getCurrentUser();
    let workouts: Cached<Workout[]> | null = null;
    try {
      if (user) workouts = await fetchWorkoutsCached(user.id);
    } catch (error) {
      console.log("Erro iniciando Workout:", error);
    }
    if (!mounted.current) return;
    if (!workouts) {
      setLoadIssue("error");
      return;
    }
    const workout = workouts.data.find((w) => w.id === workoutId);
    setName(workout?.name || t.execute.notFound);
    setOffline(workouts.fromCache);
    if (!workout || workout.exercises.length === 0) {
      setLoadIssue("empty");
      return;
    }

    const exercises: ExerciseSession[] = workout.exercises.map(
      (exercise, index) => ({
        id: `${Date.now()}-${index}`,
        exerciseId: exercise.id,
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        targetReps: exercise.targetReps,
        targetSets: exercise.targetSets,
        targetWeight: exercise.targetWeight,
        restSeconds: exercise.restSeconds,
        sets: [],
      }),
    );

    const loadedHistory = await loadExerciseHistory(
      exercises.map((exercise) => exercise.name),
    );
    if (!mounted.current) return;
    setHistory(loadedHistory);

    const start = getStartingValues(exercises[0], loadedHistory, unitSystem);
    setWeight(start.weight);
    setReps(start.reps);

    setSession({
      id: createUuid(),
      workoutId,
      startedAt: new Date().toISOString(),
      exercises,
    });
  };

  useEffect(() => {
    mounted.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- falso positivo: na montagem getWorkout sempre espera o await de loadActiveWorkout antes do primeiro setState
    getWorkout();
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const restingNow = restEndsAt !== null && now < restEndsAt;

    if (wasResting.current && !restingNow && restEndsAt !== null) {
      Vibration.vibrate([0, 400, 200, 400]);
    }

    wasResting.current = restingNow;
  }, [now, restEndsAt]);

  useEffect(() => {
    setupRestNotifications();
    // Botões +30s / Pular do aviso fixo do descanso
    const response = Notifications?.addNotificationResponseReceivedListener(
      ({ actionIdentifier }) => {
        // Mesmo efeito de adjustRest(30); só usa setters, então não fica velho
        if (actionIdentifier === REST_ACTIONS.add) {
          setRestEndsAt((prev) => (prev ? prev + 30_000 : prev));
          setRestTotal((prev) => prev + 30);
        }
        if (actionIdentifier === REST_ACTIONS.skip) setRestEndsAt(null);
      },
    );
    // Aviso fixo só fora do app; ao voltar, a tela já mostra o descanso
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") hideRestStatus();
      else if (restStatusRef.current) restStatusRef.current();
    });
    return () => {
      response?.remove();
      appState.remove();
      hideRestStatus();
    };
  }, []);

  // Aviso de fim do descanso para quando o app estiver em segundo plano.
  // Muda o descanso (ajuste, pular, fim do treino, sair da tela): cancela e
  // agenda de novo se ainda houver descanso
  useEffect(() => {
    if (!restEndsAt || !session) {
      restStatusRef.current = null;
      hideRestStatus();
      return;
    }

    // Depois da última série a tela fica no exercício (para marcar o esforço):
    // o aviso já fala do próximo
    const current = session.exercises[currentExerciseIndex];
    const next =
      current && current.sets.length >= current.targetSets ?
        session.exercises[currentExerciseIndex + 1]
      : current;
    const label =
      next ?
        t.execute.notification.nextSet(
          exerciseLabel(next.name),
          Math.min(next.sets.length + 1, next.targetSets),
        )
      : t.execute.notification.nextSetGeneric;
    const pending = scheduleRestEnd((restEndsAt - Date.now()) / 1000, label);
    restStatusRef.current = () => showRestStatus(restEndsAt, label);
    // Ajuste pelo botão do aviso com o app fora: atualiza o aviso fixo
    if (AppState.currentState !== "active") restStatusRef.current();
    const hide = setTimeout(
      hideRestStatus,
      Math.max(0, restEndsAt - Date.now()),
    );

    return () => {
      pending.then(cancelRestEnd);
      clearTimeout(hide);
    };
  }, [restEndsAt]);

  useEffect(() => {
    if (!session || session.finishedAt) return;

    saveActiveWorkout({
      session,
      workoutName: name ?? t.execute.defaultName,
      currentExerciseIndex,
      weight,
      reps,
      restEndsAt,
      restTotal,
    });
  }, [
    session,
    name,
    currentExerciseIndex,
    weight,
    reps,
    restEndsAt,
    restTotal,
  ]);

  if (!session) {
    return (
      <View className="flex-1 bg-[#0A0A0A] px-5 pt-16">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-base font-bold text-white">✕</Text>
        </Pressable>

        {loadIssue === "error" ?
          <WorkoutLoadIssue
            title={t.execute.loadFailed}
            message={t.common.connectionError}
            primaryLabel={t.common.tryAgain}
            onPrimary={() => {
              setLoadIssue(null);
              getWorkout();
            }}
            secondaryLabel={t.common.back}
            onSecondary={() => router.back()}
          />
        : loadIssue === "empty" ?
          <WorkoutLoadIssue
            title={t.execute.noExercises}
            message={t.execute.noExercisesHint}
            secondaryLabel={t.common.back}
            onSecondary={() => router.back()}
          />
        : <View className="flex-1 items-center justify-center pb-24">
            <View className="mb-5 h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
              <ActivityIndicator size="small" color="#22c55e" />
            </View>
            <Text className="text-xl font-bold text-white">
              {t.execute.loading}
            </Text>
            <Text className="mt-2 text-sm text-neutral-500">
              {t.execute.loadingHint}
            </Text>
          </View>
        }

        <ConfirmDialog
          visible={pendingActive !== null}
          title={t.execute.pending.title}
          message={t.execute.pending.message(pendingActive?.workoutName)}
          confirmLabel={t.execute.pending.startNew}
          cancelLabel={t.execute.pending.resume(pendingActive?.workoutName)}
          destructive
          onConfirm={async () => {
            await clearActiveWorkout();
            setPendingActive(null);
            getWorkout(true);
          }}
          onCancel={() => {
            if (!pendingActive) return;
            const active = pendingActive;
            setPendingActive(null);
            router.replace({
              pathname: "/ExecuteWorkout",
              // Treino livre não tem id: vai sem o parâmetro
              params:
                active.session.workoutId ?
                  { workoutId: active.session.workoutId, resume: "1" }
                : { resume: "1" },
            });
          }}
        />
      </View>
    );
  }

  // Exercício novo só neste treino (o plano não muda): entra logo depois do
  // atual e vira o atual, com carga sugerida pelo histórico. Vai ao banco sem
  // workout_exercise_id
  const addExercise = async (picked: ExerciseAdd) => {
    const own = await loadExerciseHistory([picked.name]);
    if (!mounted.current) return;

    const added: ExerciseSession = {
      id: createUuid(),
      exerciseId: "",
      name: picked.name,
      muscleGroup: picked.muscleGroup,
      targetSets: ADDED_SETS,
      targetReps: own.lastTime[picked.name]?.sets[0]?.reps ?? ADDED_REPS,
      sets: [],
    };
    const merged = {
      lastTime: { ...history.lastTime, ...own.lastTime },
      best: { ...history.best, ...own.best },
    };
    // Treino livre vazio: o primeiro entra na posição 0
    const index = session.exercises.length === 0 ? 0 : currentExerciseIndex + 1;
    setHistory(merged);
    setSession((prev) =>
      prev ?
        {
          ...prev,
          exercises: [
            ...prev.exercises.slice(0, index),
            added,
            ...prev.exercises.slice(index),
          ],
        }
      : prev,
    );
    const start = getStartingValues(added, merged, unitSystem);
    workingRef.current = start;
    setCurrentExerciseIndex(index);
    setWeight(start.weight);
    setReps(start.reps);
  };

  const discardDialog = (
    <ConfirmDialog
      visible={discardDialogVisible}
      title={t.execute.discard.title}
      message={t.execute.discard.message}
      confirmLabel={t.execute.discard.confirm}
      cancelLabel={t.execute.discard.cancel}
      destructive
      onConfirm={async () => {
        await clearActiveWorkout();
        setDiscardDialogVisible(false);
        router.back();
      }}
      onCancel={() => setDiscardDialogVisible(false)}
    />
  );

  // Treino livre ainda sem exercício: só dá para adicionar o primeiro ou sair
  if (session.exercises.length === 0) {
    return (
      <View className="flex-1 bg-[#0A0A0A] px-5 pt-16">
        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => setDiscardDialogVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t.execute.discard.confirm}
            className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-base font-bold text-white">✕</Text>
          </Pressable>
          <View className="items-center">
            <Text className="text-sm text-neutral-400">{name}</Text>
            <Text
              className="text-lg font-bold text-white"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatTime(
                Math.max(
                  0,
                  Math.floor((now - new Date(session.startedAt).getTime()) / 1000),
                ),
              )}
            </Text>
          </View>
          <View className="h-10 w-10" />
        </View>

        <View className="flex-1 items-center justify-center pb-24">
          <View className="mb-5 h-16 w-16 items-center justify-center rounded-full bg-green-500/10">
            <Ionicons name="flash" size={28} color="#22c55e" />
          </View>
          <Text className="text-center text-2xl font-bold text-white">
            {t.execute.free.emptyTitle}
          </Text>
          <Text className="mt-2 max-w-[300px] text-center text-base leading-6 text-neutral-400">
            {t.execute.free.emptyHint}
          </Text>
          <Pressable
            onPress={() => setExerciseListVisible("add")}
            className="mt-8 w-full flex-row items-center justify-center rounded-2xl bg-green-500 py-4 active:opacity-80"
          >
            <Ionicons name="add" size={22} color="#ffffff" />
            <Text className="ml-1 text-lg font-bold text-white">
              {t.execute.free.addFirst}
            </Text>
          </Pressable>
        </View>

        <ExerciseListSheet
          visible={exerciseListVisible !== false}
          addOnly
          exercises={session.exercises}
          currentIndex={0}
          onSelect={() => {}}
          onReorder={() => {}}
          onAdd={addExercise}
          onClose={() => setExerciseListVisible(false)}
        />
        {discardDialog}
      </View>
    );
  }

  const exercise = session.exercises[currentExerciseIndex];
  const nextExercise = session.exercises[currentExerciseIndex + 1];
  const currentSetNumber = exercise.sets.length + 1;
  const elapsedSeconds = Math.max(
    0,
    Math.floor((now - new Date(session.startedAt).getTime()) / 1000),
  );
  const restSecondsLeft =
    restEndsAt ? Math.max(0, Math.ceil((restEndsAt - now) / 1000)) : 0;
  const isResting = restSecondsLeft > 0;
  const isExerciseDone = exercise.sets.length >= exercise.targetSets;
  const isAllDone = isExerciseDone && !nextExercise;
  const warmupSlots = exercise.warmupSlots ?? 0;
  const warmupsDone = exercise.warmups?.length ?? 0;
  const warming =
    warmupSlots > warmupsDone && exercise.sets.length === 0 && !isExerciseDone;
  const totalSets = session.exercises.reduce((acc, cur) => {
    return acc + cur.sets.length;
  }, 0);
  const remainingSets = session.exercises.reduce(
    (acc, cur) => acc + Math.max(0, cur.targetSets - cur.sets.length),
    0,
  );
  const plannedSets = session.exercises.reduce(
    (acc, cur) => acc + Math.max(cur.targetSets, cur.sets.length),
    0,
  );
  // Volume inclui o aquecimento; contagem de séries e recordes não
  const totalVolume = session.exercises.reduce((acc, cur) => {
    const exerciseVolume = [...(cur.warmups ?? []), ...cur.sets].reduce(
      (setAcc, set) => {
        return setAcc + set.weight * set.reps;
      },
      0,
    );

    return acc + exerciseVolume;
  }, 0);

  // `start` vem do handler (Date.now lido no onPress), não daqui de dentro do render
  const startRest = (seconds: number, start: number) => {
    // Toque curto confirma a série (vale para aquecimento e série de trabalho)
    Vibration.vibrate(40);
    setNow(start);
    setRestTotal(seconds);
    setRestEndsAt(start + seconds * 1000);
  };

  const adjustRest = (deltaSeconds: number) => {
    setRestEndsAt((prev) => (prev ? prev + deltaSeconds * 1000 : prev));
    setRestTotal((prev) => Math.max(1, prev + deltaSeconds));
  };

  const updateCurrent = (patch: (item: ExerciseSession) => ExerciseSession) =>
    setSession({
      ...session,
      exercises: session.exercises.map((item, index) =>
        index === currentExerciseIndex ? patch(item) : item,
      ),
    });

  const workingValues = () =>
    workingRef.current ?? getStartingValues(exercise, history, unitSystem);

  // Abre uma série de aquecimento antes das de trabalho: vira o passo atual, com
  // carga sugerida (50%, 70%, 85% da de trabalho) que o usuário pode ajustar
  const addWarmupSlot = () => {
    const base = { weight, reps };
    workingRef.current = base;
    updateCurrent((item) => ({ ...item, warmupSlots: warmupsDone + 1 }));
    setWeight(warmupLoad(base.weight, warmupsDone, unitSystem));
    setReps(WARMUP_REPS);
  };

  // Desiste do aquecimento pendente e volta para a carga de trabalho
  const dropWarmupSlot = () => {
    const base = workingValues();
    updateCurrent((item) => ({ ...item, warmupSlots: warmupsDone }));
    setWeight(base.weight);
    setReps(base.reps);
  };

  // Aquecimento: não conta na meta de séries, só guarda carga e reps. Descanso curto
  const logWarmup = (at: number) => {
    const warmup: SetLog = {
      id: `w${at}`,
      setNumber: warmupsDone + 1,
      weight,
      reps,
      rpe: null,
      completedAt: new Date().toISOString(),
    };
    updateCurrent((item) => ({
      ...item,
      warmups: [...(item.warmups ?? []), warmup],
    }));
    startRest(WARMUP_REST_SECONDS, at);

    const base = workingValues();
    if (warmupSlots > warmupsDone + 1) {
      setWeight(warmupLoad(base.weight, warmupsDone + 1, unitSystem));
      setReps(WARMUP_REPS);
    } else {
      setWeight(base.weight);
      setReps(base.reps);
    }
  };

  // Tira a última série do exercício atual (toque errado) e volta os valores
  const undoLastSet = () => {
    const last = exercise.sets[exercise.sets.length - 1];
    if (!last) {
      // Sem séries de trabalho: desfaz o último aquecimento (volta a ser o passo atual)
      const lastWarmup = exercise.warmups?.[warmupsDone - 1];
      if (!lastWarmup) return;
      updateCurrent((item) => ({
        ...item,
        warmups: item.warmups?.slice(0, -1),
      }));
      setWeight(lastWarmup.weight);
      setReps(lastWarmup.reps);
      setRestEndsAt(null);
      return;
    }

    setSession({
      ...session,
      exercises: session.exercises.map((item, index) =>
        index === currentExerciseIndex ?
          { ...item, sets: item.sets.slice(0, -1) }
        : item,
      ),
    });
    setWeight(last.weight);
    setReps(last.reps);
    setRestEndsAt(null);
    setRecordFlash(null);
  };

  // Esforço de uma série já feita; null desmarca
  const setSetRpe = (setId: string, rpe: number | null) =>
    updateCurrent((item) => ({
      ...item,
      sets: item.sets.map((set) => (set.id === setId ? { ...set, rpe } : set)),
    }));

  // Ajuda, roubo ou meias reps numa série já feita; null desmarca
  const setSetFlag = (
    setId: string,
    flag: SetFlag | null,
    flagReps: number | null,
  ) =>
    updateCurrent((item) => ({
      ...item,
      sets: item.sets.map((set) =>
        set.id === setId ? { ...set, flag, flagReps } : set,
      ),
    }));

  const setNotes = (notes: string) => {
    setNotesOpenFor(exercise.id);
    updateCurrent((item) => ({ ...item, notes }));
  };

  // Troca o exercício atual por outro do mesmo músculo, só neste treino (o plano
  // não muda). Só vale antes da primeira série, para não misturar séries de dois exercícios
  const swapExercise = async (next: ExerciseAdd) => {
    setSwapVisible(false);
    if (exercise.sets.length > 0) return;

    const swapped = {
      ...exercise,
      name: next.name,
      muscleGroup: next.muscleGroup,
      targetWeight: undefined,
      warmups: [],
      warmupSlots: 0,
    };
    const own = await loadExerciseHistory([next.name]);
    if (!mounted.current) return;

    const merged = {
      lastTime: { ...history.lastTime, ...own.lastTime },
      best: { ...history.best, ...own.best },
    };
    setHistory(merged);
    setSession((prev) =>
      prev ?
        {
          ...prev,
          exercises: prev.exercises.map((item) =>
            item.id === exercise.id ? swapped : item,
          ),
        }
      : prev,
    );
    const start = getStartingValues(swapped, merged, unitSystem);
    workingRef.current = null;
    setWeight(start.weight);
    setReps(start.reps);
  };

  const swapCandidates = exerciseCatalog.filter(
    (item) =>
      item.muscleGroup === exercise.muscleGroup &&
      !session.exercises.some((used) => used.name === item.name),
  );

  const addSet = () => {
    setSession({
      ...session,
      exercises: session.exercises.map((item, index) =>
        index === currentExerciseIndex ?
          { ...item, targetSets: item.targetSets + 1 }
        : item,
      ),
    });
  };

  const goToExercise = (index: number) => {
    const target = session.exercises[index];
    if (!target || index === currentExerciseIndex) return;

    const start = getStartingValues(target, history, unitSystem);

    setCurrentExerciseIndex(index);
    workingRef.current = start;
    const pendingWarmup =
      (target.warmupSlots ?? 0) > (target.warmups?.length ?? 0);
    setWeight(
      pendingWarmup ?
        warmupLoad(start.weight, target.warmups?.length ?? 0, unitSystem)
      : start.weight,
    );
    setReps(pendingWarmup ? WARMUP_REPS : start.reps);
  };

  // Muda só a ordem deste treino; o exercício atual continua o mesmo
  const reorderExercises = (exercises: ExerciseSession[]) => {
    const currentId = session.exercises[currentExerciseIndex].id;

    setSession({ ...session, exercises });
    setCurrentExerciseIndex(
      Math.max(
        0,
        exercises.findIndex((item) => item.id === currentId),
      ),
    );
  };

  const goToNextExercise = () => {
    goToExercise(currentExerciseIndex + 1);
  };

  const handleCompleteSet = (at: number) => {
    if (warming) {
      logWarmup(at);
      return;
    }
    const newSet: SetLog = {
      id: String(at),
      setNumber: currentSetNumber,
      weight,
      reps,
      rpe: null,
      completedAt: new Date().toISOString(),
    };

    const isRecordSet = recordSetIndexes(
      [...exercise.sets, newSet],
      history.best[exercise.name],
      isBodyweight(exercise.name),
    ).has(exercise.sets.length);
    if (isRecordSet) {
      setRecordFlash({
        exerciseName: exercise.name,
        weight,
        reps,
        until: at + RECORD_FLASH_MS,
      });
    }

    setSession({
      ...session,
      exercises: session.exercises.map((item, index) =>
        index === currentExerciseIndex ?
          { ...item, sets: [...item.sets, newSet] }
        : item,
      ),
    });

    const isLastSet = currentSetNumber === exercise.targetSets;
    const isWorkoutDone = isLastSet && !nextExercise;

    // Na última série fica no exercício para marcar o esforço; o botão vira
    // "Próximo exercício" e o descanso aparece depois de avançar. Treino livre
    // nunca está no fim: o descanso já corre enquanto escolhe o próximo
    if (!isWorkoutDone || free) {
      startRest(getRestSeconds(exercise), at);
    }
  };

  const finishWorkout = async () => {
    if (saving) return;

    const workoutName = name?.trim() || t.execute.defaultName;
    const id = isUuid(session.id) ? session.id : createUuid();
    // Guarda o id antes de enviar: se falhar, tentar de novo usa o mesmo
    setSession({ ...session, id });
    setSaving(true);
    setSaveFailed(false);
    setTemplateFailed(false);

    // ponytail: resposta perdida depois do commit duplica o treino no retry;
    // id gerado no cliente + RPC idempotente se isso aparecer
    // Treino livre que vira treino salvo: cria antes, para a sessão já ficar
    // ligada a ele. Precisa de internet; sem ela a pessoa desmarca e conclui
    if (free && saveTemplate && !templateIdRef.current) {
      templateIdRef.current = await saveWorkoutTemplate(
        null,
        workoutName,
        toTemplateExercises(session.exercises),
      );
      if (!templateIdRef.current) {
        setSaving(false);
        setTemplateFailed(true);
        return;
      }
    }

    const finishedSession = {
      ...session,
      // Treinos em andamento de antes desta versão não têm UUID
      id,
      workoutId: free ? templateIdRef.current : session.workoutId,
      finishedAt: new Date().toISOString(),
    };

    const saved = await saveWorkoutSession(finishedSession, workoutName);

    // Sem rede: guarda o treino pronto no aparelho e segue; ele é enviado
    // sozinho depois (flushPendingSaves). Só falha se nem isso der certo
    const queued =
      !saved &&
      (await enqueuePendingSave(finishedSession, workoutName));

    setSaving(false);

    if (!saved && !queued) {
      setSaveFailed(true);
      return;
    }

    setSyncPending(!saved);
    await clearActiveWorkout();
    // Treinou hoje: tira o lembrete de hoje (e os da semana se bateu a meta)
    refreshReminders();
    setRestEndsAt(null);
    setFinishDialogVisible(false);
    setSession(finishedSession);
  };

  const personalRecords = session.exercises
    .map((item) => ({
      name: item.name,
      records: beatenRecords(
        item.sets,
        history.best[item.name],
        isBodyweight(item.name),
      ),
    }))
    .filter((item) => item.records.length > 0);
  const recordSets = recordSetIndexes(
    exercise.sets,
    history.best[exercise.name],
    isBodyweight(exercise.name),
  );
  const showRecordFlash = recordFlash !== null && now < recordFlash.until;

  const lastTimeForExercise = history.lastTime[exercise.name];
  const suggestion = suggestFromHistory(
    lastTimeForExercise,
    exercise.targetReps,
    unitSystem,
  );
  const usingSuggestion =
    suggestion !== null &&
    Math.abs(weight - suggestion.weight) < 0.01 &&
    reps === suggestion.reps;
  const bodyweight = isBodyweight(exercise.name);
  const load = (kg: number) => formatLoad(kg, unitSystem, bodyweight);
  const lastNote = lastTimeForExercise?.notes;
  const notesOpen = notesOpenFor === exercise.id || !!exercise.notes;
  const lastTimeSet =
    lastTimeForExercise?.sets.find(
      (set) => set.setNumber === currentSetNumber,
    ) ?? lastTimeForExercise?.sets[lastTimeForExercise.sets.length - 1];

  if (session.finishedAt) {
    const durationSeconds = Math.floor(
      (new Date(session.finishedAt).getTime() -
        new Date(session.startedAt).getTime()) /
        1000,
    );

    return (
      <WorkoutSummary
        workoutName={name ?? ""}
        durationSeconds={durationSeconds}
        totalSets={totalSets}
        totalVolume={totalVolume}
        exercises={session.exercises}
        personalRecords={personalRecords}
        previous={workoutContext.previous}
        week={computeWeekStats(
          [
            ...workoutContext.pastSessions,
            { startedAt: session.startedAt, volume: totalVolume },
          ],
          goal.perWeek,
        )}
        goal={goal.perWeek}
        syncPending={syncPending}
        sessionId={session.id}
        onDone={() => router.back()}
      />
    );
  }

  return (
    // Android edge-to-edge não redimensiona a janela: sem isto o teclado cobre a nota.
    // No iOS a ScrollView já ajusta (automaticallyAdjustKeyboardInsets)
    <KeyboardAvoidingView
      behavior={Platform.OS === "android" ? "padding" : undefined}
      className="flex-1 bg-[#0A0A0A] pt-16"
    >
      <View className="flex-row items-center justify-between px-5">
        <Pressable
          onPress={() => setDiscardDialogVisible(true)}
          className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-base font-bold text-white">✕</Text>
        </Pressable>

        <View className="items-center">
          <Text className="text-sm text-neutral-400">{name}</Text>
          <Text
            className="text-lg font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatTime(elapsedSeconds)}
          </Text>
          <Text
            className="text-xs text-neutral-500"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {t.execute.header.setsProgress(totalSets, plannedSets)} ·{" "}
            {formatVolume(totalVolume, unitSystem)}
          </Text>
        </View>

        <Pressable
          onPress={() => setFinishDialogVisible(true)}
          className="rounded-full bg-green-500/15 px-4 py-2 active:opacity-70"
        >
          <Text className="text-base font-bold text-green-500">
            {t.execute.header.finish}
          </Text>
        </Pressable>
      </View>

      <View className="mt-5 px-5">
        <View className="flex-row gap-1.5">
          {session.exercises.map((item, index) => (
            <Pressable
              key={item.id}
              onPress={() => goToExercise(index)}
              className="flex-1 py-2"
            >
              <View
                className={
                  index === currentExerciseIndex ? "h-1.5 rounded-full bg-white"
                  : item.sets.length >= item.targetSets ?
                    "h-1.5 rounded-full bg-green-500"
                  : item.sets.length > 0 ?
                    "h-1.5 rounded-full bg-green-500/40"
                  : "h-1.5 rounded-full bg-neutral-800"
                }
              />
            </Pressable>
          ))}
        </View>
        <View className="mt-1 flex-row items-center justify-between">
          <Text className="text-xs text-neutral-500">
            {t.execute.header.exerciseOf(
              currentExerciseIndex + 1,
              session.exercises.length,
            )}
          </Text>
          <Pressable
            onPress={() => setExerciseListVisible("list")}
            hitSlop={8}
            className="flex-row items-center py-1 active:opacity-70"
          >
            <Ionicons name="list" size={14} color="#a3a3a3" />
            <Text className="ml-1 text-xs font-semibold text-neutral-400">
              {t.execute.header.allExercises}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-6 pb-6"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {offline && <OfflineHint />}
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 pr-3 text-2xl font-bold text-white">
            {exerciseLabel(exercise.name)}
          </Text>
          {exercise.sets.length === 0 && (
            <Pressable
              onPress={() => setSwapVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={t.execute.swap.button}
              className="mr-2 h-10 w-10 items-center justify-center rounded-full border border-green-500/50 active:opacity-70"
            >
              <Ionicons name="swap-horizontal" size={18} color="#22c55e" />
            </Pressable>
          )}
          <Pressable
            onPress={() => setGuideVisible(true)}
            className="flex-row items-center rounded-full border border-neutral-700 px-3 py-2 active:opacity-70"
          >
            <Text className="mr-1.5 text-xs text-neutral-300">▶</Text>
            <Text className="text-sm font-semibold text-neutral-200">
              {t.execute.header.howTo}
            </Text>
          </Pressable>
        </View>
        <Text className="mt-3 text-sm text-neutral-400">
          {t.execute.target(
            muscleLabel(exercise.muscleGroup),
            exercise.targetSets,
            exercise.targetReps,
          )}
          {exercise.targetWeight ?
            t.execute.targetAt(load(exercise.targetWeight))
          : ""}
          {t.execute.targetRest(formatRest(getRestSeconds(exercise)))}
        </Text>
        {lastTimeForExercise && (
          <Text
            className="mt-1 text-sm text-neutral-500"
            style={{ fontVariant: ["tabular-nums"] }}
            numberOfLines={2}
          >
            {t.execute.lastSession(
              formatSetList(lastTimeForExercise.sets, unitSystem, bodyweight),
            )}
          </Text>
        )}
        {lastNote && (
          <View className="mt-2 flex-row rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            <Ionicons name="document-text-outline" size={14} color="#fbbf24" />
            <View className="ml-2 flex-1">
              <Text className="text-xs font-semibold text-amber-400">
                {t.execute.notes.lastTime(
                  formatCardDate(
                    lastTimeForExercise?.notesDate ?? lastTimeForExercise!.date,
                  ),
                )}
              </Text>
              <Text
                className="mt-0.5 text-sm text-neutral-200"
                numberOfLines={4}
              >
                {lastNote}
              </Text>
            </View>
          </View>
        )}

        <View className="mt-4 mb-3 flex-row gap-2">
          {Array.from({ length: warmupSlots }).map((_, index) => {
            const done = exercise.warmups?.[index];
            const isCurrent = warming && index === warmupsDone;
            return (
              <View
                key={`w${index}`}
                className={
                  done ?
                    "h-11 flex-1 items-center justify-center rounded-xl bg-amber-500/15"
                  : isCurrent ?
                    "h-11 flex-1 items-center justify-center rounded-xl border-2 border-amber-500"
                  : "h-11 flex-1 items-center justify-center rounded-xl border border-amber-500/30 bg-[#151515]"

                }
              >
                <Text
                  className={
                    done ? "text-xs font-bold text-amber-400"
                    : isCurrent ?
                      "font-bold text-amber-300"
                    : "font-semibold text-amber-500/60"
                  }
                >
                  {done && warmupSlots + exercise.targetSets <= 5 ?
                    done.weight > 0 ?
                      `${toDisplayWeight(done.weight, unitSystem)}×${done.reps}`
                    : t.execute.repsChip(done.reps)
                  : done ?
                    "✓"
                  : t.execute.warmup.short}
                </Text>
              </View>
            );
          })}
          {warmupSlots === 0 &&
            exercise.sets.length === 0 &&
            !isExerciseDone && (
              <Pressable
                onPress={addWarmupSlot}
                accessibilityRole="button"
                accessibilityLabel={t.execute.warmup.add}
                className="h-11 w-11 items-center justify-center rounded-xl border border-dashed border-amber-500/50 active:opacity-70"
              >
                <Ionicons name="flame-outline" size={18} color="#fbbf24" />
              </Pressable>
            )}
          {Array.from({ length: exercise.targetSets }).map((_, index) => {
            const setNumber = index + 1;
            const isDone = setNumber < currentSetNumber;
            const isCurrent = !warming && setNumber === currentSetNumber;

            return (
              <View
                key={setNumber}
                className={
                  isDone ?
                    "h-11 flex-1 items-center justify-center rounded-xl bg-green-500/15"
                  : isCurrent ?
                    "h-11 flex-1 items-center justify-center rounded-xl border-2 border-green-500"
                  : "h-11 flex-1 items-center justify-center rounded-xl border border-neutral-800 bg-[#151515]"

                }
              >
                <Text
                  className={
                    isDone ? "text-xs font-bold text-green-500"
                    : isCurrent ?
                      "font-bold text-white"
                    : "font-semibold text-neutral-500"
                  }
                >
                  {isDone ?
                    exercise.targetSets > 4 ?
                      "✓"
                    : exercise.sets[index].weight > 0 ?
                      `${bodyweight ? "+" : ""}${toDisplayWeight(exercise.sets[index].weight, unitSystem)}×${exercise.sets[index].reps}`
                    : t.execute.repsChip(exercise.sets[index].reps)
                  : exercise.targetSets > 4 ?
                    String(setNumber)
                  : t.execute.setChip(setNumber)}
                </Text>
              </View>
            );
          })}

          <Pressable
            onPress={addSet}
            className="h-11 w-11 items-center justify-center rounded-xl border border-dashed border-neutral-700 active:opacity-70"
          >
            <Text className="text-xl font-bold text-neutral-400">+</Text>
          </Pressable>
        </View>

        {showRecordFlash && (
          <View className="mb-3 flex-row items-center rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5">
            <Text className="mr-3 text-xl">🏆</Text>
            <Text className="flex-1 text-sm text-neutral-300" numberOfLines={2}>
              <Text className="font-bold text-white">{t.execute.newPr} </Text>
              {exerciseLabel(recordFlash.exerciseName)},{" "}
              {recordFlash.weight > 0 ?
                `${formatLoad(recordFlash.weight, unitSystem, isBodyweight(recordFlash.exerciseName))} × `
              : ""}
              {recordFlash.reps}
            </Text>
          </View>
        )}

        {/* Só antes da primeira série: depois disso a decisão já foi tomada */}
        {suggestion && exercise.sets.length === 0 && !warming && (
          <View className="mb-3 rounded-2xl border border-green-500/30 bg-green-500/10 px-4 py-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 flex-row flex-wrap items-baseline pr-3">
                <Text className="mr-2 text-xs font-semibold uppercase tracking-wider text-green-400">
                  {t.stats.suggestion.labels[suggestion.kind]}
                </Text>
                <Text
                  className="text-base font-bold text-white"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {suggestion.weight > 0 || bodyweight ?
                    `${load(suggestion.weight)} × ${suggestion.reps}`
                  : t.execute.repsChip(suggestion.reps)}
                </Text>
              </View>
              {!usingSuggestion && (
                <Pressable
                  onPress={() => {
                    setWeight(suggestion.weight);
                    setReps(suggestion.reps);
                  }}
                  className="rounded-full bg-green-500 px-4 py-2 active:opacity-80"
                >
                  <Text className="text-sm font-bold text-white">
                    {t.execute.use}
                  </Text>
                </Pressable>
              )}
            </View>
            <Text
              className="mt-1 text-xs leading-4 text-neutral-300"
              numberOfLines={1}
            >
              {suggestion.reason}
            </Text>
          </View>
        )}

        <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-4">
          <View className="mb-3 flex-row items-baseline justify-between">
            <Text
              className={
                warming ?
                  "text-lg font-bold text-amber-400"
                : "text-lg font-bold text-white"
              }
            >
              {warming ?
                t.execute.warmup.title(warmupsDone + 1)
              : currentSetNumber > exercise.targetSets ?
                t.execute.allSetsDone
              : t.execute.setOf(currentSetNumber, exercise.targetSets)}
            </Text>
            {warming ?
              <Pressable
                onPress={dropWarmupSlot}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={t.execute.warmup.remove}
                className="ml-3 flex-1 items-end"
              >
                <Text className="text-xs font-semibold text-neutral-400">
                  {t.execute.warmup.drop}
                </Text>
              </Pressable>
            : currentSetNumber > exercise.targetSets ?
              null
            : <Text className="ml-3 flex-1 text-right text-xs text-neutral-500">
                {lastTimeSet ?
                  t.execute.lastTime(load(lastTimeSet.weight), lastTimeSet.reps)
                : t.execute.firstTime}
              </Text>
            }
          </View>

          <View className="flex-row">
            <View className="flex-1">
              <SetStepper
                compact
                label={bodyweight ? t.execute.extraWeight : t.execute.weight}
                value={toDisplayWeight(weight, unitSystem)}
                unit={weightUnit(unitSystem)}
                onIncrease={() =>
                  setWeight((prev) => prev + weightStep(unitSystem))
                }
                onDecrease={() =>
                  setWeight((prev) =>
                    Math.max(0, prev - weightStep(unitSystem)),
                  )
                }
              />
            </View>
            <View className="mx-3 w-px bg-neutral-800" />
            <View className="flex-1">
              <SetStepper
                compact
                label={t.execute.reps}
                value={reps}
                unit={t.common.reps}
                onIncrease={() => setReps((prev) => prev + 1)}
                onDecrease={() => setReps((prev) => Math.max(0, prev - 1))}
              />
            </View>
          </View>

          <View className="mt-3 flex-row gap-2">
            {quickWeightSteps(unitSystem).map((step) => (
              <Pressable
                key={step}
                onPress={() =>
                  setWeight((prev) =>
                    Math.max(0, prev + fromDisplayWeight(step, unitSystem)),
                  )
                }
                className="h-9 flex-1 items-center justify-center rounded-xl bg-neutral-800/70 active:opacity-70"
              >
                <Text className="text-sm font-semibold text-neutral-300">
                  {step > 0 ? "+" : "−"}
                  {Math.abs(step)}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Abaixo de carga e reps: abrir a dica ou o chat não empurra os controles */}
        <LiveCoachLine
          sessionId={session.id}
          workoutName={name ?? t.execute.defaultName}
          exercise={exercise}
          suggestion={suggestion}
          weight={weight}
          reps={reps}
          load={load}
          onUse={(kg, count) => {
            setWeight(kg);
            setReps(count);
          }}
        />

        {(exercise.sets.length > 0 || warmupsDone > 0) && (
          <View className="mt-6">
            <View className="mb-3 flex-row items-center justify-between">
              <Text className="text-base font-bold text-white">
                {t.execute.completedSets}
              </Text>
              <Pressable
                onPress={undoLastSet}
                hitSlop={8}
                className="flex-row items-center rounded-full border border-neutral-700 px-3 py-1.5 active:opacity-70"
              >
                <Ionicons name="arrow-undo" size={13} color="#d4d4d4" />
                <Text className="ml-1.5 text-xs font-semibold text-neutral-300">
                  {t.execute.undoLast}
                </Text>
              </Pressable>
            </View>

            {(exercise.warmups ?? []).map((warmup) => (
              <View
                key={warmup.id}
                className="mb-2 flex-row items-center rounded-2xl border border-amber-500/30 bg-[#151515] px-4 py-3"
              >
                <Text className="flex-1 font-semibold text-amber-400">
                  {t.execute.warmup.title(warmup.setNumber)}
                </Text>
                <Text
                  className="text-base font-bold text-white"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {warmup.weight > 0 || bodyweight ?
                    `${load(warmup.weight)} × ${warmup.reps}`
                  : t.execute.repsChip(warmup.reps)}
                </Text>
                <Text className="flex-1 text-right text-sm"> </Text>
              </View>
            ))}
            {exercise.sets.map((set, index) => (
              <View
                key={set.id}
                className={
                  recordSets.has(index) ?
                    "mb-2 rounded-2xl border border-amber-500/40 bg-[#151515] px-4 py-3"
                  : "mb-2 rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3"
                }
              >
                <View className="flex-row items-center">
                  <Text className="flex-1 font-semibold text-neutral-400">
                    {t.execute.setChip(set.setNumber)}
                    {recordSets.has(index) && (
                      <Text className="font-bold text-amber-400">
                        {t.progress.session.pr}
                      </Text>
                    )}
                  </Text>
                  <Text
                    className="text-base font-bold text-white"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {load(set.weight)} × {set.reps}
                  </Text>
                  <Text className="flex-1 text-right text-sm font-semibold text-green-500">
                    {set.rpe !== null ? `RPE ${set.rpe}` : ""}
                  </Text>
                </View>
                <SetEffortPicker
                  rpe={set.rpe}
                  onChange={(rpe) => setSetRpe(set.id, rpe)}
                />
                <SetFlagPicker
                  flag={set.flag}
                  flagReps={set.flagReps}
                  reps={set.reps}
                  onChange={(flag, flagReps) =>
                    setSetFlag(set.id, flag, flagReps)
                  }
                />
              </View>
            ))}
          </View>
        )}

        <View className="mt-6">
          {notesOpen ?
            <TextInput
              value={exercise.notes ?? ""}
              onChangeText={setNotes}
              placeholder={t.execute.notes.placeholder}
              placeholderTextColor="#737373"
              accessibilityLabel={t.execute.notes.title}
              multiline
              maxLength={500}
              textAlignVertical="top"
              className="min-h-[72px] rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3 text-base text-white"
            />
          : <Pressable
              onPress={() => setNotesOpenFor(exercise.id)}
              accessibilityRole="button"
              hitSlop={8}
              className="flex-row items-center self-start rounded-full border border-neutral-700 px-3 py-2 active:opacity-70"
            >
              <Ionicons name="create-outline" size={14} color="#d4d4d4" />
              <Text className="ml-1.5 text-sm font-semibold text-neutral-300">
                {t.execute.notes.add}
              </Text>
            </Pressable>
          }
        </View>

        {free && !nextExercise && (
          <Pressable
            onPress={() => setExerciseListVisible("add")}
            accessibilityRole="button"
            className="mt-6 flex-row items-center justify-center rounded-2xl border border-dashed border-green-500/50 px-4 py-4 active:opacity-70"
          >
            <Ionicons name="add" size={18} color="#22c55e" />
            <Text className="ml-1 text-base font-semibold text-green-500">
              {t.execute.free.addNext}
            </Text>
          </Pressable>
        )}

        {nextExercise && (
          <View className="mt-6 flex-row items-center justify-between rounded-2xl border border-dashed border-neutral-800 px-4 py-4">
            <View className="flex-1 pr-3">
              <Text className="text-sm text-neutral-500">
                {t.execute.upNext}
              </Text>
              <Text className="mt-1 text-base font-bold text-white">
                {exerciseLabel(nextExercise.name)}
              </Text>
            </View>
            <Text className="text-sm font-semibold text-neutral-400">
              {nextExercise.targetSets} × {nextExercise.targetReps}
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Escrevendo (chat do coach, nota): os botões saem; o descanso fica */}
      <View
        className={`border-t border-neutral-900 bg-[#0A0A0A] px-5 pb-8 pt-3 ${keyboardVisible && !(isResting && !isExerciseDone) ? "hidden" : ""}`}
      >
        {isResting && !isExerciseDone ?
          <RestTimer
            height={ACTION_HEIGHT + SKIP_HEIGHT}
            secondsLeft={restSecondsLeft}
            totalSeconds={restTotal}
            onSubtract={() => adjustRest(-REST_STEP_SECONDS)}
            onAdd={() => adjustRest(REST_STEP_SECONDS)}
            onSkip={() => setRestEndsAt(null)}
            nextLabel={t.execute.rest.nextSet(
              currentSetNumber,
              load(weight),
              reps,
            )}
          />
        : <>
            <Pressable
              className="items-center justify-center rounded-2xl bg-green-500 active:opacity-80"
              style={{ height: ACTION_HEIGHT }}
              onPress={() => {
                if (isAllDone && free) setExerciseListVisible("add");
                else if (isAllDone) setFinishDialogVisible(true);
                else if (isExerciseDone) goToNextExercise();
                else handleCompleteSet(Date.now());
              }}
            >
              <Text className="text-center text-lg font-bold text-white">
                {isAllDone && free ?
                  t.execute.free.addNext
                : isAllDone ?
                  t.execute.finishWorkout
                : isExerciseDone ?
                  t.execute.nextExercise
                : warming ?
                  t.execute.warmup.complete(
                    weight > 0 || bodyweight ? load(weight) : null,
                    reps,
                  )
                : t.execute.completeSet(
                    weight > 0 || bodyweight ? load(weight) : null,
                    reps,
                  )
                }
              </Text>
            </Pressable>

            <Pressable
              onPress={
                free && !nextExercise ?
                  () => setFinishDialogVisible(true)
                : goToNextExercise
              }
              className="items-center justify-center active:opacity-70"
              style={{ height: SKIP_HEIGHT }}
            >
              <Text className="text-center text-base font-semibold text-neutral-500">
                {free && !nextExercise ?
                  t.execute.finishWorkout
                : t.execute.skipExercise}
              </Text>
            </Pressable>
          </>
        }
      </View>

      <ExerciseListSheet
        visible={exerciseListVisible !== false}
        addOnly={exerciseListVisible === "add"}
        exercises={session.exercises}
        currentIndex={currentExerciseIndex}
        onSelect={goToExercise}
        onReorder={reorderExercises}
        onAdd={addExercise}
        onClose={() => setExerciseListVisible(false)}
      />

      <SwapExerciseSheet
        visible={swapVisible}
        muscleGroup={exercise.muscleGroup}
        candidates={swapCandidates}
        onPick={swapExercise}
        onClose={() => setSwapVisible(false)}
      />

      <ExerciseGuideSheet
        visible={guideVisible}
        onClose={() => setGuideVisible(false)}
        name={exercise.name}
        muscleGroup={exercise.muscleGroup}
        guide={getExerciseGuide(exercise.name)}
      />

      <FinishWorkoutSheet
        visible={finishDialogVisible}
        durationSeconds={elapsedSeconds}
        totalSets={totalSets}
        totalVolume={totalVolume}
        remainingSets={remainingSets}
        saving={saving}
        saveFailed={saveFailed || templateFailed}
        failedMessage={templateFailed ? t.execute.free.templateFailed : undefined}
        feeling={session.feeling ?? null}
        onFeeling={(feeling) =>
          setSession((prev) => (prev ? { ...prev, feeling } : prev))
        }
        notes={session.notes ?? ""}
        onNotes={(notes) =>
          setSession((prev) => (prev ? { ...prev, notes } : prev))
        }
        free={
          free ?
            {
              name: name ?? "",
              onName: setName,
              saveTemplate,
              onSaveTemplate: setSaveTemplate,
            }
          : null
        }
        suspicion={suspiciousSession(
          elapsedSeconds,
          session.exercises,
          history.lastTime,
          now,
        )}
        onFinish={finishWorkout}
        onDiscard={() => {
          if (saving) return;
          setFinishDialogVisible(false);
          setDiscardDialogVisible(true);
        }}
        onKeepGoing={() => {
          if (saving) return;
          setSaveFailed(false);
          setTemplateFailed(false);
          setFinishDialogVisible(false);
        }}
      />

      {discardDialog}
    </KeyboardAvoidingView>
  );
}
