import { useState } from "react";
import { Alert, Pressable, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import { supabase } from "@/lib/supabase";

type ReportAiButtonProps = {
  kind: "review" | "chat" | "session" | "live";
  // Texto da resposta denunciada, guardado junto da denúncia
  content: string;
  // Só a bandeira, sem texto (linha do coach no treino)
  compact?: boolean;
};

// Denúncia de resposta da IA (exigência da Play Store). Grava em ai_reports
export default function ReportAiButton({ kind, content, compact }: ReportAiButtonProps) {
  const { t } = useI18n();
  const copy = t.aiReview.reportAi;
  const [sent, setSent] = useState(false);

  const send = async () => {
    const { error } = await supabase
      .from("ai_reports")
      .insert({ kind, content: content.slice(0, 20000) });
    if (error) Alert.alert(copy.failed);
    else setSent(true);
  };

  if (sent) {
    return <Text className="text-xs text-neutral-500">{copy.sent}</Text>;
  }

  return (
    <Pressable
      onPress={() =>
        Alert.alert(copy.title, copy.text, [
          { text: t.common.cancel, style: "cancel" },
          { text: copy.send, style: "destructive", onPress: send },
        ])
      }
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={copy.button}
      className="flex-row items-center self-start active:opacity-70"
    >
      <Ionicons name="flag-outline" size={13} color="#737373" />
      {!compact && <Text className="ml-1 text-xs text-neutral-500">{copy.button}</Text>}
    </Pressable>
  );
}
