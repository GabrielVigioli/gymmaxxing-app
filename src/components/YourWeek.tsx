import { Week } from "@/types/week";
import { View, Text } from "react-native";
import { usePreferences } from "@/lib/preferences";
import { kgToLbs, weightUnit } from "@/utils/units";
import { useI18n } from "@/i18n";

type WeekProps = {
  week: Week;
};

export default function YourWeek({ week }: WeekProps) {
  const { unitSystem } = usePreferences();
  const { t } = useI18n();
  const volume = Math.round(
    unitSystem === "imperial" ? kgToLbs(week.totalVolume) : week.totalVolume,
  );

  return (
    <View className="flex-row gap-3">
      <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-green-500/10">
          <Text className="text-lg">🏋️‍♀️</Text>
        </View>

        <Text className="text-xl font-bold text-white">
          {week.workoutsThisWeek}
        </Text>

        <Text className="mt-1 text-center text-xs text-neutral-500">
          {t.home.week.workouts(week.workoutsThisWeek)}
        </Text>
      </View>

      <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-blue-500/10">
          <Text className="text-lg">📊</Text>
        </View>

        <Text className="text-xl font-bold text-white">
          {volume.toLocaleString()}
        </Text>

        <Text className="mt-1 text-center text-xs text-neutral-500">
          {t.home.week.volume(weightUnit(unitSystem))}
        </Text>
      </View>

      <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] p-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-orange-500/10">
          <Text className="text-lg">🔥</Text>
        </View>

        <Text className="text-xl font-bold text-white">{week.streak}</Text>

        <Text className="mt-1 text-center text-xs text-neutral-500">
          {t.home.week.streak}
        </Text>
      </View>
    </View>
  );
}
