import { View, Text } from "react-native";
import { useState } from "react";
import Svg, { Rect } from "react-native-svg";
import {
  WeekVolume,
  percentChange,
  trimLeadingEmptyWeeks,
} from "@/utils/progressStats";
import { formatVolume, UnitSystem } from "@/utils/units";
import { tr, useI18n } from "@/i18n";

type WeeklyVolumeChartProps = {
  // A janela toda (ex.: 8 semanas); as vazias antes do primeiro treino somem
  weeks: WeekVolume[];
  unitSystem: UnitSystem;
  // Por músculo o mesmo gráfico mostra séries; sem isso é volume
  title?: string;
  formatValue?: (value: number) => string;
};

const CHART_HEIGHT = 110;
const BAR_GAP = 8;
const ACTIVE_COLOR = "#22c55e";
const BAR_COLOR = "#14532d";
const EMPTY_COLOR = "#262626";
const LABEL_WIDTH = 80;

const formatWeek = (weekStart: number) => {
  const date = new Date(weekStart);
  const { dates, progress } = tr();
  return progress.weeklyVolume.dayMonth(
    date.getDate(),
    dates.monthsShort[date.getMonth()],
  );
};

export default function WeeklyVolumeChart({
  weeks: allWeeks,
  unitSystem,
  title,
  formatValue = (value) => formatVolume(value, unitSystem),
}: WeeklyVolumeChartProps) {
  const { t } = useI18n();
  // As barras mantêm a largura da janela toda e crescem da esquerda,
  // então a primeira semana registrada fica no começo, não no fim
  const slots = allWeeks.length;
  const weeks = trimLeadingEmptyWeeks(allWeeks);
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
  const barWidth = width > 0 ? (width - BAR_GAP * (slots - 1)) / slots : 0;
  const barCenter = (index: number) =>
    index * (barWidth + BAR_GAP) + barWidth / 2;

  // "This week" fica embaixo da barra da semana atual, sem sair do card
  const currentLabelLeft = Math.min(
    Math.max(0, barCenter(currentIndex) - LABEL_WIDTH / 2),
    Math.max(0, width - LABEL_WIDTH),
  );
  const currentLabelAlign =
    currentLabelLeft === 0 ? "left"
    : currentLabelLeft === width - LABEL_WIDTH ? "right"
    : "center";

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <Text className="text-lg font-bold text-white">
        {title ?? t.progress.weeklyVolume.title}
      </Text>

      <View className="mt-3 flex-row items-end justify-between">
        <View className="flex-1 pr-3">
          <Text
            className="text-3xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatValue(active.volume)}
          </Text>
          <Text className="mt-1 text-sm text-neutral-500">
            {isCurrentWeek ?
              t.progress.weeklyVolume.thisWeek
            : t.progress.weeklyVolume.weekOf(formatWeek(active.weekStart))}
            , {t.common.workouts(active.workouts)}
          </Text>
        </View>

        {isCurrentWeek && before ?
          <View className="items-end">
            <Text className="text-sm font-semibold text-neutral-300">
              {formatValue(before.volume)}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              {t.progress.weeklyVolume.lastWeek}
            </Text>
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
              {t.progress.weeklyVolume.vsWeekBefore}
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

      <View className="mt-2 h-4">
        {/* Com 2 barras os dois rótulos ficariam um em cima do outro */}
        {weeks.length > 2 && (
          <Text className="absolute left-0 text-xs text-neutral-500">
            {formatWeek(weeks[0].weekStart)}
          </Text>
        )}
        {width > 0 && (
          <Text
            className="absolute text-xs text-neutral-500"
            style={{
              left: currentLabelLeft,
              width: LABEL_WIDTH,
              textAlign: currentLabelAlign,
            }}
          >
            {t.progress.weeklyVolume.thisWeek}
          </Text>
        )}
      </View>
    </View>
  );
}
