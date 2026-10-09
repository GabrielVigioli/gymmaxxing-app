import {
  Modal,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState } from "react";
import { useI18n } from "@/i18n";
import {
  CHALLENGE_DAYS,
  CHALLENGE_METRICS,
  ChallengeMetric,
  createChallenge,
} from "@/lib/challenges";
import { Friendship } from "@/lib/social";

type Props = {
  visible: boolean;
  friends: Friendship[];
  onClose: () => void;
  onCreated: (id: string) => void;
  // Revanche: já abre preenchido (só vale na montagem do modal)
  initial?: {
    name: string;
    metrics: ChallengeMetric[];
    days: (typeof CHALLENGE_DAYS)[number];
    invitees: string[];
  };
};

const NAME_MAX = 40;

export default function CreateChallengeModal({
  visible,
  friends,
  onClose,
  onCreated,
  initial,
}: Props) {
  const { t } = useI18n();
  const [name, setName] = useState(initial?.name.slice(0, NAME_MAX) ?? "");
  const [metrics, setMetrics] = useState<Set<ChallengeMetric>>(
    new Set(initial?.metrics ?? ["workouts"]),
  );
  const [days, setDays] = useState<(typeof CHALLENGE_DAYS)[number]>(
    initial?.days ?? 7,
  );
  const [invited, setInvited] = useState<Set<string>>(
    new Set(initial?.invitees),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accepted = friends.filter((f) => f.status === "accepted");

  const toggle = (userId: string) =>
    setInvited((prev) => {
      const next = new Set(prev);
      if (!next.delete(userId)) next.add(userId);
      return next;
    });

  const submit = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    const result = await createChallenge({
      name: name.trim(),
      metrics: CHALLENGE_METRICS.filter((m) => metrics.has(m)),
      days,
      invitees: [...invited],
    });
    setSaving(false);
    if (result.ok) onCreated(result.id);
    else setError(t.social.challenges.errors[result.error]);
  };

  const chip = (label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      className={`rounded-xl border px-4 py-2 ${selected ? "border-green-500 bg-green-500/15" : "border-neutral-800 bg-[#202020]"}`}
    >
      <Text
        className={`font-semibold ${selected ? "text-green-400" : "text-white"}`}
      >
        {label}
      </Text>
    </Pressable>
  );

  const label = (text: string) => (
    <Text className="mb-2 mt-5 text-xs font-semibold uppercase text-neutral-500">
      {text}
    </Text>
  );

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1 justify-center bg-black/80 px-5"
      >
        <View className="max-h-[85%] rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="text-xl font-bold text-white">
            {t.social.challenges.create}
          </Text>

          <ScrollView keyboardShouldPersistTaps="handled">
            {label(t.social.challenges.nameLabel)}
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t.social.challenges.namePlaceholder}
              placeholderTextColor="#71717A"
              maxLength={NAME_MAX}
              className="rounded-2xl bg-[#202020] px-4 py-3 text-white"
            />

            {label(t.social.challenges.metricLabel)}
            <View className="flex-row flex-wrap gap-2">
              {CHALLENGE_METRICS.map((m) =>
                chip(t.social.challenges.metrics[m].label, metrics.has(m), () =>
                  setMetrics((prev) => {
                    const next = new Set(prev);
                    // Mantém pelo menos uma métrica marcada
                    if (next.has(m)) {
                      if (next.size > 1) next.delete(m);
                    } else next.add(m);
                    return next;
                  }),
                ),
              )}
            </View>
            {CHALLENGE_METRICS.filter((m) => metrics.has(m)).map((m) => (
              <Text key={m} className="mt-2 text-xs text-neutral-400">
                {t.social.challenges.metrics[m].hint}
              </Text>
            ))}
            <Text className="mt-2 text-xs text-neutral-500">
              {t.social.challenges.metricsHint}
            </Text>
            <Text className="mt-1 text-xs text-neutral-500">
              {t.social.challenges.fairHint}
            </Text>

            {label(t.social.challenges.durationLabel)}
            <View className="flex-row flex-wrap gap-2">
              {CHALLENGE_DAYS.map((d) =>
                chip(t.social.challenges.days(d), days === d, () => setDays(d)),
              )}
            </View>
            <Text className="mt-2 text-xs text-neutral-500">
              {t.social.challenges.startedHint}
            </Text>

            {label(t.social.challenges.inviteLabel)}
            {accepted.length === 0 ?
              <Text className="text-sm text-neutral-500">
                {t.social.challenges.noFriendsToInvite}
              </Text>
            : <View className="flex-row flex-wrap gap-2">
                {accepted.map((f) =>
                  chip(`@${f.username}`, invited.has(f.userId), () =>
                    toggle(f.userId),
                  ),
                )}
              </View>
            }
          </ScrollView>

          {error && (
            <Text className="mt-3 text-center text-sm font-semibold text-red-500">
              {error}
            </Text>
          )}

          <View className="mt-4 flex-row gap-3">
            <Pressable
              onPress={onClose}
              disabled={saving}
              className="flex-1 items-center rounded-2xl bg-neutral-800 py-3 active:opacity-80"
            >
              <Text className="font-semibold text-white">{t.social.close}</Text>
            </Pressable>
            <Pressable
              onPress={submit}
              disabled={saving || name.trim().length === 0}
              className="flex-1 items-center rounded-2xl bg-green-500 py-3 active:opacity-80 disabled:opacity-50"
            >
              <Text className="font-semibold text-white">
                {t.social.challenges.createButton}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
