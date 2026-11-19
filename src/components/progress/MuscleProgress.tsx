import { View, Text } from "react-native";
import { useMemo, useState } from "react";
import ChoiceChips from "@/components/progress/ChoiceChips";
import ExerciseTrendList from "@/components/progress/ExerciseTrendList";
import WeeklyVolumeChart from "@/components/progress/WeeklyVolumeChart";
import { muscleLabel, useI18n } from "@/i18n";
import {
  StatSession,
  computeMuscleExerciseTrends,
  computeMuscleWeeks,
  trainedMuscles,
} from "@/utils/progressBreakdown";
import { UnitSystem } from "@/utils/units";

type MuscleProgressProps = {
  sessions: StatSession[];
  unitSystem: UnitSystem;
};

const WEEKS = 12;

// Séries com indiretas podem ser fracionadas: 7,5
const formatSets = (value: number) => Math.round(value * 10) / 10;

// Progresso de um músculo: séries e volume por semana em 12 semanas e os
// exercícios que o trabalharam
export default function MuscleProgress({
  sessions,
  unitSystem,
}: MuscleProgressProps) {
  const { t } = useI18n();
  const muscles = useMemo(() => trainedMuscles(sessions, WEEKS), [sessions]);
  const [selected, setSelected] = useState<string | null>(null);
  // Músculo que sumiu da janela ou ainda não escolhido: o mais treinado
  const muscle = selected && muscles.includes(selected) ? selected : muscles[0];

  const weeks = useMemo(
    () => (muscle ? computeMuscleWeeks(sessions, muscle, WEEKS) : null),
    [sessions, muscle],
  );
  const trends = useMemo(
    () =>
      muscle ? computeMuscleExerciseTrends(sessions, muscle, WEEKS) : [],
    [sessions, muscle],
  );

  if (!muscle || !weeks) {
    return (
      <Text className="py-6 text-center text-sm text-neutral-500">
        {t.progress.byMuscle.empty(WEEKS)}
      </Text>
    );
  }

  return (
    <View>
      <ChoiceChips
        items={muscles.map((item) => ({ key: item, label: muscleLabel(item) }))}
        selected={muscle}
        onSelect={setSelected}
      />
      <Text className="mb-4 text-sm text-neutral-400">
        {t.progress.byMuscle.hint(WEEKS)}
      </Text>

      <View className="mb-4">
        <WeeklyVolumeChart
          key={`sets-${muscle}`}
          weeks={weeks.sets}
          unitSystem={unitSystem}
          title={t.progress.byMuscle.setsTitle}
          formatValue={(value) => t.common.sets(formatSets(value))}
        />
      </View>
      {/* Só peso do corpo sem carga extra: volume 0, o gráfico não diria nada */}
      {weeks.volume.some((week) => week.volume > 0) && (
        <View className="mb-4">
          <WeeklyVolumeChart
            key={`volume-${muscle}`}
            weeks={weeks.volume}
            unitSystem={unitSystem}
          />
        </View>
      )}

      {trends.length > 0 && (
        <>
          <Text className="mb-1 mt-4 text-xl font-bold text-white">
            {t.progress.byMuscle.exercises}
          </Text>
          <Text className="mb-4 text-sm text-neutral-400">
            {t.progress.byMuscle.exercisesHint}
          </Text>
          <ExerciseTrendList items={trends} unitSystem={unitSystem} />
        </>
      )}
    </View>
  );
}
