import { View, Text } from "react-native";
import { MuscleWeek, WEEKLY_SETS_TARGET } from "@/utils/progressStats";
import { muscleLabel, tr, useI18n } from "@/i18n";

type WeeklyMuscleSetsProps = {
  muscles: MuscleWeek[];
};

// A barra vai até 25 séries; a faixa clara marca a meta de 10 a 20
const BAR_MAX = 25;
const BELOW_COLOR = "#f59e0b";
const IN_RANGE_COLOR = "#22c55e";
const ABOVE_COLOR = "#38bdf8";

const formatSets = (value: number) => String(Math.round(value * 10) / 10);

const getStatus = (sets: number) => {
  const labels = tr().progress.muscleSets;
  if (sets < WEEKLY_SETS_TARGET.min)
    return { label: labels.below, color: BELOW_COLOR };
  if (sets <= WEEKLY_SETS_TARGET.max) {
    return { label: labels.onTarget, color: IN_RANGE_COLOR };
  }
  return { label: labels.above, color: ABOVE_COLOR };
};

export default function WeeklyMuscleSets({ muscles }: WeeklyMuscleSetsProps) {
  const { t } = useI18n();
  const bandLeft = (WEEKLY_SETS_TARGET.min / BAR_MAX) * 100;
  const bandWidth =
    ((WEEKLY_SETS_TARGET.max - WEEKLY_SETS_TARGET.min) / BAR_MAX) * 100;

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <Text className="text-lg font-bold text-white">
        {t.progress.muscleSets.title}
      </Text>
      <Text className="mb-5 mt-1 text-sm text-neutral-400">
        {t.progress.muscleSets.hint(
          WEEKLY_SETS_TARGET.min,
          WEEKLY_SETS_TARGET.max,
        )}
      </Text>

      {muscles.map(({ group, thisWeek, lastWeek }) => {
        const status = getStatus(thisWeek);

        return (
          <View key={group} className="mb-4">
            <View className="mb-1.5 flex-row items-baseline justify-between">
              <Text className="text-sm font-semibold text-white">
                {muscleLabel(group)}
              </Text>
              <Text
                className="text-sm text-neutral-400"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                <Text className="font-semibold" style={{ color: status.color }}>
                  {formatSets(thisWeek)}
                </Text>
                {`  ·  ${status.label}`}
              </Text>
            </View>

            <View className="h-2 overflow-hidden rounded-full bg-[#262626]">
              <View
                className="absolute h-2 bg-neutral-700"
                style={{ left: `${bandLeft}%`, width: `${bandWidth}%` }}
              />
              <View
                className="h-2 rounded-full"
                style={{
                  width: `${Math.min(1, thisWeek / BAR_MAX) * 100}%`,
                  backgroundColor: status.color,
                }}
              />
            </View>

            <Text className="mt-1 text-xs text-neutral-500">
              {t.progress.muscleSets.lastWeek(formatSets(lastWeek))}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
