import { useState } from "react";
import { View, Text, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { todayKey } from "@/lib/bodyWeight";
import { useI18n } from "@/i18n";

// Calendário mensal simples (sem dependência nativa). Dias depois de `max`
// ficam desabilitados. Datas em AAAA-MM-DD
export default function CalendarPicker({
  value,
  max = todayKey(),
  onSelect,
}: {
  value: string;
  max?: string;
  onSelect: (date: string) => void;
}) {
  const { t } = useI18n();
  const [y0, m0] = value.split("-").map(Number);
  const [view, setView] = useState({ year: y0, month: m0 - 1 });

  const first = new Date(view.year, view.month, 1);
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  // Células vazias até o primeiro dia cair na coluna certa
  const cells: (number | null)[] = [
    ...Array<null>(first.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const keyOf = (day: number) => todayKey(new Date(view.year, view.month, day));
  const [maxY, maxM] = max.split("-").map(Number);
  const atMax = view.year > maxY || (view.year === maxY && view.month >= maxM - 1);

  const shiftMonth = (delta: number) => {
    const d = new Date(view.year, view.month + delta, 1);
    setView({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <View>
      <View className="mb-3 flex-row items-center justify-between">
        <Pressable
          onPress={() => shiftMonth(-1)}
          hitSlop={8}
          className="h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
        >
          <Ionicons name="chevron-back" size={20} color="#fff" />
        </Pressable>
        <Text className="text-base font-bold text-white">
          {t.dates.months[view.month]} {view.year}
        </Text>
        <Pressable
          onPress={() => shiftMonth(1)}
          disabled={atMax}
          hitSlop={8}
          className={
            atMax ?
              "h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 opacity-30"
            : "h-11 w-11 items-center justify-center rounded-xl bg-neutral-800 active:opacity-70"
          }
        >
          <Ionicons name="chevron-forward" size={20} color="#fff" />
        </Pressable>
      </View>

      <View className="flex-row">
        {t.dates.weekdaysNarrow.map((label, i) => (
          <Text
            key={i}
            className="flex-1 pb-2 text-center text-xs font-semibold text-neutral-500"
          >
            {label}
          </Text>
        ))}
      </View>

      <View className="flex-row flex-wrap">
        {cells.map((day, i) => {
          if (day === null) return <View key={i} style={{ width: "14.2857%" }} />;
          const key = keyOf(day);
          const disabled = key > max;
          const selected = key === value;
          return (
            <View key={i} style={{ width: "14.2857%" }} className="items-center py-0.5">
              <Pressable
                onPress={() => onSelect(key)}
                disabled={disabled}
                className={
                  selected ? "h-10 w-10 items-center justify-center rounded-full bg-green-500"
                  : "h-10 w-10 items-center justify-center rounded-full active:bg-neutral-800"
                }
              >
                <Text
                  className={
                    selected ? "text-sm font-bold text-white"
                    : disabled ? "text-sm text-neutral-700"
                    : key === todayKey() ? "text-sm font-bold text-green-400"
                    : "text-sm text-neutral-200"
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
  );
}
