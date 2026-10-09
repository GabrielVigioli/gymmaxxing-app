import { View, Text } from "react-native";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { ChallengeMedals, fetchChallengeMedals } from "@/lib/challenges";

const MEDALS = [
  { emoji: "🥇", color: "#f59e0b" },
  { emoji: "🥈", color: "#cbd5e1" },
  { emoji: "🥉", color: "#d97706" },
];

// Estante de troféus: 1º, 2º e 3º lugares em desafios.
// hideEmpty: some se não houver medalhas (perfil de amigo). showEmptyHint: incentivo quando vazio
export default function ChallengeMedalsCard({
  userId,
  hideEmpty,
  showEmptyHint,
}: {
  userId: string;
  hideEmpty?: boolean;
  showEmptyHint?: boolean;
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
  const counts = [medals.first, medals.second, medals.third];
  const total = counts[0] + counts[1] + counts[2];
  if (hideEmpty && total === 0) return null;

  return (
    <View
      style={total > 0 ? { borderColor: "#f59e0b66" } : undefined}
      className="mt-6 rounded-3xl border border-neutral-800 bg-[#151515] p-4"
    >
      <Text className="mb-3 text-center text-sm font-bold uppercase tracking-wide text-amber-400">
        {t.social.challenges.medalsTitle}
      </Text>
      {/* Pódio: 2º à esquerda, 1º no meio (mais alto), 3º à direita */}
      <View className="flex-row items-end gap-3">
        {[1, 0, 2].map((i) => {
          const medal = MEDALS[i];
          const earned = counts[i] > 0;
          const first = i === 0;
          return (
            <View
              key={medal.emoji}
              style={[
                // Mesmo tamanho dos outros, só sobe um pouco
                first && { marginBottom: 16 },
                earned ?
                  {
                    backgroundColor: medal.color + (first ? "40" : "26"),
                    borderColor: medal.color,
                  }
                : undefined,
              ]}
              className={`flex-1 items-center rounded-2xl border py-3 ${earned ? "" : "border-neutral-800 bg-[#202020] opacity-40"}`}
            >
              <Text className="text-3xl">{medal.emoji}</Text>
              <Text
                style={earned ? { color: medal.color } : undefined}
                className="text-2xl font-extrabold text-white"
              >
                {counts[i]}
              </Text>
              <Text className="text-[11px] text-neutral-400">
                {t.social.challenges.medalPlaces[i]}
              </Text>
            </View>
          );
        })}
      </View>
      {total === 0 && showEmptyHint && (
        <Text className="mt-3 text-center text-xs text-neutral-400">
          {t.social.challenges.medalsEmpty}
        </Text>
      )}
    </View>
  );
}
