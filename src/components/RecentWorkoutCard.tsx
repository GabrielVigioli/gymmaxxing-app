import { Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatTime } from "@/utils/formatTime";
import { formatSessionDate } from "@/utils/formatSessionDate";
import { useI18n } from "@/i18n";

export type RecentWorkout = {
  pending?: boolean;
  id: string;
  workoutName: string;
  startedAt: string;
  durationSeconds: number;
  totalSets: number;
  averageRpe: number | null;
};

type RecentWorkoutCardProps = {
  recent: RecentWorkout;
  onPress: () => void;
};

export default function RecentWorkoutCard({
  recent,
  onPress,
}: RecentWorkoutCardProps) {
  const { t } = useI18n();

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-5 active:opacity-80"
    >
      <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-green-500/10">
        <Ionicons name="barbell" size={24} color="#22c55e" />
      </View>

      <View className="flex-1">
        <Text className="text-lg font-bold text-white">
          {recent.workoutName}
        </Text>
        <Text className="mt-1 text-sm text-neutral-400">
          {formatSessionDate(recent.startedAt)}
        </Text>
        <Text className="mt-2 text-xs text-neutral-500">
          {t.home.recent.setsIn(
            recent.totalSets,
            formatTime(recent.durationSeconds),
          )}
        </Text>
      </View>

      {recent.averageRpe !== null && (
        <View className="rounded-lg bg-green-500/10 px-2 py-1">
          <Text className="text-xs font-bold text-green-500">
            RPE {recent.averageRpe.toFixed(1)}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
