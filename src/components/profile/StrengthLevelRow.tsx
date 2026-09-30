import { View, Text } from "react-native";
import { STRENGTH_LEVELS, StrengthResult } from "@/utils/strengthLevels";
import { formatWeight, UnitSystem } from "@/utils/units";

type StrengthLevelRowProps = {
  lift: string;
  result: StrengthResult;
  unitSystem: UnitSystem;
};

export default function StrengthLevelRow({
  lift,
  result,
  unitSystem,
}: StrengthLevelRowProps) {
  const level = STRENGTH_LEVELS[result.levelIndex];
  const nextLevel = STRENGTH_LEVELS[result.levelIndex + 1];

  return (
    <View className="rounded-2xl bg-[#0A0A0A] p-4">
      <View className="flex-row items-start justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-bold text-white">{lift}</Text>
          <Text
            className="mt-1 text-2xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {formatWeight(result.oneRepMax, unitSystem)}
          </Text>
          <Text className="text-xs text-neutral-500">
            Est. 1RM, {result.bodyweightRatio.toFixed(2)}× bodyweight
          </Text>
        </View>

        <View
          className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
          style={{ backgroundColor: `${level.color}26` }}
        >
          <View
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: level.color }}
          />
          <Text className="text-xs font-bold" style={{ color: level.color }}>
            {level.name}
          </Text>
        </View>
      </View>

      <View className="mt-4 flex-row gap-1">
        {STRENGTH_LEVELS.map((item, index) => {
          const fill =
            index < result.levelIndex ? 1
            : index === result.levelIndex ? result.progressInLevel
            : 0;

          return (
            <View
              key={item.name}
              className="h-2 flex-1 overflow-hidden rounded-full"
              style={{ backgroundColor: `${item.color}33` }}
            >
              <View
                className="h-2 rounded-full"
                style={{
                  width: `${fill * 100}%`,
                  backgroundColor: item.color,
                }}
              />
            </View>
          );
        })}
      </View>

      <Text className="mt-2 text-xs text-neutral-400">
        {result.nextLevelWeight && nextLevel ?
          `${formatWeight(result.nextLevelWeight - result.oneRepMax, unitSystem)} more to reach ${nextLevel.name}`
        : "Top level reached. Incredible."}
      </Text>
    </View>
  );
}
