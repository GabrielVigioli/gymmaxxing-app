import { View, Text, Pressable } from "react-native";
import { useState } from "react";
import Svg, { Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { formatSessionDate } from "@/utils/formatSessionDate";
import { getLanguage, useI18n } from "@/i18n";

export type ChartPoint = {
  sessionId: string;
  date: string;
  value: number;
};

type ExerciseProgressChartProps = {
  points: ChartPoint[];
  unit: string;
  // Sem isso não aparece o "View ›" (ex.: peso corporal)
  onOpenSession?: (sessionId: string) => void;
  // Recorde só faz sentido para carga; no peso corporal fica desligado
  highlightBest?: boolean;
  formatDate?: (iso: string) => string;
  countLabel?: string;
  singlePointHint?: string;
  // Medidas: a direção boa depende do objetivo, então sem verde
  neutralChange?: boolean;
};

const CHART_HEIGHT = 180;
const PADDING_TOP = 16;
const PADDING_BOTTOM = 16;
const PADDING_X = 12;
const LINE_COLOR = "#22c55e";
const BEST_COLOR = "#f59e0b";
const GRID_COLOR = "#262626";
const LABEL_COLOR = "#737373";
const SURFACE_COLOR = "#151515";

const formatValue = (value: number, unit: string) => {
  const rounded = Math.round(value * 10) / 10;
  const text =
    Number.isInteger(rounded) ? rounded.toLocaleString(getLanguage()) : rounded.toFixed(1);
  return `${text} ${unit}`;
};

const formatAxisValue = (value: number) => Math.round(value).toLocaleString(getLanguage());

export default function ExerciseProgressChart({
  points,
  unit,
  onOpenSession,
  highlightBest = true,
  formatDate = formatSessionDate,
  countLabel,
  singlePointHint,
  neutralChange = false,
}: ExerciseProgressChartProps) {
  const { t } = useI18n();
  const [width, setWidth] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const activeIndex = selectedIndex ?? points.length - 1;
  const active = points[activeIndex];
  const first = points[0];
  const change = active.value - first.value;
  // Em empate, o mais recente é o recorde
  const bestIndex = points.reduce(
    (best, point, index) => (point.value >= points[best].value ? index : best),
    0,
  );
  const best = points[bestIndex];
  const showBest = highlightBest && points.length > 1;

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
        <View className="flex-1 pr-3">
          <Text
            className="text-3xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatValue(active.value, unit)}
          </Text>
          <Pressable
            onPress={() => onOpenSession?.(active.sessionId)}
            disabled={!onOpenSession}
            hitSlop={8}
            className="mt-1 active:opacity-70"
          >
            <Text className="text-sm text-neutral-500">
              {formatDate(active.date)}
              {showBest && activeIndex === bestIndex ? t.progress.chart.best : ""}
              {onOpenSession && (
                <Text className="text-neutral-400">{t.progress.chart.view}</Text>
              )}
            </Text>
          </Pressable>
        </View>

        {points.length > 1 && activeIndex > 0 && (
          <View className="items-end">
            <Text
              className={
                change >= 0 && !neutralChange ?
                  "text-base font-semibold text-green-500"
                : "text-base font-semibold text-neutral-400"
              }
            >
              {change >= 0 ? "+" : "−"}
              {formatValue(Math.abs(change), unit)}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              {t.progress.chart.sinceFirst}
            </Text>
          </View>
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

            {gridValues.map((value) => (
              <SvgText
                key={`label-${value}`}
                x={width - PADDING_X}
                y={toY(value) - 4}
                fontSize={10}
                fill={LABEL_COLOR}
                textAnchor="end"
              >
                {formatAxisValue(value)}
              </SvgText>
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
                fill={showBest && index === bestIndex ? BEST_COLOR : LINE_COLOR}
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
          {formatDate(first.date)}
        </Text>
        {points.length > 1 && (
          <Text className="text-xs text-neutral-500">
            {formatDate(points[points.length - 1].date)}
          </Text>
        )}
      </View>

      {points.length > 1 && (
        <View className="mt-3 flex-row items-center justify-center gap-4">
          {showBest && (
            <View className="flex-row items-center gap-1.5">
              <View
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: BEST_COLOR }}
              />
              <Text className="text-xs text-neutral-500">
                {t.progress.chart.bestValue(formatValue(best.value, unit))}
              </Text>
            </View>
          )}
          <Text className="text-xs text-neutral-500">
            {t.progress.chart.tapPoint(
              points.length,
              countLabel ?? t.progress.chart.sessions,
            )}
          </Text>
        </View>
      )}

      {points.length === 1 && (
        <Text className="mt-3 text-center text-sm text-neutral-500">
          {singlePointHint ?? t.progress.chart.againForTrend}
        </Text>
      )}
    </View>
  );
}
