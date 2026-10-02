import { useCallback, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { CARDIO_ICONS } from "@/components/cardio/cardioIcons";
import { CardioEntry, fetchCardio } from "@/lib/cardio";
import { todayKey } from "@/lib/bodyWeight";
import { usePreferences } from "@/lib/preferences";
import { getWeekStart } from "@/utils/weekStats";
import { distanceUnit, metersToDisplay } from "@/utils/units";
import { useI18n } from "@/i18n";

const formatDuration = (seconds: number) => {
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ?
      `${minutes} min`
    : `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`;
};

// Cardio é um extra: fica no fim da Home, separado da meta e da sequência de
// treinos, e só aparece depois do primeiro registro
export default function CardioSummary() {
  const { t } = useI18n();
  const text = t.home.cardio;
  const { unitSystem } = usePreferences();
  const unit = distanceUnit(unitSystem);
  const [entries, setEntries] = useState<CardioEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchCardio().then((result) => result && setEntries(result));
    }, []),
  );

  if (entries.length === 0) return null;

  const weekStart = todayKey(getWeekStart(new Date()));
  const week = entries.filter((entry) => entry.date >= weekStart);
  const weekSeconds = week.reduce((sum, e) => sum + e.durationSeconds, 0);
  const weekMeters = week.reduce((sum, e) => sum + (e.distanceM ?? 0), 0);
  const last = entries[0];

  return (
    <View className="mt-8">
      <Text className="text-xl font-bold text-white">{text.title}</Text>
      <Text className="mt-1 mb-4 text-sm text-neutral-400">{text.subtitle}</Text>

      <Pressable
        onPress={() => router.navigate("/Progress")}
        accessibilityRole="button"
        className="rounded-3xl border border-neutral-800 bg-[#151515] p-5 active:opacity-80"
      >
        <View className="flex-row items-center">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-neutral-800">
            <Ionicons name={CARDIO_ICONS[last.kind]} size={22} color="#d4d4d4" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-base font-semibold text-white">
              {t.progress.cardio.kinds[last.kind]}
            </Text>
            <Text className="text-sm text-neutral-400">
              {formatDuration(last.durationSeconds)}
              {last.distanceM != null ?
                ` · ${metersToDisplay(last.distanceM, unitSystem)} ${unit}`
              : ""}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#737373" />
        </View>

        <View className="mt-4 flex-row border-t border-neutral-800 pt-4">
          <View className="flex-1">
            <Text className="text-xs text-neutral-500">{text.thisWeek}</Text>
            <Text
              className="mt-0.5 text-xl font-bold text-white"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {week.length > 0 ? formatDuration(weekSeconds) : "--"}
            </Text>
          </View>
          <View className="flex-1">
            <Text className="text-xs text-neutral-500">{text.distance}</Text>
            <Text
              className="mt-0.5 text-xl font-bold text-white"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {weekMeters > 0 ?
                `${metersToDisplay(weekMeters, unitSystem)} ${unit}`
              : "--"}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
