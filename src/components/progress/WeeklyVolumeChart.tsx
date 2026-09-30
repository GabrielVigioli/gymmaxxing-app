import { View, Text } from "react-native";
import { useState } from "react";
import Svg, { Rect } from "react-native-svg";
import { WeekVolume, percentChange } from "@/utils/progressStats";
import { formatVolume, UnitSystem } from "@/utils/units";

type WeeklyVolumeChartProps = {
  weeks: WeekVolume[];
  unitSystem: UnitSystem;
};

const CHART_HEIGHT = 110;
const BAR_GAP = 8;
const ACTIVE_COLOR = "#22c55e";
const BAR_COLOR = "#14532d";
const EMPTY_COLOR = "#262626";

const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const formatWeek = (weekStart: number) => {
  const date = new Date(weekStart);
  return `${date.getDate()} ${months[date.getMonth()]}`;
};

export default function WeeklyVolumeChart({
  weeks,
  unitSystem,
}: WeeklyVolumeChartProps) {
  const [width, setWidth] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const currentIndex = weeks.length - 1;
  const activeIndex = selectedIndex ?? currentIndex;
  const active = weeks[activeIndex];
  const before = weeks[activeIndex - 1];
  const isCurrentWeek = activeIndex === currentIndex;
  // A semana atual ainda não acabou, então comparar em % enganaria
  const change =
    !isCurrentWeek && before ?
      percentChange(active.volume, before.volume)
    : null;

  const maxVolume = Math.max(...weeks.map((week) => week.volume), 1);
  const barWidth =
    width > 0 ? (width - BAR_GAP * (weeks.length - 1)) / weeks.length : 0;

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <Text className="text-lg font-bold text-white">Weekly volume</Text>

      <View className="mt-3 flex-row items-end justify-between">
        <View className="flex-1 pr-3">
          <Text
            className="text-3xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatVolume(active.volume, unitSystem)}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {isCurrentWeek ?
              "This week"
            : `Week of ${formatWeek(active.weekStart)}`}
            , {active.workouts} {active.workouts === 1 ? "workout" : "workouts"}
          </Text>
        </View>

        {isCurrentWeek && before ?
          <View className="items-end">
            <Text className="text-sm font-semibold text-neutral-300">
              {formatVolume(before.volume, unitSystem)}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">last week</Text>
          </View>
        : change !== null ?
          <View className="items-end">
            <Text
              className={
                change >= 0 ?
                  "text-base font-semibold text-green-500"
                : "text-base font-semibold text-neutral-400"
              }
            >
              {change >= 0 ? "+" : "−"}
              {Math.abs(change)}%
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              vs week before
            </Text>
          </View>
        : null}
      </View>

      <View
        className="mt-5"
        style={{ height: CHART_HEIGHT }}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      >
        {width > 0 && (
          <Svg width={width} height={CHART_HEIGHT}>
            {weeks.map((week, index) => {
              const x = index * (barWidth + BAR_GAP);
              const height =
                week.volume > 0 ?
                  Math.max(6, (week.volume / maxVolume) * CHART_HEIGHT)
                : 3;

              return (
                <Rect
                  key={week.weekStart}
                  x={x}
                  y={CHART_HEIGHT - height}
                  width={barWidth}
                  height={height}
                  rx={4}
                  fill={
                    index === activeIndex ? ACTIVE_COLOR
                    : week.volume > 0 ?
                      BAR_COLOR
                    : EMPTY_COLOR
                  }
                />
              );
            })}

            {/* Área de toque da altura toda, para semanas vazias também */}
            {weeks.map((week, index) => (
              <Rect
                key={`hit-${week.weekStart}`}
                x={index * (barWidth + BAR_GAP)}
                y={0}
                width={barWidth}
                height={CHART_HEIGHT}
                fill="transparent"
                onPress={() => setSelectedIndex(index)}
              />
            ))}
          </Svg>
        )}
      </View>

      <View className="mt-2 flex-row justify-between">
        <Text className="text-xs text-neutral-500">
          {formatWeek(weeks[0].weekStart)}
        </Text>
        <Text className="text-xs text-neutral-500">This week</Text>
      </View>
    </View>
  );
}
