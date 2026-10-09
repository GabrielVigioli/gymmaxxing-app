import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { useI18n } from "@/i18n";
import { supabase } from "@/lib/supabase";
import { savePendingInvite, sendFriendRequest } from "@/lib/social";
import { Avatar } from "@/components/social/SocialUi";

type Status =
  | "checking"
  | "ready"
  | "sending"
  | "sent"
  | "accepted"
  | "not_found"
  | "error";

// Destino do link de convite (gymmaxxing://invite/<username>).
// Sem login: guarda o convite e manda para o Login; getPostLoginRoute traz de volta
export default function Invite() {
  const { t } = useI18n();
  const { username: raw } = useLocalSearchParams<{ username: string }>();
  const username = (raw ?? "").trim().toLowerCase();
  const [status, setStatus] = useState<Status>("checking");

  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      if (!data.session) {
        await savePendingInvite(username);
        router.replace("/Login");
        return;
      }
      setStatus("ready");
    });
    return () => {
      cancelled = true;
    };
  }, [username]);

  const add = async () => {
    setStatus("sending");
    const result = await sendFriendRequest(username);
    setStatus(
      result.ok ?
        result.status === "accepted" ?
          "accepted"
        : "sent"
      : result.error === "not_found" ? "not_found"
      : "error",
    );
  };

  const done =
    status === "sent" || status === "accepted" || status === "not_found";

  return (
    <View className="flex-1 items-center justify-center bg-[#0A0A0A] px-8">
      {status === "checking" ?
        <ActivityIndicator color="#22c55e" />
      : <>
          <Avatar name={username || "?"} size={96} />
          <Text className="mt-5 text-center text-2xl font-bold text-white">
            {t.social.invite.title(username)}
          </Text>
          <Text className="mt-2 text-center text-neutral-400">
            {status === "sent" ?
              t.social.invite.sent
            : status === "accepted" ?
              t.social.invite.accepted
            : status === "not_found" ?
              t.social.invite.notFound
            : status === "error" ?
              t.social.challenges.errors.unknown
            : t.social.invite.subtitle}
          </Text>

          {!done && (
            <Pressable
              onPress={add}
              disabled={status === "sending"}
              className="mt-8 w-full items-center rounded-2xl bg-green-500 py-4 active:opacity-80 disabled:opacity-50"
            >
              {status === "sending" ?
                <ActivityIndicator color="#fff" />
              : <Text className="text-base font-bold text-white">
                  {t.social.invite.add}
                </Text>
              }
            </Pressable>
          )}

          <Pressable
            onPress={() => router.replace("/(tabs)/Friends")}
            className={`${done ? "mt-8 bg-green-500" : "mt-3 bg-neutral-800"} w-full items-center rounded-2xl py-4 active:opacity-80`}
          >
            <Text className={`text-base font-bold text-white`}>
              {t.social.invite.goToFriends}
            </Text>
          </Pressable>
        </>
      }
    </View>
  );
}
