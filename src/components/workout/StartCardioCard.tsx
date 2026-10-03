import { useCallback, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { loadActiveCardio } from "@/lib/activeCardio";
import { useI18n } from "@/i18n";

// Atalho para gravar cardio na aba de treinos; o histórico fica em Progresso
export default function StartCardioCard() {
  const { t } = useI18n();
  const text = t.progress.cardio;
  const [inProgress, setInProgress] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadActiveCardio().then((saved) => setInProgress(saved !== null));
    }, []),
  );

  return (
    <Pressable
      onPress={() => router.push("/RecordCardio")}
      accessibilityRole="button"
      className={
        inProgress ?
          "mb-8 flex-row items-center rounded-3xl border border-green-500/50 bg-green-500/10 p-4 active:opacity-80"
        : "mb-8 flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-4 active:opacity-80"
      }
    >
      <View className="h-12 w-12 items-center justify-center rounded-2xl bg-green-500/15">
        <Ionicons name="walk" size={24} color="#22c55e" />
      </View>
      <View className="ml-4 flex-1">
        <Text className="text-base font-bold text-white">
          {inProgress ? text.inProgress : text.title}
        </Text>
        <Text className="mt-0.5 text-sm text-neutral-400">
          {inProgress ? text.tapToContinue : text.startHint}
        </Text>
      </View>
      <View className="rounded-full bg-green-500 px-4 py-2">
        <Text className="text-sm font-bold text-white">
          {inProgress ? text.continueSession : text.start}
        </Text>
      </View>
    </Pressable>
  );
}
