import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { exerciseLabel, useI18n } from "@/i18n";
import { usePreferences } from "@/lib/preferences";
import {
  FEED_EMOJIS,
  FeedEmoji,
  FeedItem,
  fetchFriendFeed,
  toggleReaction,
} from "@/lib/social";
import { getCurrentUser } from "@/lib/currentUser";
import { formatSessionDate } from "@/utils/formatSessionDate";
import { formatVolume, formatWeight } from "@/utils/units";
import { Avatar } from "@/components/social/SocialUi";

const PAGE_SIZE = 20;

// Feed de atividade: treinos (com PRs) e medalhas, meus e dos amigos, com reações 🔥/💪
export default function FeedSection() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const [items, setItems] = useState<FeedItem[] | null>(null);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    try {
      const [page, user] = await Promise.all([fetchFriendFeed(), getCurrentUser()]);
      setMyUserId(user?.id ?? null);
      setItems(page);
      setHasMore(page.length === PAGE_SIZE);
      setFailed(false);
    } catch (error) {
      console.log("Erro ao carregar feed:", error);
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const loadMore = async () => {
    if (!items || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await fetchFriendFeed(items[items.length - 1].at);
      setItems([...items, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch (error) {
      console.log("Erro ao carregar feed:", error);
    }
    setLoadingMore(false);
  };

  // Otimista: troca na hora e desfaz se a RPC falhar
  const react = async (item: FeedItem, emoji: FeedEmoji) => {
    const flip = (list: FeedItem[]) =>
      list.map((i) => {
        if (i.type !== item.type || i.id !== item.id || i.ownerId !== item.ownerId) return i;
        const mine = i.reactions.some((r) => r.mine && r.emoji === emoji);
        return {
          ...i,
          reactions:
            mine ?
              i.reactions.filter((r) => !(r.mine && r.emoji === emoji))
            : [...i.reactions, { emoji, username: null, mine: true }],
        };
      });
    setItems((list) => list && flip(list));
    if ((await toggleReaction(item, emoji)) === null) {
      setItems((list) => list && flip(list));
    }
  };

  const open = (item: FeedItem) => {
    if (item.ownerId === myUserId) {
      if (item.type === "workout") {
        router.push({ pathname: "/SessionDetail", params: { sessionId: item.id } });
      }
      return;
    }
    router.push({
      pathname: "/FriendProfile",
      params: { userId: item.ownerId, username: item.username ?? "" },
    });
  };

  return (
    <View className="mb-2 mt-4">
      <Text className="mb-2 text-lg font-bold text-white">
        {t.social.feed.title}
      </Text>

      {failed && !items ?
        <Text className="py-2 text-center text-neutral-500">
          {t.social.feed.loadError}
        </Text>
      : !items ?
        <ActivityIndicator color="#22c55e" />
      : items.length === 0 ?
        <Text className="py-2 text-center text-neutral-500">
          {t.social.feed.empty}
        </Text>
      : items.map((item) => {
          const isMe = item.ownerId === myUserId;
          const name = isMe ? t.social.you : `@${item.username ?? "?"}`;
          const others = item.reactions.filter((r) => !r.mine && r.username);
          return (
            <Pressable
              key={`${item.type}-${item.ownerId}-${item.id}`}
              onPress={() => open(item)}
              accessible={false}
              className="mb-3 rounded-3xl border border-neutral-800 bg-[#151515] p-4 active:opacity-80"
            >
              <View className="flex-row items-center">
                <Avatar name={item.username ?? "?"} size={36} />
                <View className="ml-3 flex-1">
                  <Text className="text-sm text-white" numberOfLines={2}>
                    <Text className={`font-bold ${isMe ? "text-green-400" : ""}`}>
                      {name}
                    </Text>{" "}
                    {item.type === "workout" ?
                      t.social.feed.workout(item.name)
                    : t.social.feed.medal(item.place, item.challengeName)}
                  </Text>
                  <Text className="mt-0.5 text-xs text-neutral-500">
                    {formatSessionDate(item.at)}
                    {item.type === "workout" && item.minutes !== null ?
                      ` · ${t.social.feed.minutes(item.minutes)}`
                    : ""}
                    {item.type === "workout" && item.volume > 0 ?
                      ` · ${formatVolume(item.volume, unitSystem)}`
                    : ""}
                  </Text>
                </View>
              </View>

              {item.type === "workout" &&
                item.prs.slice(0, 3).map((pr) => (
                  <Text key={pr.name} className="mt-2 text-sm font-semibold text-amber-400">
                    {t.social.feed.pr(exerciseLabel(pr.name), formatWeight(pr.weight, unitSystem))}
                  </Text>
                ))}

              <View className="mt-3 flex-row items-center gap-2">
                {(Object.keys(FEED_EMOJIS) as FeedEmoji[]).map((emoji) => {
                  const count = item.reactions.filter((r) => r.emoji === emoji).length;
                  const mine = item.reactions.some((r) => r.mine && r.emoji === emoji);
                  return (
                    <Pressable
                      key={emoji}
                      onPress={() => react(item, emoji)}
                      hitSlop={6}
                      className={`flex-row items-center rounded-full border px-3 py-1 ${mine ? "border-green-500 bg-green-500/15" : "border-neutral-800 bg-[#202020]"}`}
                    >
                      <Text className="text-base">{FEED_EMOJIS[emoji]}</Text>
                      {count > 0 && (
                        <Text className={`ml-1 text-xs font-bold ${mine ? "text-green-400" : "text-neutral-300"}`}>
                          {count}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
              {isMe && others.length > 0 && (
                <Text className="mt-2 text-xs text-neutral-500" numberOfLines={1}>
                  {t.social.feed.reactedBy(
                    [...new Set(others.map((r) => `@${r.username}`))].join(", "),
                  )}
                </Text>
              )}
            </Pressable>
          );
        })
      }

      {items && hasMore && (
        <Pressable
          onPress={loadMore}
          disabled={loadingMore}
          className="items-center rounded-2xl bg-[#202020] py-3 active:opacity-80"
        >
          {loadingMore ?
            <ActivityIndicator color="#22c55e" />
          : <Text className="font-semibold text-white">{t.social.feed.more}</Text>}
        </Pressable>
      )}
    </View>
  );
}
