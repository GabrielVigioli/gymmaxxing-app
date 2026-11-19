import { View, Text, Pressable } from "react-native";
import { useMemo, useState } from "react";
import ChoiceChips from "@/components/progress/ChoiceChips";
import ExerciseProgressChart from "@/components/progress/ExerciseProgressChart";
import ExerciseTrendList from "@/components/progress/ExerciseTrendList";
import { useI18n } from "@/i18n";
import { formatSessionDate } from "@/utils/formatSessionDate";
import { formatTime } from "@/utils/formatTime";
import {
  StatSession,
  compareLastTwoSessions,
  groupByWorkout,
  workoutKey,
} from "@/utils/progressBreakdown";
import { UnitSystem, formatVolume, kgToLbs, weightUnit } from "@/utils/units";

type WorkoutProgressProps = {
  sessions: StatSession[];
  unitSystem: UnitSystem;
  onOpenSession: (sessionId: string) => void;
};

type Metric = "volume" | "duration";
const METRICS: Metric[] = ["volume", "duration"];
const PAGE_SIZE = 5;

// Progresso de um treino salvo: sessões ao longo do tempo, melhor série de
// cada exercício contra a vez anterior e a lista de sessões
export default function WorkoutProgress({
  sessions,
  unitSystem,
  onOpenSession,
}: WorkoutProgressProps) {
  const { t } = useI18n();
  const groups = useMemo(() => groupByWorkout(sessions), [sessions]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [metric, setMetric] = useState<Metric>("volume");
  const [visible, setVisible] = useState(PAGE_SIZE);

  // Treino apagado ou ainda não escolhido: o feito mais recentemente
  const group = groups.find((item) => item.key === selectedKey) ?? groups[0];
  const groupSessions = useMemo(
    () =>
      group ?
        sessions.filter((session) => workoutKey(session) === group.key)
      : [],
    [sessions, group],
  );
  const trends = useMemo(
    () => compareLastTwoSessions(groupSessions),
    [groupSessions],
  );

  if (!group) return null;

  const points = group.sessions.map((session) => ({
    sessionId: session.id,
    date: session.startedAt,
    value:
      metric === "volume" ?
        unitSystem === "imperial" ?
          kgToLbs(session.volume)
        : session.volume
      : Math.round(session.durationSeconds / 60),
  }));
  const newestFirst = [...group.sessions].reverse();

  return (
    <View>
      <ChoiceChips
        items={groups.map((item) => ({
          key: item.key,
          label: item.name,
          count: item.sessions.length,
        }))}
        selected={group.key}
        onSelect={(key) => {
          setSelectedKey(key);
          setVisible(PAGE_SIZE);
        }}
      />

      <View className="mb-8 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
        <View className="flex-row rounded-xl bg-[#0A0A0A] p-1">
          {METRICS.map((value) => (
            <Pressable
              key={value}
              onPress={() => setMetric(value)}
              accessibilityRole="button"
              accessibilityState={{ selected: metric === value }}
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
                {t.progress.byWorkout[metric]}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text className="mb-5 mt-2 text-xs text-neutral-500">
          {t.progress.byWorkout[`${metric}Hint`]}
        </Text>

        <ExerciseProgressChart
          key={`${group.key}-${metric}`}
          points={points}
          unit={metric === "volume" ? weightUnit(unitSystem) : t.progress.byWorkout.min}
          onOpenSession={onOpenSession}
          highlightBest={metric === "volume"}
          neutralChange={metric === "duration"}
        />
      </View>

      {trends.length > 0 && (
        <View className="mb-8">
          <Text className="mb-1 text-xl font-bold text-white">
            {t.progress.byWorkout.lastVsBefore}
          </Text>
          <Text className="mb-4 text-sm text-neutral-400">
            {t.progress.byWorkout.lastVsBeforeHint}
          </Text>
          <ExerciseTrendList items={trends} unitSystem={unitSystem} />
        </View>
      )}

      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-xl font-bold text-white">
          {t.progress.byWorkout.sessions}
        </Text>
        <Text className="text-sm text-neutral-500">
          {t.common.workouts(group.sessions.length)}
        </Text>
      </View>

      <View className="rounded-3xl border border-neutral-800 bg-[#151515] px-5">
        {newestFirst.slice(0, visible).map((session, index) => (
          <Pressable
            key={session.id}
            onPress={() => onOpenSession(session.id)}
            accessibilityRole="button"
            className={`min-h-[56px] flex-row items-center py-4 active:opacity-70 ${index > 0 ? "border-t border-neutral-800" : ""}`}
          >
            <Text className="flex-1 text-base font-semibold text-white">
              {formatSessionDate(session.startedAt)}
            </Text>
            <Text
              className="mr-4 text-sm text-neutral-400"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatTime(session.durationSeconds)}
            </Text>
            <Text
              className="text-sm font-semibold text-green-500"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {formatVolume(session.volume, unitSystem)}
            </Text>
            <Text className="ml-3 text-xl text-neutral-500">›</Text>
          </Pressable>
        ))}
      </View>

      {newestFirst.length > visible && (
        <Pressable
          onPress={() => setVisible((prev) => prev + PAGE_SIZE)}
          className="mt-4 rounded-2xl border border-neutral-800 py-4 active:opacity-70"
        >
          <Text className="text-center text-base font-semibold text-neutral-300">
            {t.progress.showMore(newestFirst.length - visible)}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
