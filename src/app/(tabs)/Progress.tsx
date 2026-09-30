import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  Pressable,
} from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { formatTime } from "@/utils/formatTime";
import { formatSessionDate } from "@/utils/formatSessionDate";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import WorkoutCalendar from "@/components/progress/WorkoutCalendar";
import { usePreferences } from "@/lib/preferences";
import { formatVolume, kgToLbs, weightUnit } from "@/utils/units";

type Metric = "heaviest" | "volume";

type ExercisePoint = {
  date: string;
  heaviest: number;
  volume: number;
};

type HistoryItem = {
  id: string;
  workoutName: string;
  startedAt: string;
  durationSeconds: number;
  totalSets: number;
  totalVolume: number;
};

export default function ProgressScreen() {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [exerciseSeries, setExerciseSeries] = useState<
    Record<string, ExercisePoint[]>
  >({});
  const [exerciseNames, setExerciseNames] = useState<string[]>([]);
  const [selectedExercise, setSelectedExercise] = useState<string | null>(
    null,
  );
  const [metric, setMetric] = useState<Metric>("heaviest");
  const { unitSystem } = usePreferences();
  const toUnit = (kg: number) =>
    unitSystem === "imperial" ? kgToLbs(kg) : kg;

  const loadHistory = async () => {
    const { data, error } = await supabase
      .from("workout_sessions")
      .select("*, session_exercises(name, session_sets(weight, reps))")
      .order("started_at", { ascending: false });

    if (error) {
      console.log("Erro ao buscar histórico:", error);
      setLoading(false);
      return;
    }

    const items: HistoryItem[] = data.map((session) => {
      const sets = session.session_exercises.flatMap(
        (exercise) => exercise.session_sets,
      );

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
        totalVolume: sets.reduce((acc, set) => acc + set.weight * set.reps, 0),
      };
    });

    const series: Record<string, ExercisePoint[]> = {};
    const names: string[] = [];

    data.forEach((session) => {
      session.session_exercises.forEach((exercise) => {
        if (exercise.session_sets.length === 0) return;

        if (!series[exercise.name]) {
          series[exercise.name] = [];
          names.push(exercise.name);
        }

        series[exercise.name].push({
          date: session.started_at,
          heaviest: Math.max(...exercise.session_sets.map((set) => set.weight)),
          volume: exercise.session_sets.reduce(
            (acc, set) => acc + set.weight * set.reps,
            0,
          ),
        });
      });
    });

    Object.values(series).forEach((points) => points.reverse());

    setHistory(items);
    setExerciseSeries(series);
    setExerciseNames(names);
    setSelectedExercise((prev) =>
      prev && series[prev] ? prev : (names[0] ?? null),
    );
    setLoading(false);
  };

  const chartPoints =
    selectedExercise && exerciseSeries[selectedExercise] ?
      exerciseSeries[selectedExercise].map((point) => ({
        date: point.date,
        value: toUnit(metric === "heaviest" ? point.heaviest : point.volume),
      }))
    : [];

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
          <Text className="text-3xl font-bold text-white">Progress</Text>
          <Text className="mt-2 text-base text-neutral-400">
            See how your lifts are moving over time.
          </Text>
        </View>

        {!loading && (
          <View className="mb-8">
            <WorkoutCalendar
              sessions={history}
              onDayPress={(sessionId) =>
                router.push({
                  pathname: "/SessionDetail",
                  params: { sessionId },
                })
              }
            />
          </View>
        )}

        {loading ?
          <View className="items-center justify-center rounded-3xl border border-neutral-800 bg-[#151515] py-12">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
              <ActivityIndicator size="small" color="#22c55e" />
            </View>
            <Text className="text-lg font-bold text-white">
              Loading your history
            </Text>
          </View>
        : history.length === 0 ?
          <View className="items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
              <Text className="text-4xl">📈</Text>
            </View>
            <Text className="text-center text-2xl font-bold text-white">
              No workouts yet
            </Text>
            <Text className="mt-3 max-w-[300px] text-center text-base leading-6 text-neutral-400">
              Finish a workout and it will show up here.
            </Text>
          </View>
        : <View>

            {exerciseNames.length > 0 && (
              <View className="mb-8">
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerClassName="gap-2"
                  className="mb-4"
                >
                  {exerciseNames.map((exerciseName) => (
                    <Pressable
                      key={exerciseName}
                      onPress={() => setSelectedExercise(exerciseName)}
                      className={
                        exerciseName === selectedExercise ?
                          "rounded-full border border-green-500 bg-green-500/10 px-4 py-2"
                        : "rounded-full border border-neutral-800 bg-[#151515] px-4 py-2"
                      }
                    >
                      <Text
                        className={
                          exerciseName === selectedExercise ?
                            "font-semibold text-green-500"
                          : "font-semibold text-neutral-300"
                        }
                      >
                        {exerciseName}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>

                <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
                  <View className="mb-5 flex-row rounded-xl bg-[#0A0A0A] p-1">
                    {(
                      [
                        ["heaviest", "Heaviest set"],
                        ["volume", "Volume"],
                      ] as const
                    ).map(([value, label]) => (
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
                          {label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {chartPoints.length > 0 && (
                    <ExerciseProgressChart
                      key={`${selectedExercise}-${metric}`}
                      points={chartPoints}
                      unit={weightUnit(unitSystem)}
                    />
                  )}
                </View>
              </View>
            )}

            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-white">History</Text>
              <Text className="text-sm text-neutral-500">
                {history.length} {history.length === 1 ? "workout" : "workouts"}
              </Text>
            </View>

            {history.map((item) => (
              <Pressable
                key={item.id}
                onPress={() =>
                  router.push({
                    pathname: "/SessionDetail",
                    params: { sessionId: item.id },
                  })
                }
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

                <View className="mt-5 flex-row border-t border-neutral-800 pt-4">
                  <View className="mr-8">
                    <Text className="text-xs text-neutral-500">DURATION</Text>
                    <Text
                      className="mt-1 text-base font-semibold text-white"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatTime(item.durationSeconds)}
                    </Text>
                  </View>

                  <View className="mr-8">
                    <Text className="text-xs text-neutral-500">SETS</Text>
                    <Text className="mt-1 text-base font-semibold text-white">
                      {item.totalSets}
                    </Text>
                  </View>

                  <View>
                    <Text className="text-xs text-neutral-500">VOLUME</Text>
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
          </View>
        }
      </ScrollView>
    </View>
  );
}
