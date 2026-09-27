import { Week } from "@/types/week";
import { View, Text } from "react-native";

type WeekProps = {
  week: Week;
};

export default function YourWeek({ week }: WeekProps) {
  return (
    <View className="flex-row gap-3">
      <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] py-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-green-500/10">
          <Text className="text-lg">🏋️‍♀️</Text>
        </View>

        <Text className="text-xl font-bold text-white">
          {week.workoutsThisWeek}
        </Text>

        <Text className="mt-1 text-xs text-neutral-500">
          {week.workoutsThisWeek === 1 ? "Workout" : "Workouts"}
        </Text>
      </View>

      <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] py-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-blue-500/10">
          <Text className="text-lg">📊</Text>
        </View>

        <Text className="text-xl font-bold text-white">
          {week.totalVolume}
        </Text>

        <Text className="mt-1 text-xs text-neutral-500">Kg Volume</Text>
      </View>

      <View className="flex-1 items-center rounded-2xl border border-neutral-800 bg-[#151515] py-5">
        <View className="mb-2 h-10 w-10 items-center justify-center rounded-full bg-orange-500/10">
          <Text className="text-lg">🔥</Text>
        </View>

        <Text className="text-xl font-bold text-white">{week.streak}</Text>

        <Text className="mt-1 text-xs text-neutral-500">Streak</Text>
      </View>
    </View>
  );
}
