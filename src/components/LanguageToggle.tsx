import { View, Text, Pressable } from "react-native";
import { LANGUAGES, useI18n } from "@/i18n";

// Troca rápida de idioma antes do login; depois fica no Perfil
export default function LanguageToggle() {
  const { language, setLanguage } = useI18n();

  return (
    <View className="flex-row self-end rounded-full bg-[#151515] p-1">
      {LANGUAGES.map(({ value, flag }) => (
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
          <Text className={language === value ? "text-lg" : "text-lg opacity-40"}>
            {flag}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
