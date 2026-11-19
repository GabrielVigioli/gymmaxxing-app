import { Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";

// Aviso de que a tela mostra o que estava guardado no aparelho (sem internet)
export default function OfflineHint() {
  const { t } = useI18n();
  return (
    <View className="mb-4 flex-row items-center gap-2 rounded-2xl border border-neutral-800 bg-[#151515] px-4 py-3">
      <Ionicons name="cloud-offline-outline" size={16} color="#a3a3a3" />
      <Text className="flex-1 text-sm text-neutral-400">
        {t.common.offlineCached}
      </Text>
    </View>
  );
}
