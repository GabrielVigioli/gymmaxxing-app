import { useEffect, useState } from "react";
import { View, Text, Pressable, Switch } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import {
  DEFAULT_GOAL,
  MAX_GOAL,
  WeeklyGoal,
  loadWeeklyGoal,
  refreshReminders,
  saveWeeklyGoal,
} from "@/lib/weeklyGoal";
import { useI18n } from "@/i18n";

const TIME_STEP_MINUTES = 30;

const pad = (value: number) => String(value).padStart(2, "0");

function RoundButton({
  icon,
  onPress,
  label,
}: {
  icon: "add" | "remove";
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      className="h-10 w-10 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
    >
      <Ionicons name={icon} size={20} color="#fff" />
    </Pressable>
  );
}

// Meta de treinos por semana e lembrete diário opcional
export default function WeeklyGoalCard() {
  const { t } = useI18n();
  const text = t.profile.goal;
  const [goal, setGoal] = useState<WeeklyGoal>(DEFAULT_GOAL);

  useEffect(() => {
    loadWeeklyGoal().then(setGoal);
  }, []);

  const update = (patch: Partial<WeeklyGoal>) => {
    const next = { ...goal, ...patch };
    setGoal(next);
    saveWeeklyGoal(next).then(refreshReminders);
  };

  const shiftTime = (direction: 1 | -1) => {
    const total = goal.hour * 60 + goal.minute + direction * TIME_STEP_MINUTES;
    const wrapped = (total + 24 * 60) % (24 * 60);
    update({ hour: Math.floor(wrapped / 60), minute: wrapped % 60 });
  };

  return (
    <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="flex-row items-center">
        <Ionicons name="flag" size={20} color="#a3a3a3" />
        <Text className="ml-2 text-lg font-bold text-white">{text.title}</Text>
      </View>
      <Text className="mt-1 mb-4 text-sm text-neutral-400">{text.subtitle}</Text>

      <View className="flex-row items-center justify-between">
        <RoundButton
          icon="remove"
          label={text.less}
          onPress={() => update({ perWeek: Math.max(0, goal.perWeek - 1) })}
        />
        <View className="mx-3 flex-1 items-center">
          <Text
            className="text-3xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {goal.perWeek === 0 ? text.off : goal.perWeek}
          </Text>
          {goal.perWeek > 0 && (
            <Text className="w-full text-center text-xs text-neutral-500">
              {text.perWeek(goal.perWeek)}
            </Text>
          )}
        </View>
        <RoundButton
          icon="add"
          label={text.more}
          onPress={() =>
            update({ perWeek: Math.min(MAX_GOAL, goal.perWeek + 1) })
          }
        />
      </View>

      {goal.perWeek > 0 && (
        <>
          <View className="my-4 h-px bg-neutral-800" />

          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-base font-semibold text-white">
                {text.reminder}
              </Text>
              <Text className="mt-0.5 text-xs text-neutral-500">
                {text.reminderHint}
              </Text>
            </View>
            <Switch
              value={goal.reminder}
              onValueChange={(value) => update({ reminder: value })}
              trackColor={{ false: "#404040", true: "#16a34a" }}
              thumbColor="#fff"
            />
          </View>

          {goal.reminder && (
            <View className="mt-4 flex-row items-center justify-between">
              <RoundButton
                icon="remove"
                label={text.earlier}
                onPress={() => shiftTime(-1)}
              />
              <Text
                className="text-2xl font-bold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {pad(goal.hour)}:{pad(goal.minute)}
              </Text>
              <RoundButton
                icon="add"
                label={text.later}
                onPress={() => shiftTime(1)}
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}
