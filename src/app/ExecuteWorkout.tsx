import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useEffect, useRef, useState } from "react";
import { Vibration } from "react-native";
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
  SetLog,
} from "@/types/workoutSession";
import SetStepper from "@/components/execute/SetStepper";
import RestTimer from "@/components/execute/RestTimer";
import { supabase } from "@/lib/supabase";
import ExerciseGuideSheet from "@/components/execute/ExerciseGuideSheet";
import { getExerciseGuide } from "@/data/exerciseGuides";
import { Workout } from "@/types/workout";
import { formatTime } from "@/utils/formatTime";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import WorkoutLoadIssue from "@/components/execute/WorkoutLoadIssue";
import FinishWorkoutSheet from "@/components/execute/FinishWorkoutSheet";
import WorkoutSummary from "@/components/execute/WorkoutSummary";
import {
  beatenRecords,
  recordSetIndexes,
} from "@/utils/personalRecords";
import ExerciseListSheet from "@/components/execute/ExerciseListSheet";
import { Ionicons } from "@expo/vector-icons";
import { saveWorkoutSession } from "@/lib/saveWorkoutSession";
import { enqueuePendingSave } from "@/lib/pendingSaves";
import { createUuid, isUuid } from "@/utils/uuid";
import {
  cancelRestEnd,
  scheduleRestEnd,
  setupRestNotifications,
} from "@/lib/restNotification";
import {
  UNKNOWN_REST_SECONDS,
  formatRest,
  getRestSeconds,
} from "@/utils/restTime";
import { suggestProgression } from "@/utils/progression";
import {
  WorkoutContext,
  emptyWorkoutContext,
  loadWorkoutContext,
} from "@/lib/workoutContext";
import { computeWeekStats } from "@/utils/weekStats";
import { usePreferences } from "@/lib/preferences";
import {
  UnitSystem,
  formatVolume,
  formatWeight,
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
const rpeOptions = [6, 7, 8, 9, 10];

const getStartingValues = (
  exercise: ExerciseSession,
  history: ExerciseHistory,
  unitSystem: UnitSystem,
) => {
  const lastSetToday = exercise.sets[exercise.sets.length - 1];
  const lastTimeFirstSet = history.lastTime[exercise.name]?.sets[0];
  const suggestion = suggestProgression(
    history.lastTime[exercise.name]?.sets,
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
  const [exerciseListVisible, setExerciseListVisible] = useState(false);
  const { workoutId, resume } = useLocalSearchParams<{
    workoutId: string;
    resume?: string;
  }>();
  const [history, setHistory] = useState<ExerciseHistory>(emptyHistory);
  const [workoutContext, setWorkoutContext] =
    useState<WorkoutContext>(emptyWorkoutContext);

  useEffect(() => {
    if (workoutId) {
      loadWorkoutContext(workoutId).then(setWorkoutContext);
    }
  }, [workoutId]);
  const wasResting = useRef(false);
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const { unitSystem } = usePreferences();
  const [weight, setWeight] = useState<number>(0);
  const [reps, setReps] = useState<number>(0);
  const [rpe, setRpe] = useState<number>(6);
  const [currentExerciseIndex, setCurrentExerciseIndex] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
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
  const mounted = useRef(true);

  const getWorkout = async (skipActiveCheck = false) => {
    const saved = skipActiveCheck ? null : await loadActiveWorkout();
    if (!mounted.current) return;

    if (resume === "1" && saved && saved.session.workoutId === workoutId) {
      const loadedHistory = await loadExerciseHistory(
        saved.session.exercises.map((exercise) => exercise.name),
      );
      if (!mounted.current) return;

      setHistory(loadedHistory);
      setName(saved.workoutName);
      setCurrentExerciseIndex(saved.currentExerciseIndex);
      setWeight(saved.weight);
      setReps(saved.reps);
      setRpe(saved.rpe);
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

    const { data: workoutData, error: workoutError } = await supabase
      .from("workouts")
      .select("*")
      .eq("id", workoutId);
    if (!mounted.current) return;
    if (workoutError) {
      console.log("Erro iniciando Workout:", workoutError);
      setLoadIssue("error");
      return;
    }
    setName(
      workoutData.find((w) => w.id === workoutId)?.name ||
        t.execute.notFound,
    );
    const { data: exerciseData, error: exerciseError } = await supabase
      .from("workout_exercises")
      .select("*")
      .eq("workout_id", workoutId)
      .order("position");

    if (!mounted.current) return;
    if (exerciseError) {
      console.log("Erro colentando exercicios", exerciseError);
      setLoadIssue("error");
      return;
    }
    if (exerciseData.length === 0) {
      setLoadIssue("empty");
      return;
    }

    const exercises: ExerciseSession[] = exerciseData.map((exercise, index) => {
      return {
        id: `${Date.now()}-${index}`,
        exerciseId: exercise.id,
        name: exercise.name,
        muscleGroup: exercise.muscle_group,
        targetReps: exercise.target_reps,
        targetSets: exercise.target_sets,
        targetWeight: exercise.target_weight ?? undefined,
        restSeconds: exercise.rest_seconds ?? undefined,
        sets: [],
      };
    });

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
  }, []);

  // Aviso de fim do descanso para quando o app estiver em segundo plano.
  // Muda o descanso (ajuste, pular, fim do treino, sair da tela): cancela e
  // agenda de novo se ainda houver descanso
  useEffect(() => {
    if (!restEndsAt || !session) return;

    const next = session.exercises[currentExerciseIndex];
    const label =
      next ?
        t.execute.notification.nextSet(
          exerciseLabel(next.name),
          Math.min(next.sets.length + 1, next.targetSets),
        )
      : t.execute.notification.nextSetGeneric;
    const pending = scheduleRestEnd((restEndsAt - Date.now()) / 1000, label);

    return () => {
      pending.then(cancelRestEnd);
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
      rpe,
      restEndsAt,
      restTotal,
    });
  }, [
    session,
    name,
    currentExerciseIndex,
    weight,
    reps,
    rpe,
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
              params: { workoutId: active.session.workoutId, resume: "1" },
            });
          }}
        />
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
  const totalVolume = session.exercises.reduce((acc, cur) => {
    const exerciseVolume = cur.sets.reduce((setAcc, set) => {
      return setAcc + set.weight * set.reps;
    }, 0);

    return acc + exerciseVolume;
  }, 0);

  const startRest = (seconds: number) => {
    const start = Date.now();
    setNow(start);
    setRestTotal(seconds);
    setRestEndsAt(start + seconds * 1000);
  };

  const adjustRest = (deltaSeconds: number) => {
    setRestEndsAt((prev) => (prev ? prev + deltaSeconds * 1000 : prev));
    setRestTotal((prev) => Math.max(1, prev + deltaSeconds));
  };

  // Tira a última série do exercício atual (toque errado) e volta os valores
  const undoLastSet = () => {
    const last = exercise.sets[exercise.sets.length - 1];
    if (!last) return;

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
    setRpe(last.rpe);
    setRestEndsAt(null);
    setRecordFlash(null);
  };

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
    setWeight(start.weight);
    setReps(start.reps);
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

  const handleCompleteSet = () => {
    const newSet: SetLog = {
      id: String(Date.now()),
      setNumber: currentSetNumber,
      weight,
      reps,
      rpe,
      completedAt: new Date().toISOString(),
    };

    const isRecordSet = recordSetIndexes(
      [...exercise.sets, newSet],
      history.best[exercise.name],
    ).has(exercise.sets.length);
    if (isRecordSet) {
      setRecordFlash({
        exerciseName: exercise.name,
        weight,
        reps,
        until: Date.now() + RECORD_FLASH_MS,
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

    if (!isWorkoutDone) {
      startRest(getRestSeconds(exercise));
    }

    if (isLastSet) {
      goToNextExercise();
    }

    if (isWorkoutDone) {
      setFinishDialogVisible(true);
    }
  };

  const finishWorkout = async () => {
    if (saving) return;

    const finishedSession = {
      ...session,
      // Treinos em andamento de antes desta versão não têm UUID
      id: isUuid(session.id) ? session.id : createUuid(),
      finishedAt: new Date().toISOString(),
    };

    // Guarda o id antes de enviar: se falhar, tentar de novo usa o mesmo
    setSession({ ...session, id: finishedSession.id });
    setSaving(true);
    setSaveFailed(false);

    const saved = await saveWorkoutSession(
      finishedSession,
      name ?? t.execute.defaultName,
    );

    // Sem rede: guarda o treino pronto no aparelho e segue; ele é enviado
    // sozinho depois (flushPendingSaves). Só falha se nem isso der certo
    const queued =
      !saved &&
      (await enqueuePendingSave(finishedSession, name ?? t.execute.defaultName));

    setSaving(false);

    if (!saved && !queued) {
      setSaveFailed(true);
      return;
    }

    setSyncPending(!saved);
    await clearActiveWorkout();
    setRestEndsAt(null);
    setFinishDialogVisible(false);
    setSession(finishedSession);
  };

  const personalRecords = session.exercises
    .map((item) => ({
      name: item.name,
      records: beatenRecords(item.sets, history.best[item.name]),
    }))
    .filter((item) => item.records.length > 0);
  const recordSets = recordSetIndexes(
    exercise.sets,
    history.best[exercise.name],
  );
  const showRecordFlash = recordFlash !== null && now < recordFlash.until;

  const lastTimeForExercise = history.lastTime[exercise.name];
  const suggestion = suggestProgression(
    lastTimeForExercise?.sets,
    exercise.targetReps,
    unitSystem,
  );
  const usingSuggestion =
    suggestion !== null &&
    Math.abs(weight - suggestion.weight) < 0.01 &&
    reps === suggestion.reps;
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
        week={computeWeekStats([
          ...workoutContext.pastSessions,
          { startedAt: session.startedAt, volume: totalVolume },
        ])}
        syncPending={syncPending}
        onDone={() => router.back()}
      />
    );
  }

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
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
            onPress={() => setExerciseListVisible(true)}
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
      >
        <View className="flex-row items-center justify-between">
          <Text className="flex-1 pr-3 text-2xl font-bold text-white">
            {exerciseLabel(exercise.name)}
          </Text>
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
            t.execute.targetAt(formatWeight(exercise.targetWeight, unitSystem))
          : ""}
          {t.execute.targetRest(formatRest(getRestSeconds(exercise)))}
        </Text>

        <View className="mt-5 mb-5 flex-row gap-2">
          {Array.from({ length: exercise.targetSets }).map((_, index) => {
            const setNumber = index + 1;
            const isDone = setNumber < currentSetNumber;
            const isCurrent = setNumber === currentSetNumber;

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
                      `${toDisplayWeight(exercise.sets[index].weight, unitSystem)}×${exercise.sets[index].reps}`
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
          <View className="mb-4 flex-row items-center rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4">
            <Text className="mr-3 text-2xl">🏆</Text>
            <View className="flex-1">
              <Text className="text-base font-bold text-white">
                {t.execute.newPr}
              </Text>
              <Text className="mt-0.5 text-sm text-neutral-300">
                {exerciseLabel(recordFlash.exerciseName)},{" "}
                {recordFlash.weight > 0 ?
                  `${formatWeight(recordFlash.weight, unitSystem)} × `
                : ""}
                {recordFlash.reps}
              </Text>
            </View>
          </View>
        )}

        {isResting && (
          <RestTimer
            secondsLeft={restSecondsLeft}
            totalSeconds={restTotal}
            onSubtract={() => adjustRest(-REST_STEP_SECONDS)}
            onAdd={() => adjustRest(REST_STEP_SECONDS)}
            onSkip={() => setRestEndsAt(null)}
            nextLabel={
              isExerciseDone ?
                nextExercise ?
                  t.execute.rest.next(exerciseLabel(nextExercise.name))
                : t.execute.rest.lastSetDone
              : t.execute.rest.nextSet(
                  currentSetNumber,
                  formatWeight(weight, unitSystem),
                  reps,
                )
            }
          />
        )}

        {/* Só antes da primeira série: depois disso a decisão já foi tomada */}
        {suggestion && exercise.sets.length === 0 && (
          <View className="mb-4 rounded-2xl border border-green-500/30 bg-green-500/10 p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-xs font-semibold uppercase tracking-wider text-green-400">
                  {t.stats.suggestion.labels[suggestion.kind]}
                </Text>
                <Text
                  className="mt-1 text-lg font-bold text-white"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {suggestion.weight > 0 ?
                    `${formatWeight(suggestion.weight, unitSystem)} × ${suggestion.reps}`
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
            <Text className="mt-2 text-sm leading-5 text-neutral-300">
              {suggestion.reason}
            </Text>
          </View>
        )}

        <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="text-lg font-bold text-white">
            {currentSetNumber > exercise.targetSets ?
              t.execute.allSetsDone
            : t.execute.setOf(currentSetNumber, exercise.targetSets)}
          </Text>
          <Text className="mt-1 mb-5 text-sm text-neutral-500">
            {lastTimeSet ?
              t.execute.lastTime(
                formatWeight(lastTimeSet.weight, unitSystem),
                lastTimeSet.reps,
              )
            : t.execute.firstTime}
          </Text>

          <SetStepper
            label={t.execute.weight}
            value={toDisplayWeight(weight, unitSystem)}
            unit={weightUnit(unitSystem)}
            onIncrease={() =>
              setWeight((prev) => prev + weightStep(unitSystem))
            }
            onDecrease={() =>
              setWeight((prev) => Math.max(0, prev - weightStep(unitSystem)))
            }
          />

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

          <View className="my-5 h-px bg-neutral-800" />

          <SetStepper
            label={t.execute.reps}
            value={reps}
            unit={t.common.reps}
            onIncrease={() => setReps((prev) => prev + 1)}
            onDecrease={() => setReps((prev) => Math.max(0, prev - 1))}
          />

          <View className="my-5 h-px bg-neutral-800" />

          <Text className="mb-2 text-sm text-neutral-500">
            {t.execute.effort}
          </Text>
          <View className="flex-row gap-2">
            {rpeOptions.map((option) => (
              <Pressable
                key={option}
                onPress={() => setRpe(option)}
                className={
                  option === rpe ?
                    "h-12 flex-1 items-center justify-center rounded-xl bg-green-500 active:opacity-80"
                  : "h-12 flex-1 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
                }
              >
                <Text className="text-lg font-bold text-white">{option}</Text>
              </Pressable>
            ))}
          </View>
          <Text className="mt-2 text-sm text-neutral-400">{t.execute.rpeHints[rpe]}</Text>
        </View>

        {exercise.sets.length > 0 && (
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

            {exercise.sets.map((set, index) => (
              <View
                key={set.id}
                className={
                  recordSets.has(index) ?
                    "mb-2 flex-row items-center justify-between rounded-2xl border border-amber-500/40 bg-[#151515] px-4 py-3"
                  : "mb-2 flex-row items-center justify-between rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3"
                }
              >
                <Text className="font-semibold text-neutral-400">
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
                  {formatWeight(set.weight, unitSystem)} × {set.reps}
                </Text>
                <Text className="text-sm font-semibold text-green-500">
                  RPE {set.rpe}
                </Text>
              </View>
            ))}
          </View>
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

      <View className="border-t border-neutral-900 bg-[#0A0A0A] px-5 pb-10 pt-4">
        <Pressable
          className="rounded-2xl bg-green-500 py-4 active:opacity-80"
          onPress={
            isAllDone ? () => setFinishDialogVisible(true)
            : isExerciseDone ?
              goToNextExercise
            : handleCompleteSet
          }
        >
          <Text className="text-center text-lg font-bold text-white">
            {isAllDone ?
              t.execute.finishWorkout
            : isExerciseDone ?
              t.execute.nextExercise
            : t.execute.completeSet(
                weight > 0 ? formatWeight(weight, unitSystem) : null,
                reps,
              )
            }
          </Text>
        </Pressable>

        <Pressable
          onPress={goToNextExercise}
          className="mt-2 py-2 active:opacity-70"
        >
          <Text className="text-center text-base font-semibold text-neutral-500">
            {t.execute.skipExercise}
          </Text>
        </Pressable>
      </View>

      <ExerciseListSheet
        visible={exerciseListVisible}
        exercises={session.exercises}
        currentIndex={currentExerciseIndex}
        onSelect={goToExercise}
        onReorder={reorderExercises}
        onClose={() => setExerciseListVisible(false)}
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
        saveFailed={saveFailed}
        onFinish={finishWorkout}
        onKeepGoing={() => {
          if (saving) return;
          setSaveFailed(false);
          setFinishDialogVisible(false);
        }}
      />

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
    </View>
  );
}
