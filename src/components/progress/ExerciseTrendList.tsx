import { View, Text } from "react-native";
import { isBodyweight } from "@/data/exercises";
import { exerciseLabel, useI18n } from "@/i18n";
import { ExerciseTrend, StatSet, Trend } from "@/utils/progressBreakdown";
import { UnitSystem, formatLoad } from "@/utils/units";

type ExerciseTrendListProps = {
  items: (ExerciseTrend & { primary?: boolean })[];
  unitSystem: UnitSystem;
};

// Seta + palavra: a direção não depende só da cor
const TREND_STYLE: Record<Trend, { glyph: string; className: string }> = {
  up: { glyph: "▲", className: "text-green-500" },
  down: { glyph: "▼", className: "text-neutral-400" },
  same: { glyph: "=", className: "text-neutral-500" },
  new: { glyph: "", className: "text-neutral-500" },
};

export default function ExerciseTrendList({
  items,
  unitSystem,
}: ExerciseTrendListProps) {
  const { t } = useI18n();
  const formatSet = (name: string, set: StatSet) =>
    `${formatLoad(set.weight, unitSystem, isBodyweight(name))} × ${set.reps}`;

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] px-5">
      {items.map((item, index) => {
        const style = TREND_STYLE[item.trend];
        return (
          <View
            key={`${item.name}-${index}`}
            className={`flex-row items-center py-4 ${index > 0 ? "border-t border-neutral-800" : ""}`}
          >
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-white">
                {exerciseLabel(item.name)}
                {item.primary === false && (
                  <Text className="text-xs font-normal text-neutral-500">
                    {"  "}
                    {t.progress.byMuscle.helps}
                  </Text>
                )}
              </Text>
              <Text
                className="mt-1 text-sm text-neutral-300"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {formatSet(item.name, item.latest)}
                {item.previous && (
                  <Text className="text-neutral-500">
                    {"   "}
                    {t.progress.trend.before(
                      formatSet(item.name, item.previous),
                    )}
                  </Text>
                )}
              </Text>
            </View>
            <Text className={`text-sm font-semibold ${style.className}`}>
              {style.glyph ? `${style.glyph} ` : ""}
              {t.progress.trend[item.trend]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
