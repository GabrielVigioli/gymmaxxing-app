import { ScrollView, Pressable, Text } from "react-native";

type ChoiceChipsProps = {
  items: { key: string; label: string; count?: number }[];
  selected: string | null;
  onSelect: (key: string) => void;
};

// Fileira rolável de opções (exercício, treino, músculo); o número ao lado
// diz quantas vezes aparece
export default function ChoiceChips({
  items,
  selected,
  onSelect,
}: ChoiceChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-2"
      className="mb-4 flex-grow-0 flex-shrink-0"
    >
      {items.map(({ key, label, count }) => {
        const active = key === selected;
        return (
          <Pressable
            key={key}
            onPress={() => onSelect(key)}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={
              active ?
                "flex-row items-center rounded-full border border-green-500 bg-green-500/10 px-4 py-2"
              : "flex-row items-center rounded-full border border-neutral-800 bg-[#151515] px-4 py-2"
            }
          >
            <Text
              className={
                active ?
                  "font-semibold text-green-500"
                : "font-semibold text-neutral-300"
              }
            >
              {label}
            </Text>
            {count !== undefined && (
              <Text className="ml-1.5 text-xs text-neutral-500">{count}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
