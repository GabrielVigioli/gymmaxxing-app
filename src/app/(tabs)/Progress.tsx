import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useCallback, useState } from "react";
import { Href, router, useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { formatTime } from "@/utils/formatTime";
import { formatSessionDate } from "@/utils/formatSessionDate";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import WorkoutCalendar from "@/components/progress/WorkoutCalendar";
import WeeklyVolumeChart from "@/components/progress/WeeklyVolumeChart";
import { usePreferences } from "@/lib/preferences";
import { formatVolume, kgToLbs, weightUnit } from "@/utils/units";
import {
  ExerciseSeries,
  buildExerciseSeries,
  computeWeeklyMuscleSets,
  computeWeeklyVolume,
} from "@/utils/progressStats";
import { ExerciseSets } from "@/utils/muscleWork";
import WeeklyMuscleSets from "@/components/progress/WeeklyMuscleSets";
import BodyWeightCard from "@/components/progress/BodyWeightCard";
import BodyMeasurementsCard from "@/components/progress/BodyMeasurementsCard";
import CardioCard from "@/components/progress/CardioCard";
import ChoiceChips from "@/components/progress/ChoiceChips";
import ExercisePickerModal from "@/components/progress/ExercisePickerModal";
import { Ionicons } from "@expo/vector-icons";
import WorkoutProgress from "@/components/progress/WorkoutProgress";
import MuscleProgress from "@/components/progress/MuscleProgress";
import { StatSession } from "@/utils/progressBreakdown";
import { BodyWeightEntry, fetchBodyWeights } from "@/lib/bodyWeight";
import { cached, orThrow } from "@/lib/cache";
import { getCurrentUser } from "@/lib/currentUser";
import OfflineHint from "@/components/OfflineHint";
import { countRecordsBySession } from "@/utils/personalRecords";
import { exerciseLabel, useI18n } from "@/i18n";

type Metric = "oneRepMax" | "heaviest" | "volume";

const METRICS: Metric[] = ["oneRepMax", "heaviest", "volume"];

type Tab = "overview" | "workouts" | "muscles" | "body";
const TABS: Tab[] = ["overview", "workouts", "muscles", "body"];

// Telas de fotos e análise por IA; o cast é porque as rotas tipadas só
// passam a conhecê-las quando os arquivos existem
const BODY_LINKS = [
  { href: "/BodyPhotos" as Href, emoji: "📷", key: "photos" },
  { href: "/AiReview" as Href, emoji: "🧠", key: "aiReview" },
] as const;

const WEEKS_SHOWN = 8;
const HISTORY_PAGE_SIZE = 10;

type HistoryItem = {
  id: string;
  workoutName: string;
  startedAt: string;
  durationSeconds: number;
  totalSets: number;
  totalVolume: number;
  records: number;
  exercises: ExerciseSets[];
};

export default function ProgressScreen() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("overview");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [sessions, setSessions] = useState<StatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [offline, setOffline] = useState(false);
  const [exerciseSeries, setExerciseSeries] = useState<ExerciseSeries[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<string | null>(
    null,
  );
  const [metric, setMetric] = useState<Metric>("oneRepMax");
  const [visibleHistory, setVisibleHistory] = useState(HISTORY_PAGE_SIZE);
  const [bodyWeights, setBodyWeights] = useState<BodyWeightEntry[]>([]);
  const { unitSystem, refresh: refreshPreferences } = usePreferences();
  const toUnit = (kg: number) =>
    unitSystem === "imperial" ? kgToLbs(kg) : kg;

  const loadBodyWeights = async () => {
    const user = await getCurrentUser();
    if (!user) return;
    try {
      const { data } = await cached(user.id, "body-weights", async () =>
        orThrow(await fetchBodyWeights()),
      );
      setBodyWeights(data);
    } catch {
      // Sem rede e sem nada guardado: fica o que já estava na tela
    }
  };

  const loadHistory = async () => {
    loadBodyWeights();

    // Rede primeiro; sem internet usa o histórico guardado da última vez
    const user = await getCurrentUser();
    let data;
    try {
      if (!user) throw new Error("Sem usuário");
      const result = await cached(user.id, "progress-sessions", async () => {
        const { data, error } = await supabase
          .from("workout_sessions")
          .select(
            "*, session_exercises(name, muscle_group, session_sets(weight, reps, is_warmup))",
          )
          .order("started_at", { ascending: false });
        if (error) throw error;
        return data;
      });
      data = result.data;
      setOffline(result.fromCache);
    } catch (error) {
      console.log("Erro ao buscar histórico:", error);
      setLoadFailed(true);
      setLoading(false);
      return;
    }

    const sessionRows = data.map((session) => ({
      id: session.id,
      startedAt: session.started_at,
      exercises: session.session_exercises.map((exercise) => ({
        name: exercise.name,
        sets: exercise.session_sets.filter((set) => !set.is_warmup),
      })),
    }));
    const recordsBySession = countRecordsBySession(sessionRows);

    const items: HistoryItem[] = data.map((session) => {
      const allSets = session.session_exercises.flatMap(
        (exercise) => exercise.session_sets,
      );
      // Volume inclui o aquecimento; séries e recordes usam só as de trabalho
      const sets = allSets.filter((set) => !set.is_warmup);

      return {
        id: session.id,
        workoutName: session.workout_name,
        startedAt: session.started_at,
        durationSeconds: Math.max(
          0,
          Math.floor(
            (new Date(session.finished_at).getTime() -
              new Date(session.started_at).getTime()) /
              1000,
          ),
        ),
        totalSets: sets.length,
        totalVolume: allSets.reduce((acc, set) => acc + set.weight * set.reps, 0),
        records: recordsBySession[session.id] ?? 0,
        exercises: session.session_exercises.map((exercise) => ({
          name: exercise.name,
          muscleGroup: exercise.muscle_group,
          sets: exercise.session_sets.filter((set) => !set.is_warmup).length,
        })),
      };
    });

    const series = buildExerciseSeries(sessionRows);

    setLoadFailed(false);
    setHistory(items);
    setSessions(
      data.map((session) => ({
        id: session.id,
        startedAt: session.started_at,
        finishedAt: session.finished_at,
        workoutId: session.workout_id,
        workoutName: session.workout_name,
        exercises: session.session_exercises.map((exercise) => ({
          name: exercise.name,
          muscleGroup: exercise.muscle_group,
          sets: exercise.session_sets.map((set) => ({
            weight: set.weight,
            reps: set.reps,
            isWarmup: set.is_warmup,
          })),
        })),
      })),
    );
    setExerciseSeries(series);
    setSelectedExercise((prev) =>
      prev && series.some((item) => item.name === prev) ?
        prev
      : (series[0]?.name ?? null),
    );
    setLoading(false);
  };

  const openSession = (sessionId: string) =>
    router.push({ pathname: "/SessionDetail", params: { sessionId } });

  const liftItems = exerciseSeries.map(({ name, points }) => ({
    key: name,
    label: exerciseLabel(name),
    count: points.length,
  }));
  const selectedSeries = exerciseSeries.find(
    (item) => item.name === selectedExercise,
  );
  // Sem série de até 12 reps não dá para estimar o 1RM, então o ponto some
  const chartPoints = (selectedSeries?.points ?? [])
    .filter((point) => point[metric] > 0)
    .map((point) => ({
      sessionId: point.sessionId,
      date: point.date,
      value: toUnit(point[metric]),
    }));
  const activeMetric = t.progress.metrics[metric];

  const weeklyMuscleSets = computeWeeklyMuscleSets(history);

  const bodySection = (
    <View className="gap-8">
      <BodyWeightCard
        entries={bodyWeights}
        unitSystem={unitSystem}
        onChanged={() => {
          loadBodyWeights();
          // Perfil e níveis de força usam o peso mais recente
          refreshPreferences();
        }}
      />
      <BodyMeasurementsCard />
      <View className="gap-4">
        {BODY_LINKS.map(({ href, emoji, key }) => (
          <Pressable
            key={key}
            onPress={() => router.push(href)}
            accessibilityRole="button"
            className="flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-5 active:opacity-80"
          >
            <Text className="mr-4 text-3xl">{emoji}</Text>
            <View className="flex-1">
              <Text className="text-lg font-bold text-white">
                {t.progress.bodyLinks[key]}
              </Text>
              <Text className="mt-0.5 text-sm text-neutral-400">
                {t.progress.bodyLinks[`${key}Hint`]}
              </Text>
            </View>
            <Text className="text-2xl text-neutral-500">›</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  const weeklyVolume = computeWeeklyVolume(
    history.map((item) => ({
      startedAt: item.startedAt,
      volume: item.totalVolume,
    })),
    WEEKS_SHOWN,
  );

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, []),
  );

  return (
    <View className="flex-1 mt-24 bg-[#0A0A0A]">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8">
          <Text className="text-3xl font-bold text-white">
            {t.progress.title}
          </Text>
          <Text className="mt-2 text-base text-neutral-400">
            {t.progress.subtitle}
          </Text>
        </View>

        <View
          accessibilityRole="tablist"
          className="mb-8 flex-row rounded-xl border border-neutral-800 bg-[#151515] p-1"
        >
          {TABS.map((value) => (
            <Pressable
              key={value}
              onPress={() => setTab(value)}
              hitSlop={{ top: 4, bottom: 4 }}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === value }}
              className={
                tab === value ?
                  "flex-1 rounded-lg bg-neutral-800 py-2.5"
                : "flex-1 rounded-lg py-2.5"
              }
            >
              <Text
                numberOfLines={1}
                className={
                  tab === value ?
                    "text-center text-sm font-semibold text-white"
                  : "text-center text-sm font-semibold text-neutral-500"
                }
              >
                {t.progress.tabs[value]}
              </Text>
            </Pressable>
          ))}
        </View>

        {offline && !loading && <OfflineHint />}

        {tab === "body" ?
          bodySection
        : loading ?
          <View className="items-center justify-center rounded-3xl border border-neutral-800 bg-[#151515] py-12">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
              <ActivityIndicator size="small" color="#22c55e" />
            </View>
            <Text className="text-lg font-bold text-white">
              {t.progress.loading}
            </Text>
          </View>
        : loadFailed ?
          <Pressable
            onPress={() => {
              setLoading(true);
              loadHistory();
            }}
            className="rounded-3xl border border-red-600/40 bg-red-600/10 p-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">
              {t.progress.loadFailed}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.common.loadFailedTap}
            </Text>
          </Pressable>
        : history.length === 0 ?
          <>
            <View className="items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
              <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
                <Text className="text-4xl">📈</Text>
              </View>
              <Text className="text-center text-2xl font-bold text-white">
                {t.progress.emptyTitle}
              </Text>
              <Text className="mt-3 max-w-[300px] text-center text-base leading-6 text-neutral-400">
                {t.progress.emptyText}
              </Text>
            </View>
            {tab === "overview" && (
              <View className="mt-8">
                <CardioCard />
              </View>
            )}
          </>
        : tab === "workouts" ?
          <WorkoutProgress
            sessions={sessions}
            unitSystem={unitSystem}
            onOpenSession={openSession}
          />
        : tab === "muscles" ?
          <MuscleProgress sessions={sessions} unitSystem={unitSystem} />
        : <View>
            <View className="mb-8">
              <WorkoutCalendar sessions={history} onDayPress={openSession} />
            </View>

            <View className="mb-8">
              <WeeklyVolumeChart weeks={weeklyVolume} unitSystem={unitSystem} />
            </View>

            {exerciseSeries.length > 0 && (
              <View className="mb-8">
                <Text className="mb-1 text-xl font-bold text-white">
                  {t.progress.lifts}
                </Text>
                <Text className="mb-4 text-sm text-neutral-400">
                  {t.progress.liftsHint}
                </Text>

                <ChoiceChips
                  items={liftItems}
                  selected={selectedExercise}
                  onSelect={setSelectedExercise}
                />
                {/* Segunda opção: busca pelo nome, para listas longas */}
                <Pressable
                  onPress={() => setPickerOpen(true)}
                  accessibilityRole="button"
                  className="-mt-1 mb-4 flex-row items-center rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3 active:opacity-70"
                >
                  <Ionicons name="search" size={16} color="#A1A1AA" />
                  <Text className="ml-2 text-sm text-neutral-400">
                    {t.progress.searchLift}
                  </Text>
                </Pressable>
                <ExercisePickerModal
                  visible={pickerOpen}
                  items={liftItems}
                  selected={selectedExercise}
                  onSelect={setSelectedExercise}
                  onClose={() => setPickerOpen(false)}
                />

                <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
                  <View className="flex-row rounded-xl bg-[#0A0A0A] p-1">
                    {METRICS.map((value) => (
                      <Pressable
                        key={value}
                        onPress={() => setMetric(value)}
                        className={
                          metric === value ?
                            "flex-1 rounded-lg bg-neutral-800 py-2"
                          : "flex-1 rounded-lg py-2"
                        }
                      >
                        <Text
                          className={
                            metric === value ?
                              "text-center text-sm font-semibold text-white"
                            : "text-center text-sm font-semibold text-neutral-500"
                          }
                        >
                          {t.progress.metrics[value].label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  <Text className="mb-5 mt-2 text-xs text-neutral-500">
                    {activeMetric.hint}
                  </Text>

                  {chartPoints.length > 0 ?
                    <ExerciseProgressChart
                      key={`${selectedExercise}-${metric}`}
                      points={chartPoints}
                      unit={weightUnit(unitSystem)}
                      onOpenSession={openSession}
                    />
                  : <Text className="py-6 text-center text-sm text-neutral-500">
                      {t.progress.needsLowReps}
                    </Text>
                  }
                </View>
              </View>
            )}

            {weeklyMuscleSets.length > 0 && (
              <View className="mb-8">
                <WeeklyMuscleSets muscles={weeklyMuscleSets} />
              </View>
            )}

            <View className="mb-8">
              <CardioCard />
            </View>

            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-white">
                {t.progress.history}
              </Text>
              <Text className="text-sm text-neutral-500">
                {t.common.workouts(history.length)}
              </Text>
            </View>

            {history.slice(0, visibleHistory).map((item) => (
              <Pressable
                key={item.id}
                onPress={() => openSession(item.id)}
                className="mb-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5 active:opacity-80"
              >
                <View className="flex-row items-start justify-between">
                  <Text className="flex-1 pr-4 text-xl font-bold text-white">
                    {item.workoutName}
                  </Text>
                  <Text className="text-sm text-neutral-500">
                    {formatSessionDate(item.startedAt)}
                  </Text>
                </View>

                {item.records > 0 && (
                  <View className="mt-2 self-start rounded-full bg-amber-500/15 px-3 py-1">
                    <Text className="text-xs font-bold text-amber-400">
                      🏆 {t.progress.prCount(item.records)}
                    </Text>
                  </View>
                )}

                <View className="mt-5 flex-row border-t border-neutral-800 pt-4">
                  <View className="mr-8">
                    <Text className="text-xs text-neutral-500">
                      {t.progress.duration}
                    </Text>
                    <Text
                      className="mt-1 text-base font-semibold text-white"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatTime(item.durationSeconds)}
                    </Text>
                  </View>

                  <View className="mr-8">
                    <Text className="text-xs text-neutral-500">
                      {t.progress.setsCaps}
                    </Text>
                    <Text className="mt-1 text-base font-semibold text-white">
                      {item.totalSets}
                    </Text>
                  </View>

                  <View>
                    <Text className="text-xs text-neutral-500">
                      {t.progress.volumeCaps}
                    </Text>
                    <Text
                      className="mt-1 text-base font-semibold text-green-500"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatVolume(item.totalVolume, unitSystem)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}

            {history.length > visibleHistory && (
              <Pressable
                onPress={() =>
                  setVisibleHistory((prev) => prev + HISTORY_PAGE_SIZE)
                }
                className="rounded-2xl border border-neutral-800 py-4 active:opacity-70"
              >
                <Text className="text-center text-base font-semibold text-neutral-300">
                  {t.progress.showMore(history.length - visibleHistory)}
                </Text>
              </Pressable>
            )}
          </View>
        }
      </ScrollView>
    </View>
  );
}
