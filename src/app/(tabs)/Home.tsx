import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import WorkoutCard from "@/components/WorkoutCard";
import YourWeek from "@/components/YourWeek";
import CardioSummary from "@/components/CardioSummary";
import RecentWorkoutCard, {
  RecentWorkout,
} from "@/components/RecentWorkoutCard";
import { supabase } from "@/lib/supabase";
import { fetchWorkoutsCached } from "@/lib/workouts";
import { preloadCustomExercises } from "@/lib/customExercises";
import { flushPendingSaves, listPendingSaves } from "@/lib/pendingSaves";
import { cached } from "@/lib/cache";
import { precacheHistory } from "@/lib/exerciseHistory";
import OfflineHint from "@/components/OfflineHint";
import { useWeeklyGoal } from "@/lib/weeklyGoal";
import { Workout } from "@/types/workout";
import { computeWeekStats, formatDaysAgo } from "@/utils/weekStats";
import {
  ActiveWorkout,
  clearActiveWorkout,
  loadActiveWorkout,
} from "@/lib/activeWorkout";
import { formatSessionDate } from "@/utils/formatSessionDate";
import {
  computeRecovery,
  recentMuscleWork,
  workoutReadiness,
} from "@/utils/recovery";
import { stalledExercises, type StalledExercise } from "@/utils/stagnation";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";
import { Dictionary } from "@/i18n/en";

import { getCurrentUser } from "@/lib/currentUser";
import { saveWidgetSnapshot } from "@/widget/snapshot";
type TodayWorkout = {
  workout: Workout;
  lastDoneAt?: string;
  readiness: number;
  // Músculos do treino ainda cansados (abaixo de 70%), do mais cansado ao menos
  tired: { muscle: string; percent: number }[];
};

const READINESS_MARGIN = 10;

const getGreeting = (t: Dictionary) => {
  const hour = new Date().getHours();
  if (hour < 12) return t.home.greeting.morning;
  if (hour < 18) return t.home.greeting.afternoon;
  return t.home.greeting.evening;
};

export default function HomeScreen() {
  const { t, language } = useI18n();
  const [name, setName] = useState("");
  const [isReady, setIsReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [today, setToday] = useState<TodayWorkout | null>(null);
  const [stalled, setStalled] = useState<StalledExercise[]>([]);
  // Calculada na renderização: a meta pode chegar depois dos treinos
  const [weekSessions, setWeekSessions] = useState<
    { startedAt: string; volume: number }[]
  >([]);
  const [recent, setRecent] = useState<RecentWorkout | null>(null);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(
    null,
  );
  const [discardDialogVisible, setDiscardDialogVisible] = useState(false);

  const goal = useWeeklyGoal();
  const week = computeWeekStats(weekSessions, goal.perWeek);

  const getData = async () => {
    const user = await getCurrentUser();

    if (!user) {
      router.replace("/Login");
      return;
    }
    setName(user.user_metadata.name);
    setActiveWorkout(await loadActiveWorkout());
    void preloadCustomExercises(user.id);

    // Rede primeiro; sem internet usa o que foi guardado da última vez
    let loaded;
    try {
      loaded = await Promise.all([
        fetchWorkoutsCached(user.id),
        cached(user.id, "home-sessions", async () => {
          const { data, error } = await supabase
            .from("workout_sessions")
            .select(
              "id, workout_id, workout_name, started_at, finished_at, session_exercises(name, muscle_group, session_sets(weight, reps, rpe, is_warmup))",
            )
            .order("started_at", { ascending: false })
            .limit(200);
          if (error) throw error;
          return data;
        }),
        listPendingSaves(user.id),
      ]);
    } catch (error) {
      console.log("Erro ao carregar a Home:", error);
      setLoadFailed(true);
      setIsReady(true);
      return;
    }

    const [
      { data: workouts, fromCache: workoutsCached },
      sessionsResult,
      pending,
    ] = loaded;
    setLoadFailed(false);
    setOffline(workoutsCached || sessionsResult.fromCache);
    if (!workoutsCached) precacheHistory(workouts);

    // Treinos terminados que ainda esperam rede entram na lista como se já
    // estivessem no banco (mesmo formato da consulta)
    const pendingRows = pending
      .filter(
        (item) =>
          !sessionsResult.data.some((row) => row.id === item.session.id),
      )
      .map(({ session, workoutName }) => ({
        id: session.id,
        workout_id: session.workoutId,
        workout_name: workoutName,
        started_at: session.startedAt,
        finished_at: session.finishedAt ?? session.startedAt,
        session_exercises: session.exercises.map((exercise) => ({
          name: exercise.name,
          muscle_group: exercise.muscleGroup,
          session_sets: exercise.sets.map((set) => ({
            weight: set.weight,
            reps: set.reps,
            rpe: set.rpe,
            is_warmup: false,
          })),
        })),
      }));
    const rows = [...pendingRows, ...sessionsResult.data].sort(
      (a, b) =>
        new Date(b.started_at).getTime() - new Date(a.started_at).getTime(),
    );

    const sessions = rows.map((session) => {
      const allSets = session.session_exercises.flatMap(
        (exercise) => exercise.session_sets,
      );
      // Aquecimento não conta para volume, séries nem recordes
      const sets = allSets.filter((set) => !set.is_warmup);

      return {
        id: session.id,
        workoutId: session.workout_id,
        workoutName: session.workout_name,
        startedAt: session.started_at,
        finishedAt: session.finished_at,
        sets,
        volume: sets.reduce((acc, set) => acc + set.weight * set.reps, 0),
        exercises: session.session_exercises.map((exercise) => ({
          name: exercise.name,
          muscleGroup: exercise.muscle_group,
          sets: exercise.session_sets.filter((set) => !set.is_warmup).length,
        })),
      };
    });

    setWeekSessions(sessions);
    setStalled(
      stalledExercises(
        rows.map((row) => ({
          startedAt: row.started_at,
          exercises: row.session_exercises.map((exercise) => ({
            name: exercise.name,
            sets: exercise.session_sets.filter((set) => !set.is_warmup),
          })),
        })),
      ),
    );

    const last = sessions[0];
    setRecent(
      last ?
        {
          id: last.id,
          pending: pending.some((item) => item.session.id === last.id),
          workoutName: last.workoutName,
          startedAt: last.startedAt,
          durationSeconds: Math.max(
            0,
            Math.floor(
              (new Date(last.finishedAt).getTime() -
                new Date(last.startedAt).getTime()) /
                1000,
            ),
          ),
          totalSets: last.sets.length,
          averageRpe: (() => {
            const rated = last.sets.filter((set) => set.rpe !== null);
            return rated.length > 0 ?
                rated.reduce((acc, set) => acc + (set.rpe as number), 0) /
                  rated.length
              : null;
          })(),
        }
      : null,
    );

    const lastDoneAt = (workoutId: string) =>
      sessions.find((session) => session.workoutId === workoutId)?.startedAt;

    // Entre os treinos com os músculos mais recuperados (até 10 pontos do
    // melhor), vai o que foi feito há mais tempo
    const recovery = computeRecovery(recentMuscleWork(sessions));
    const scored = workouts.map((workout) => ({
      workout,
      readiness: workoutReadiness(workout.exercises, recovery),
    }));
    const bestReadiness = Math.max(0, ...scored.map((item) => item.readiness));
    const next = scored
      .filter((item) => item.readiness >= bestReadiness - READINESS_MARGIN)
      .sort((a, b) => {
        const aTime = lastDoneAt(a.workout.id);
        const bTime = lastDoneAt(b.workout.id);
        if (!aTime) return -1;
        if (!bTime) return 1;
        return new Date(aTime).getTime() - new Date(bTime).getTime();
      })[0];

    setToday(
      next ?
        {
          workout: next.workout,
          readiness: next.readiness,
          lastDoneAt: lastDoneAt(next.workout.id),
          tired: next.workout.muscleGroups
            .map((muscle) => ({ muscle, percent: recovery[muscle] ?? 100 }))
            .filter((item) => item.percent < 70)
            .sort((a, b) => a.percent - b.percent),
        }
      : null,
    );

    setIsReady(true);
  };

  useFocusEffect(
    useCallback(() => {
      getData();
      // Sem esperar a rede: se algum treino pendente subiu, recarrega para ele aparecer
      flushPendingSaves().then((sent) => {
        if (sent > 0) getData();
      });
    }, []),
  );

  // Espelha o resumo no widget da tela inicial (ele lê com o app fechado)
  const nextWorkoutName = today?.workout.name ?? null;
  useEffect(() => {
    if (!isReady || loadFailed) return;
    saveWidgetSnapshot({
      streak: week.streak,
      workoutsThisWeek: week.workoutsThisWeek,
      weeklyGoal: goal.perWeek,
      nextWorkout: nextWorkoutName,
      language,
    });
  }, [
    isReady,
    loadFailed,
    week.streak,
    week.workoutsThisWeek,
    goal.perWeek,
    nextWorkoutName,
    language,
  ]);

  if (!isReady) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A]">
        <View className="mb-6 h-24 w-24 items-center justify-center rounded-full bg-green-500/10">
          <Text className="text-5xl">🏋️</Text>
        </View>
        <Text className="text-3xl font-bold text-white">{t.auth.appName}</Text>
        <Text className="mt-2 text-base text-neutral-500">
          {t.auth.preparing}
        </Text>
        <ActivityIndicator size="small" color="#22c55e" className="mt-6" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#0A0A0A]">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-28 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8">
          <Text className="text-base font-semibold text-neutral-500">
            {getGreeting(t)}
          </Text>
          <Text className="mt-1 text-3xl font-bold text-white">
            {name ? `${name} 💪` : `${t.home.welcome} 💪`}
          </Text>
        </View>

        {activeWorkout && (
          <View className="mb-8 rounded-3xl border border-green-500/50 bg-green-500/10 p-5">
            <Text className="text-sm font-semibold text-green-400">
              {t.home.inProgress.title}
            </Text>
            <Text className="mt-1 text-xl font-bold text-white">
              {activeWorkout.workoutName}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.home.inProgress.started(
                formatSessionDate(activeWorkout.session.startedAt),
                activeWorkout.session.exercises.reduce(
                  (acc, exercise) => acc + exercise.sets.length,
                  0,
                ),
              )}
            </Text>

            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={() => setDiscardDialogVisible(true)}
                className="flex-1 rounded-2xl bg-neutral-800 py-3 active:opacity-80"
              >
                <Text className="text-center font-bold text-white">
                  {t.home.inProgress.discard}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: "/ExecuteWorkout",
                    // Treino livre não tem id: vai sem o parâmetro
                    params:
                      activeWorkout.session.workoutId ?
                        {
                          workoutId: activeWorkout.session.workoutId,
                          resume: "1",
                        }
                      : { resume: "1" },
                  })
                }
                className="flex-1 rounded-2xl bg-green-500 py-3 active:opacity-80"
              >
                <Text className="text-center font-bold text-white">
                  {t.home.inProgress.resume}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {offline && <OfflineHint />}

        {loadFailed && (
          <Pressable
            onPress={getData}
            className="mb-8 rounded-2xl border border-red-600/40 bg-red-600/10 p-4 active:opacity-80"
          >
            <Text className="font-bold text-white">{t.home.loadFailed}</Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.common.loadFailedTap}
            </Text>
          </Pressable>
        )}

        <View className="mb-8">
          <Text className="text-xl font-bold text-white">
            {t.home.today.title}
          </Text>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.home.today.subtitle}
          </Text>

          {today ?
            <WorkoutCard
              workout={today.workout}
              lastDoneLabel={
                today.lastDoneAt ?
                  formatDaysAgo(today.lastDoneAt)
                : t.home.today.notDoneYet
              }
              readiness={today.readiness}
              tiredLabel={
                today.tired.length > 0 ?
                  t.home.workoutCard.tired(
                    today.tired
                      .map(
                        (item) =>
                          `${muscleLabel(item.muscle)} ${item.percent}%`,
                      )
                      .join(" · "),
                  )
                : undefined
              }
              onStart={() =>
                router.push({
                  pathname: "/ExecuteWorkout",
                  params: { workoutId: today.workout.id },
                })
              }
            />
          : <View className="items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-8">
              <Text className="text-center text-base text-neutral-400">
                {t.home.today.empty}
              </Text>
              <Pressable
                onPress={() => router.push("/(tabs)/Workout")}
                className="mt-5 w-full rounded-2xl bg-green-500 py-4 active:opacity-80"
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t.home.today.create}
                </Text>
              </Pressable>
            </View>
          }

          {/* Exercícios sem recorde há semanas: sugestão fixa, sem IA */}
          {stalled.length > 0 && (
            <View className="mt-4 rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5">
              <Text className="text-base font-bold text-white">
                {t.home.stalled.title}
              </Text>
              {stalled.map((item) => (
                <View
                  key={item.name}
                  className="mt-2 flex-row items-baseline justify-between"
                >
                  <Text
                    className="flex-1 pr-3 text-sm text-white"
                    numberOfLines={1}
                  >
                    {exerciseLabel(item.name)}
                  </Text>
                  <Text className="text-xs font-semibold text-amber-300">
                    {t.home.stalled.weeks(item.weeks)}
                  </Text>
                </View>
              ))}
              <Text className="mt-3 text-xs leading-5 text-neutral-300">
                {t.home.stalled.tip}
              </Text>
            </View>
          )}
        </View>

        <View className="mb-8">
          <Text className="text-xl font-bold text-white">
            {t.home.week.title}
          </Text>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.home.week.subtitle}
          </Text>

          <YourWeek week={week} goal={goal.perWeek} />
        </View>

        <View>
          <Text className="text-xl font-bold text-white">
            {t.home.recent.title}
          </Text>
          <Text className="mt-1 mb-4 text-sm text-neutral-400">
            {t.home.recent.subtitle}
          </Text>

          {recent ?
            <RecentWorkoutCard
              recent={recent}
              onPress={async () => {
                // Treino ainda na fila offline: tenta enviar antes, senão o
                // detalhe (que lê do servidor) mostra "não encontrado"
                if (recent.pending) await flushPendingSaves();
                router.push({
                  pathname: "/SessionDetail",
                  params: { sessionId: recent.id },
                });
              }}
            />
          : <View className="rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-8">
              <Text className="text-center text-base text-neutral-400">
                {t.home.recent.empty}
              </Text>
            </View>
          }
        </View>

        <CardioSummary />
      </ScrollView>

      <ConfirmDialog
        visible={discardDialogVisible}
        title={t.home.inProgress.discardTitle}
        message={t.home.inProgress.discardMessage}
        confirmLabel={t.home.inProgress.discard}
        cancelLabel={t.home.inProgress.keep}
        destructive
        onConfirm={async () => {
          await clearActiveWorkout();
          setActiveWorkout(null);
          setDiscardDialogVisible(false);
        }}
        onCancel={() => setDiscardDialogVisible(false)}
      />
    </View>
  );
}
