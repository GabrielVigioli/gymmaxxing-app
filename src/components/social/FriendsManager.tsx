import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useCallback, useEffect, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useI18n } from "@/i18n";
import {
  Friendship,
  SearchResult,
  listFriendships,
  nudgeFriend,
  removeFriendship,
  respondFriendRequest,
  searchProfiles,
  sendFriendRequest,
} from "@/lib/social";
import { formatSessionDate } from "@/utils/formatSessionDate";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import LeaderboardCard from "@/components/social/LeaderboardCard";
import ChallengesSection from "@/components/social/ChallengesSection";
import FeedSection from "@/components/social/FeedSection";
import { Avatar, InviteButton } from "@/components/social/SocialUi";

const SEARCH_DELAY_MS = 300;
const MIN_QUERY = 3;
// Botão de cutucar só aparece para quem está parado há mais que isso
const NUDGE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

const canNudge = (lastWorkoutAt: string | null) =>
  !lastWorkoutAt ||
  Date.now() - new Date(lastWorkoutAt).getTime() > NUDGE_AFTER_MS;

export default function FriendsManager({ username }: { username: string }) {
  const { t } = useI18n();
  const [notice, setNotice] = useState<string | null>(null);
  const [nudged, setNudged] = useState<Set<string>>(new Set());
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toRemove, setToRemove] = useState<Friendship | null>(null);
  const [changes, setChanges] = useState(0);
  const [tab, setTab] = useState<"activity" | "friends">("activity");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setFriendships(await listFriendships());
      setFailed(false);
    } catch (error) {
      console.log("Erro ao carregar amigos:", error);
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

  // Busca com debounce; o cleanup descarta respostas de buscas antigas
  useEffect(() => {
    const term = query.trim().toLowerCase();
    if (term.length < MIN_QUERY) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const found = await searchProfiles(term);
        if (!cancelled) setResults(found);
      } catch (error) {
        console.log("Erro na busca:", error);
        if (!cancelled) setResults([]);
      }
    }, SEARCH_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  // Puxar pra atualizar: recarrega amigos e remonta ranking, desafios e feed
  const refresh = async () => {
    setRefreshing(true);
    await load();
    setChanges((n) => n + 1);
    setRefreshing(false);
  };

  // Roda uma ação e recarrega a lista; trava toques repetidos enquanto isso
  const run = async (action: () => Promise<boolean>) => {
    if (busy) return;
    setBusy(true);
    setMessage(null);
    const ok = await action();
    if (!ok) setMessage(t.social.actionFailed);
    await load();
    setChanges((n) => n + 1);
    setBusy(false);
  };

  const add = (username: string) =>
    run(async () => {
      const result = await sendFriendRequest(username);
      if (!result.ok) setMessage(t.social.requestErrors[result.error]);
      return true;
    });

  const nudge = async (friend: Friendship) => {
    setNudged((prev) => new Set(prev).add(friend.userId));
    setMessage(null);
    setNotice(null);
    const result = await nudgeFriend(friend.userId);
    if (result === "failed") {
      setMessage(t.social.actionFailed);
      setNudged((prev) => {
        const next = new Set(prev);
        next.delete(friend.userId);
        return next;
      });
    } else {
      setNotice(
        result === "sent" ?
          t.social.nudgeSent(friend.username)
        : t.social.nudgeAlready(friend.username),
      );
    }
  };

  const statusOf = (userId: string) =>
    friendships.find((friendship) => friendship.userId === userId);

  const incoming = friendships.filter(
    (f) => f.status === "pending" && f.direction === "incoming",
  );
  const outgoing = friendships.filter(
    (f) => f.status === "pending" && f.direction === "outgoing",
  );
  const friends = friendships.filter((f) => f.status === "accepted");

  if (loading) return <ActivityIndicator color="#22c55e" />;

  if (failed) {
    return (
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
    );
  }

  return (
    <View className="flex-1">
      {/* Abas fora do ScrollView: sticky header no Android perde toques depois de rolar */}
      <View className="pb-4">
        <View className="flex-row rounded-xl bg-[#151515] p-1">
          {(
            [
              ["activity", t.social.activityTab],
              ["friends", t.social.friendsTab(friends.length)],
            ] as const
          ).map(([value, label]) => (
            <Pressable
              key={value}
              onPress={() => setTab(value)}
              className={
                tab === value ?
                  "flex-1 rounded-lg bg-neutral-800 py-2.5"
                : "flex-1 rounded-lg py-2.5"
              }
            >
              <Text
                className={
                  tab === value ?
                    "text-center text-sm font-semibold text-white"
                  : "text-center text-sm font-semibold text-neutral-500"
                }
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
        {notice && (
          <Text className="mt-3 text-center text-sm font-semibold text-green-500">
            {notice}
          </Text>
        )}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="pb-10"
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor="#22c55e"
            colors={["#22c55e"]}
            progressBackgroundColor="#202020"
          />
        }
      >
        {message && (
          <Text className="mb-3 text-center text-sm font-semibold text-red-500">
            {message}
          </Text>
        )}

        {/* Pedidos recebidos ficam acima das abas: pedem ação e não podem se perder */}
        {incoming.length > 0 && (
          <View className="mb-4">
            <Text className="mb-2 text-sm font-semibold uppercase text-neutral-500">
              {t.social.incomingTitle}
            </Text>
            {incoming.map((f) => (
              <Row key={f.id} username={f.username}>
                <Action
                  label={t.social.decline}
                  onPress={() => run(() => respondFriendRequest(f.id, false))}
                  disabled={busy}
                />
                <Action
                  label={t.social.accept}
                  onPress={() => run(() => respondFriendRequest(f.id, true))}
                  disabled={busy}
                  primary
                />
              </Row>
            ))}
          </View>
        )}

        {/* Abas só escondem: ranking e feed não recarregam a cada troca */}
        <View className={tab === "activity" ? "" : "hidden"}>
          {friends.length === 0 &&
            incoming.length === 0 &&
            outgoing.length === 0 && (
              <View className="mb-4 items-center rounded-3xl border border-neutral-800 bg-[#151515] p-5">
                {/* O mesmo punho espelhado: 🤛 não existe em todas as fontes de emoji do Android */}
                <View className="flex-row">
                  <Text className="text-4xl">🤜</Text>
                  <Text
                    style={{ transform: [{ scaleX: -1 }] }}
                    className="text-4xl"
                  >
                    🤜
                  </Text>
                </View>
                <Text className="mt-3 text-center text-lg font-bold text-white">
                  {t.social.emptyActivity.title}
                </Text>
                <Text className="mb-4 mt-1 text-center text-sm text-neutral-400">
                  {t.social.emptyActivity.hint}
                </Text>
                <InviteButton username={username} />
              </View>
            )}
          {/* key muda a cada ação na lista de amigos ou ao puxar pra atualizar: remonta e recarrega */}
          <LeaderboardCard key={changes} />
          <ChallengesSection key={`ch-${changes}`} friends={friends} />
          <FeedSection key={`feed-${changes}`} />
        </View>

        <View className={tab === "friends" ? "" : "hidden"}>
          <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-4">
            <View className="mb-3 flex-row items-center">
              <Ionicons name="person-add" size={18} color="#22c55e" />
              <Text className="ml-2 text-base font-bold text-white">
                {t.social.addFriendTitle}
              </Text>
            </View>
            <View className="flex-row items-center rounded-2xl bg-[#202020] px-4">
              <Ionicons name="search" size={18} color="#71717A" />
              <TextInput
                value={query}
                onChangeText={(text) => {
                  setQuery(text);
                  // Busca curta demais esconde os resultados antigos
                  if (text.trim().length < MIN_QUERY) setResults(null);
                }}
                placeholder={t.social.searchPlaceholder}
                placeholderTextColor="#71717A"
                autoCapitalize="none"
                autoCorrect={false}
                className="flex-1 px-3 py-4 text-white"
              />
              {query.length > 0 && (
                <Pressable
                  onPress={() => {
                    setQuery("");
                    setResults(null);
                  }}
                  hitSlop={10}
                >
                  <Ionicons name="close-circle" size={20} color="#71717A" />
                </Pressable>
              )}
            </View>
            {query.length > 0 && query.trim().length < MIN_QUERY && (
              <Text className="mt-2 text-xs text-neutral-500">
                {t.social.searchHint}
              </Text>
            )}
          </View>

          {results && (
            <View className="mt-3">
              {results.length === 0 ?
                <Text className="py-2 text-center text-neutral-500">
                  {t.social.noResults}
                </Text>
              : results.map((result) => {
                  const existing = statusOf(result.userId);
                  return (
                    <Row key={result.userId} username={result.username}>
                      {(
                        existing?.status === "pending" &&
                        existing.direction === "outgoing"
                      ) ?
                        <>
                          <Text className="text-sm text-neutral-400">
                            {t.social.requested}
                          </Text>
                          <Action
                            label={t.social.cancel}
                            onPress={() =>
                              run(() => removeFriendship(existing.userId))
                            }
                            disabled={busy}
                          />
                        </>
                      : existing?.status === "pending" ?
                        <>
                          <Action
                            label={t.social.decline}
                            onPress={() =>
                              run(() =>
                                respondFriendRequest(existing.id, false),
                              )
                            }
                            disabled={busy}
                          />
                          <Action
                            label={t.social.accept}
                            onPress={() =>
                              run(() => respondFriendRequest(existing.id, true))
                            }
                            disabled={busy}
                            primary
                          />
                        </>
                      : existing ?
                        <Text className="text-sm text-neutral-400">
                          {t.social.alreadyFriends}
                        </Text>
                      : <Action
                          label={t.social.add}
                          onPress={() => add(result.username)}
                          disabled={busy}
                          primary
                        />
                      }
                    </Row>
                  );
                })
              }
            </View>
          )}

          <Section title={t.social.friendsTitle}>
            {friends.length === 0 ?
              <Text className="py-2 text-neutral-500">
                {t.social.noFriends}
              </Text>
            : friends.map((f) => (
                <Row
                  key={f.id}
                  username={f.username}
                  onPress={() =>
                    router.push({
                      pathname: "/FriendProfile",
                      params: { userId: f.userId, username: f.username },
                    })
                  }
                  subtitle={
                    f.lastWorkoutAt ?
                      t.social.lastWorkout(formatSessionDate(f.lastWorkoutAt))
                    : t.social.neverTrained
                  }
                >
                  {canNudge(f.lastWorkoutAt) && (
                    <Action
                      label={t.social.nudge}
                      onPress={() => nudge(f)}
                      disabled={nudged.has(f.userId)}
                      primary
                    />
                  )}
                  <Action
                    label={t.social.remove}
                    onPress={() => setToRemove(f)}
                    disabled={busy}
                  />
                </Row>
              ))
            }
          </Section>

          {outgoing.length > 0 && (
            <Section title={t.social.outgoingTitle}>
              {outgoing.map((f) => (
                <Row key={f.id} username={f.username}>
                  <Action
                    label={t.social.cancel}
                    onPress={() => run(() => removeFriendship(f.userId))}
                    disabled={busy}
                  />
                </Row>
              ))}
            </Section>
          )}
        </View>

        <ConfirmDialog
          visible={toRemove !== null}
          title={t.social.removeTitle}
          message={toRemove ? t.social.removeMessage(toRemove.username) : ""}
          confirmLabel={t.social.remove}
          cancelLabel={t.social.keep}
          destructive
          onCancel={() => setToRemove(null)}
          onConfirm={() => {
            const target = toRemove;
            setToRemove(null);
            if (target) run(() => removeFriendship(target.userId));
          }}
        />
      </ScrollView>
    </View>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View className="mt-6">
      <Text className="mb-2 text-sm font-semibold uppercase text-neutral-500">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Row({
  username,
  subtitle,
  onPress,
  children,
}: {
  username: string;
  subtitle?: string;
  onPress?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      // Sem isso o Row vira um único elemento e o leitor de tela não alcança os botões
      accessible={false}
      className="mb-2 flex-row items-center rounded-2xl border border-neutral-800 bg-[#151515] p-3 active:opacity-80"
    >
      <View className="mr-3">
        <Avatar name={username} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-white">@{username}</Text>
        {subtitle && (
          <Text className="mt-1 text-xs text-neutral-500">{subtitle}</Text>
        )}
      </View>
      <View className="flex-row items-center gap-2">{children}</View>
    </Pressable>
  );
}

function Action({
  label,
  onPress,
  disabled,
  primary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={`rounded-xl px-4 py-2 disabled:opacity-50 ${primary ? "bg-green-500" : "bg-neutral-800"}`}
    >
      <Text className={`font-semibold text-white`}>{label}</Text>
    </Pressable>
  );
}
