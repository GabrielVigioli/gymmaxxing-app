import { View, Text, Pressable } from "react-native";
import { useI18n } from "@/i18n";

const SHORT = { en: "EN", "pt-BR": "PT" } as const;

// Troca rápida de idioma antes do login; depois fica no Perfil
export default function LanguageToggle() {
  const { language, setLanguage } = useI18n();

  return (
    <View className="flex-row self-end rounded-full bg-[#151515] p-1">
      {(["en", "pt-BR"] as const).map((value) => (
        <Pressable
          key={value}
          onPress={() => setLanguage(value)}
          hitSlop={4}
          className={
            language === value ?
              "rounded-full bg-neutral-800 px-3 py-1"
            : "rounded-full px-3 py-1"
          }
        >
          <Text
            className={
              language === value ?
                "text-xs font-bold text-white"
              : "text-xs font-bold text-neutral-500"
            }
          >
            {SHORT[value]}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
