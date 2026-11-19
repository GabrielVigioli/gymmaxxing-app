import { View, Text, Pressable } from "react-native";
import { useState } from "react";
import { useI18n } from "@/i18n";

type CalendarSession = {
  id: string;
  startedAt: string;
  workoutName?: string;
};

type WorkoutCalendarProps = {
  sessions: CalendarSession[];
  onDayPress: (sessionId: string) => void;
};

const MAX_CELL_SIZE = 36;


const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export default function WorkoutCalendar({
  sessions,
  onDayPress,
}: WorkoutCalendarProps) {
  const { t } = useI18n();
  // A grade começa na segunda-feira
  const weekdayLabels = [
    ...t.dates.weekdaysNarrow.slice(1),
    t.dates.weekdaysNarrow[0],
  ];
  const today = new Date();
  const [monthOffset, setMonthOffset] = useState(0);
  const [gridWidth, setGridWidth] = useState(0);
  // Dia com mais de um treino: lista os treinos dele embaixo da grade
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const cellSize = Math.min(MAX_CELL_SIZE, Math.floor(gridWidth / 7));

  const shown = new Date(
    today.getFullYear(),
    today.getMonth() + monthOffset,
    1,
  );
  const year = shown.getFullYear();
  const month = shown.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingBlanks = (shown.getDay() + 6) % 7;

  const sessionsByDay = new Map<string, CalendarSession[]>();
  sessions.forEach((session) => {
    const key = dayKey(new Date(session.startedAt));
    sessionsByDay.set(key, [...(sessionsByDay.get(key) ?? []), session]);
  });

  const workoutsThisMonth = sessions.filter((session) => {
    const date = new Date(session.startedAt);
    return date.getFullYear() === year && date.getMonth() === month;
  }).length;

  const cells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <View className="mb-4 flex-row items-center justify-between">
        <Pressable
          onPress={() => {
            setMonthOffset((prev) => prev - 1);
            setPickedDay(null);
          }}
          className="h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <View className="items-center">
          <Text className="text-base font-bold text-white">
            {t.dates.months[month]} {year}
          </Text>
          <Text className="mt-0.5 text-xs text-neutral-500">
            {t.common.workouts(workoutsThisMonth)}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            setMonthOffset((prev) => Math.min(0, prev + 1));
            setPickedDay(null);
          }}
          disabled={monthOffset === 0}
          className={
            monthOffset === 0
              ? "h-9 w-9 items-center justify-center rounded-full bg-neutral-800 opacity-30"
              : "h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          }
        >
          <Text className="text-lg font-bold text-white">›</Text>
        </Pressable>
      </View>

      <View onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
        <View style={{ width: cellSize * 7, alignSelf: "center" }}>
          <View className="mb-1 flex-row">
            {weekdayLabels.map((label, index) => (
              <Text
                key={`${label}-${index}`}
                style={{ width: cellSize }}
                className="text-center text-xs font-semibold text-neutral-500"
              >
                {label}
              </Text>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {cellSize > 0 &&
              cells.map((day, index) => {
                if (day === null) {
                  return (
                    <View
                      key={`blank-${index}`}
                      style={{ width: cellSize, height: cellSize }}
                    />
                  );
                }

                const date = new Date(year, month, day);
                const daySessions = sessionsByDay.get(dayKey(date)) ?? [];
                const trained = daySessions.length > 0;
                const isToday = dayKey(date) === dayKey(today);
                const isFuture = date > today;

                return (
                  <View
                    key={day}
                    className="p-0.5"
                    style={{ width: cellSize, height: cellSize }}
                  >
                    <Pressable
                      disabled={!trained}
                      onPress={() =>
                        daySessions.length === 1 ?
                          onDayPress(daySessions[0].id)
                        : setPickedDay(dayKey(date))
                      }
                      className={
                        trained
                          ? "flex-1 items-center justify-center rounded-full bg-green-500 active:opacity-80"
                          : isToday
                            ? "flex-1 items-center justify-center rounded-full border border-neutral-500"
                            : "flex-1 items-center justify-center rounded-full"
                      }
                    >
                      <Text
                        className={
                          trained
                            ? "text-xs font-bold text-white"
                            : isFuture
                              ? "text-xs text-neutral-700"
                              : "text-xs text-neutral-400"
                        }
                      >
                        {day}
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
          </View>
        </View>
      </View>

      {pickedDay &&
        (sessionsByDay.get(pickedDay) ?? []).map((session) => {
          const date = new Date(session.startedAt);
          const time = `${date.getHours()}:${String(date.getMinutes()).padStart(2, "0")}`;
          return (
            <Pressable
              key={session.id}
              onPress={() => onDayPress(session.id)}
              accessibilityRole="button"
              className="mt-3 flex-row items-center justify-between rounded-xl bg-neutral-800 px-4 py-3 active:opacity-70"
            >
              <Text className="flex-1 text-sm font-semibold text-white" numberOfLines={1}>
                {session.workoutName}
              </Text>
              <Text className="ml-3 text-sm text-neutral-400">{time} ›</Text>
            </Pressable>
          );
        })}
    </View>
  );
}
