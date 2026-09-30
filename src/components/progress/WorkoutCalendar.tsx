import { View, Text, Pressable } from "react-native";
import { useState } from "react";

type CalendarSession = {
  id: string;
  startedAt: string;
};

type WorkoutCalendarProps = {
  sessions: CalendarSession[];
  onDayPress: (sessionId: string) => void;
};

const MAX_CELL_SIZE = 36;

const weekdayLabels = ["M", "T", "W", "T", "F", "S", "S"];
const monthNames = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

export default function WorkoutCalendar({
  sessions,
  onDayPress,
}: WorkoutCalendarProps) {
  const today = new Date();
  const [monthOffset, setMonthOffset] = useState(0);
  const [gridWidth, setGridWidth] = useState(0);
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
          onPress={() => setMonthOffset((prev) => prev - 1)}
          className="h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <View className="items-center">
          <Text className="text-base font-bold text-white">
            {monthNames[month]} {year}
          </Text>
          <Text className="mt-0.5 text-xs text-neutral-500">
            {workoutsThisMonth}{" "}
            {workoutsThisMonth === 1 ? "workout" : "workouts"}
          </Text>
        </View>

        <Pressable
          onPress={() => setMonthOffset((prev) => Math.min(0, prev + 1))}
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
                      onPress={() => onDayPress(daySessions[0].id)}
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
    </View>
  );
}
