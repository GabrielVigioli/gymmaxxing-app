import { View, Text } from "react-native";
import { useState } from "react";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { formatSessionDate } from "@/utils/formatSessionDate";

export type ChartPoint = {
  date: string;
  value: number;
};

type ExerciseProgressChartProps = {
  points: ChartPoint[];
  unit: string;
};

const CHART_HEIGHT = 180;
const PADDING_TOP = 16;
const PADDING_BOTTOM = 16;
const PADDING_X = 12;
const LINE_COLOR = "#22c55e";
const GRID_COLOR = "#262626";
const SURFACE_COLOR = "#151515";

const formatValue = (value: number, unit: string) => {
  const rounded = Math.round(value * 10) / 10;
  const text =
    Number.isInteger(rounded) ? rounded.toLocaleString() : rounded.toFixed(1);
  return `${text} ${unit}`;
};

export default function ExerciseProgressChart({
  points,
  unit,
}: ExerciseProgressChartProps) {
  const [width, setWidth] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const activeIndex = selectedIndex ?? points.length - 1;
  const active = points[activeIndex];
  const first = points[0];
  const change = active.value - first.value;

  const values = points.map((point) => point.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const spread = rawMax - rawMin || Math.max(rawMax * 0.1, 5);
  const yMin = Math.max(0, rawMin - spread * 0.2);
  const yMax = rawMax + spread * 0.2;

  const times = points.map((point) => new Date(point.date).getTime());
  const tMin = Math.min(...times);
  const tMax = Math.max(...times);

  const plotWidth = Math.max(0, width - PADDING_X * 2);
  const plotHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;

  const toX = (time: number) =>
    tMax === tMin ?
      PADDING_X + plotWidth / 2
    : PADDING_X + ((time - tMin) / (tMax - tMin)) * plotWidth;
  const toY = (value: number) =>
    PADDING_TOP + (1 - (value - yMin) / (yMax - yMin)) * plotHeight;

  const coords = points.map((point, index) => ({
    x: toX(times[index]),
    y: toY(point.value),
  }));

  const linePath = coords
    .map((coord, index) => `${index === 0 ? "M" : "L"} ${coord.x} ${coord.y}`)
    .join(" ");

  const gridValues = [yMax, (yMax + yMin) / 2, yMin];

  return (
    <View>
      <View className="mb-4 flex-row items-end justify-between">
        <View>
          <Text
            className="text-3xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatValue(active.value, unit)}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {formatSessionDate(active.date)}
          </Text>
        </View>

        {points.length > 1 && activeIndex > 0 && (
          <Text
            className={
              change >= 0 ?
                "text-sm font-semibold text-green-500"
              : "text-sm font-semibold text-neutral-400"
            }
          >
            {change >= 0 ? "+" : "−"}
            {formatValue(Math.abs(change), unit)} since first
          </Text>
        )}
      </View>

      <View
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ height: CHART_HEIGHT }}
      >
        {width > 0 && (
          <Svg width={width} height={CHART_HEIGHT}>
            {gridValues.map((value) => (
              <Line
                key={value}
                x1={PADDING_X}
                x2={width - PADDING_X}
                y1={toY(value)}
                y2={toY(value)}
                stroke={GRID_COLOR}
                strokeWidth={1}
              />
            ))}

            {coords.length > 1 && (
              <Path
                d={linePath}
                stroke={LINE_COLOR}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                fill="none"
              />
            )}

            {coords.map((coord, index) => (
              <Circle
                key={points[index].date}
                cx={coord.x}
                cy={coord.y}
                r={index === activeIndex ? 6 : 4}
                fill={LINE_COLOR}
                stroke={SURFACE_COLOR}
                strokeWidth={2}
              />
            ))}

            {coords.map((coord, index) => (
              <Circle
                key={`hit-${points[index].date}`}
                cx={coord.x}
                cy={coord.y}
                r={20}
                fill="transparent"
                onPress={() => setSelectedIndex(index)}
              />
            ))}
          </Svg>
        )}
      </View>

      <View className="mt-2 flex-row justify-between px-3">
        <Text className="text-xs text-neutral-500">
          {formatSessionDate(first.date)}
        </Text>
        {points.length > 1 && (
          <Text className="text-xs text-neutral-500">
            {formatSessionDate(points[points.length - 1].date)}
          </Text>
        )}
      </View>

      {points.length === 1 && (
        <Text className="mt-3 text-center text-sm text-neutral-500">
          Do this exercise again to see your trend.
        </Text>
      )}
    </View>
  );
}
