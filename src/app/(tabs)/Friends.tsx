import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { useI18n } from "@/i18n";
import { getMyUsername } from "@/lib/social";
import UsernameForm from "@/components/social/UsernameForm";
import FriendsManager from "@/components/social/FriendsManager";
import { InviteButton } from "@/components/social/SocialUi";

export default function Friends() {
  const { t } = useI18n();
  const [username, setUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setUsername(await getMyUsername());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View className="flex-1 mt-24 bg-[#0A0A0A] px-5 pt-4">
      <Text className="mb-1 text-3xl font-bold text-white">
        {t.social.title}
      </Text>
      {username && (
        <View className="mb-5 flex-row items-center justify-between">
          <Text className="flex-1 pr-3 text-neutral-400">
            {t.social.youAre(username)}
          </Text>
          <InviteButton username={username} />
        </View>
      )}

      {loading ?
        <ActivityIndicator color="#22c55e" />
      : failed ?
        <View className="items-center">
          <Text className="mb-4 text-center text-neutral-400">
            {t.social.loadError}
          </Text>
          <Pressable
            onPress={() => {
              setLoading(true);
              load();
            }}
            className="rounded-2xl bg-[#202020] px-5 py-3"
          >
            <Text className="font-semibold text-white">{t.social.retry}</Text>
          </Pressable>
        </View>
      : username ?
        <FriendsManager username={username} />
      : <View className="mt-5">
          <UsernameForm onSaved={setUsername} />
        </View>
      }
    </View>
  );
}
