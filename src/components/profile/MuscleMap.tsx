import { View, Text } from "react-native";
import MuscleBody from "@/components/MuscleBody";

export type MuscleRow = {
  group: string;
  detail: string;
  fraction: number;
  color: string;
};

type MuscleMapProps = {
  intensityByGroup: Record<string, number>;
  colors: string[];
  legend: { low: string; high: string };
  rows: MuscleRow[];
  emptyText: string;
};

export default function MuscleMap({
  intensityByGroup,
  colors,
  legend,
  rows,
  emptyText,
}: MuscleMapProps) {
  return (
    <View>
      <MuscleBody intensityByGroup={intensityByGroup} colors={colors} />

      <View className="mt-3 flex-row items-center justify-center gap-2">
        <Text className="text-xs text-neutral-500">{legend.low}</Text>
        {colors.map((color) => (
          <View
            key={color}
            className="h-2.5 w-6 rounded-full"
            style={{ backgroundColor: color }}
          />
        ))}
        <Text className="text-xs text-neutral-500">{legend.high}</Text>
      </View>

      {rows.length === 0 ?
        <Text className="mt-4 text-center text-sm text-neutral-500">
          {emptyText}
        </Text>
      : <View className="mt-5">
          {rows.map((row) => (
            <View key={row.group} className="mb-3">
              <View className="mb-1.5 flex-row justify-between">
                <Text className="text-sm font-semibold text-white">
                  {row.group}
                </Text>
                <Text className="text-sm text-neutral-400">{row.detail}</Text>
              </View>
              <View className="h-2 overflow-hidden rounded-full bg-[#262626]">
                <View
                  className="h-2 rounded-full"
                  style={{
                    width: `${Math.max(0, Math.min(1, row.fraction)) * 100}%`,
                    backgroundColor: row.color,
                  }}
                />
              </View>
            </View>
          ))}
        </View>
      }
    </View>
  );
}
