import { Pressable, Text, View } from "react-native";

type Props = {
  title: string;
  message: string;
  // Sem ação principal (ex.: treino vazio), só o botão de voltar
  primaryLabel?: string;
  onPrimary?: () => void;
  secondaryLabel: string;
  onSecondary: () => void;
};

// Estado de erro/vazio da tela de execução, no mesmo estilo do carregamento
export default function WorkoutLoadIssue({
  title,
  message,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: Props) {
  return (
    <View className="flex-1 items-center justify-center px-4 pb-24">
      <Text className="text-center text-xl font-bold text-white">{title}</Text>
      <Text className="mt-2 text-center text-sm text-neutral-400">
        {message}
      </Text>

      <View className="mt-8 w-full gap-3">
        {primaryLabel && onPrimary ?
          <Pressable
            onPress={onPrimary}
            accessibilityRole="button"
            className="h-14 items-center justify-center rounded-2xl bg-green-500 active:opacity-80"
          >
            <Text className="text-base font-bold text-black">
              {primaryLabel}
            </Text>
          </Pressable>
        : null}
        <Pressable
          onPress={onSecondary}
          accessibilityRole="button"
          className="h-14 items-center justify-center rounded-2xl border border-neutral-800 bg-[#151515] active:opacity-80"
        >
          <Text className="text-base font-bold text-white">
            {secondaryLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
