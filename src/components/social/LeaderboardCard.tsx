import { View, Text, ActivityIndicator, Pressable } from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { useI18n } from "@/i18n";
import { usePreferences } from "@/lib/preferences";
import { LeaderboardEntry, fetchWeeklyLeaderboard } from "@/lib/social";
import { getWeekStart } from "@/utils/weekStats";
import { formatVolume } from "@/utils/units";

export default function LeaderboardCard() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const [entries, setEntries] = useState<LeaderboardEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      fetchWeeklyLeaderboard(getWeekStart(new Date()))
        .then((rows) => {
          setEntries(rows);
          setFailed(false);
        })
        .catch((error) => {
          console.log("Erro ao carregar ranking:", error);
          setFailed(true);
        });
    }, []),
  );

  // Sem amigos o ranking seria só você: não mostra o card
  if (entries && entries.length < 2) return null;

  return (
    <View className="mb-2 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
      <Text className="mb-3 text-lg font-bold text-white">
        {t.social.rankingTitle}
      </Text>
      {failed ?
        <Text className="text-sm text-neutral-500">{t.social.loadError}</Text>
      : !entries ?
        <ActivityIndicator color="#22c55e" />
      : entries.map((entry, index) => (
          <Pressable
            key={entry.userId}
            // Toque abre o perfil do amigo (a sua linha não navega)
            disabled={entry.isMe || !entry.username}
            onPress={() =>
              router.push({
                pathname: "/FriendProfile",
                params: {
                  userId: entry.userId,
                  username: entry.username ?? "",
                },
              })
            }
            className={`mb-1 flex-row items-center rounded-xl px-3 py-2 active:opacity-70 ${entry.isMe ? "bg-green-500/15" : ""}`}
          >
            <Text className="w-7 font-bold text-neutral-400">{index + 1}</Text>
            <Text
              className={`flex-1 font-semibold ${entry.isMe ? "text-green-400" : "text-white"}`}
              numberOfLines={1}
            >
              {entry.username ? `@${entry.username}` : t.social.you}
            </Text>
            <Text
              className="text-sm text-neutral-400"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {t.social.rankingRow(
                entry.workouts,
                formatVolume(entry.volume, unitSystem),
              )}
            </Text>
          </Pressable>
        ))
      }
    </View>
  );
}
