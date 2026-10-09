import { View, Text } from "react-native";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { ChallengeMedals, fetchChallengeMedals } from "@/lib/challenges";

// 1º, 2º e 3º lugares em desafios. hideEmpty: some se não houver medalhas (perfil de amigo)
export default function ChallengeMedalsCard({
  userId,
  hideEmpty,
}: {
  userId: string;
  hideEmpty?: boolean;
}) {
  const { t } = useI18n();
  const [medals, setMedals] = useState<ChallengeMedals | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchChallengeMedals(userId).then((result) => {
      if (!cancelled) setMedals(result);
    });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (!medals) return null;
  if (hideEmpty && medals.first + medals.second + medals.third === 0) return null;

  const items = [
    { emoji: "🥇", count: medals.first },
    { emoji: "🥈", count: medals.second },
    { emoji: "🥉", count: medals.third },
  ];

  return (
    <View className="mt-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <Text className="mb-3 text-base font-bold text-white">
        {t.social.challenges.medalsTitle}
      </Text>
      <View className="flex-row gap-3">
        {items.map((item) => (
          <View
            key={item.emoji}
            className="flex-1 items-center rounded-2xl bg-[#202020] py-3"
          >
            <Text className="text-2xl">{item.emoji}</Text>
            <Text className="mt-1 text-xl font-bold text-white">{item.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
