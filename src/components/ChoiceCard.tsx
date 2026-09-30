import { View, Text, Pressable } from "react-native";

export default function ChoiceCard({
  icon,
  title,
  subtitle,
  selected,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={
        selected ?
          "mb-3 flex-row items-center rounded-3xl border-2 border-green-500 bg-green-500/10 p-5 active:opacity-80"
        : "mb-3 flex-row items-center rounded-3xl border-2 border-neutral-800 bg-[#151515] p-5 active:opacity-80"
      }
    >
      <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-[#0A0A0A]">
        <Text className="text-2xl">{icon}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-lg font-bold text-white">{title}</Text>
        {subtitle && (
          <Text className="mt-0.5 text-sm text-neutral-400">{subtitle}</Text>
        )}
      </View>
      {selected && (
        <View className="h-7 w-7 items-center justify-center rounded-full bg-green-500">
          <Text className="font-bold text-white">✓</Text>
        </View>
      )}
    </Pressable>
  );
}
