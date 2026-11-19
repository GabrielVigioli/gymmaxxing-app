import { Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type ChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

// Filtro ou escolha: o check marca a seleção além da cor
export default function Chip({ label, selected, onPress }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      hitSlop={{ top: 4, bottom: 4 }}
      className={
        selected ?
          "flex-row items-center rounded-full border border-green-500 bg-green-500/10 px-3.5 py-2 active:opacity-70"
        : "flex-row items-center rounded-full border border-neutral-800 bg-[#151515] px-3.5 py-2 active:opacity-70"
      }
    >
      {selected && (
        <Ionicons
          name="checkmark"
          size={14}
          color="#22c55e"
          style={{ marginRight: 4 }}
        />
      )}
      <Text
        className={
          selected ?
            "text-sm font-semibold text-green-500"
          : "text-sm font-semibold text-neutral-300"
        }
      >
        {label}
      </Text>
    </Pressable>
  );
}
