import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import ReportAiButton from "@/components/coach/ReportAiButton";
import { useI18n } from "@/i18n";
import {
  loadLiveCoach,
  saveLiveCoach,
  type LiveCoachEntry,
  type LiveCoachState,
} from "@/lib/activeWorkout";
import {
  askLiveCoach,
  coachEnabled,
  liveChatEnabled,
  requestLiveTip,
  type LiveInput,
} from "@/lib/sessionCoach";
import { ExerciseSession, SetLog } from "@/types/workoutSession";
import { flaggedReps, type Suggestion } from "@/utils/progression";

type LiveCoachLineProps = {
  // Treino em andamento: a dica e o chat ficam guardados com ele
  sessionId: string;
  workoutName: string;
  exercise: ExerciseSession;
  // Sugestão do app (progressão dupla), ponto de partida do coach
  suggestion: Suggestion | null;
  weight: number;
  reps: number;
  // Formata a carga como o resto da tela (unidade, peso do corpo)
  load: (kg: number) => string;
  onUse: (kg: number, reps: number) => void;
};

// Mesma notação que a Edge Function explica ao modelo ("80kg x 8+2 assisted @9")
const setLine = (set: SetLog) => {
  const marked = flaggedReps(set);
  const reps = !set.flag
    ? `${set.reps}`
    : marked < set.reps
      ? `${set.reps - marked}+${marked} ${set.flag}`
      : `${set.reps} ${set.flag}`;
  return `${set.weight}kg x ${reps}${set.rpe ? ` @${set.rpe}` : ""}`;
};

const PILL =
  "flex-row items-center rounded-full border border-sky-400/40 px-3 py-1.5 active:opacity-70";

// Coach do exercício: um botão pede a dica para a próxima série e abre, no
// mesmo lugar, um chat curto sobre o exercício. Os dois ficam salvos até o treino acabar
export default function LiveCoachLine({
  sessionId,
  workoutName,
  exercise,
  suggestion,
  weight,
  reps,
  load,
  onUse,
}: LiveCoachLineProps) {
  const { t } = useI18n();
  const text = t.aiReview.coach.live;
  const [enabled, setEnabled] = useState(false);
  // Nulo até ler o que já estava salvo
  const [coach, setCoach] = useState<LiveCoachState | null>(null);
  // Um pedido por vez; id = exercício que pediu
  const [busy, setBusy] = useState<{ id: string; kind: "tip" | "chat" } | null>(
    null,
  );
  const [error, setError] = useState<{ id: string; text: string } | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  // Rascunho da pergunta, do exercício em que foi escrito
  const [draft, setDraft] = useState({ id: "", text: "" });
  const question = draft.id === exercise.id ? draft.text : "";
  const setQuestion = (value: string) =>
    setDraft({ id: exercise.id, text: value });

  const { sets } = exercise;
  const done = sets.length >= exercise.targetSets;
  // Assinatura da situação: muda com cada série, carga, RPE, marca ou nota
  // (nota escrita depois da dica: dá para pedir outra, que leva a nota em conta)
  const key = `${sets.map(setLine).join(",")}|${exercise.notes ?? ""}`;

  useEffect(() => {
    let active = true;
    coachEnabled().then((value) => active && setEnabled(value));
    loadLiveCoach(sessionId).then((value) => active && setCoach(value));
    return () => {
      active = false;
    };
  }, [sessionId]);

  useEffect(() => {
    if (coach) saveLiveCoach(sessionId, coach);
  }, [coach, sessionId]);

  if (!enabled || !coach) return null;

  const update = (
    id: string,
    change: (entry: LiveCoachEntry) => LiveCoachEntry,
  ) =>
    setCoach((current) => ({ ...current, [id]: change(current?.[id] ?? {}) }));

  const input = (): LiveInput => ({
    workoutName,
    exercise: {
      name: exercise.name,
      targetSets: exercise.targetSets,
      targetReps: exercise.targetReps,
      targetKg: exercise.targetWeight ?? null,
    },
    today: sets.map(setLine),
    notes: exercise.notes ?? "",
    appSuggestion: suggestion
      ? { kg: suggestion.weight, reps: suggestion.reps }
      : null,
  });

  const askTip = async () => {
    const id = exercise.id;
    const tipKey = key;
    setBusy({ id, kind: "tip" });
    setError(null);
    const tip = await requestLiveTip(input());
    setBusy(null);
    if (tip?.line) update(id, (entry) => ({ ...entry, tip, tipKey }));
    else setError({ id, text: text.failed });
  };

  const send = async () => {
    const asked = question.trim();
    if (!asked || busy) return;
    const id = exercise.id;
    setBusy({ id, kind: "chat" });
    setError(null);
    const result = await askLiveCoach(input(), coach[id]?.chat ?? [], asked);
    setBusy(null);
    if ("answer" in result) {
      update(id, (entry) => ({
        ...entry,
        chat: [
          ...(entry.chat ?? []),
          { role: "user", content: asked },
          { role: "assistant", content: result.answer },
        ],
      }));
      setDraft((current) => (current.id === id ? { id, text: "" } : current));
    } else {
      setError({
        id,
        text: result.error === "rate_limited" ? text.limit : text.failed,
      });
    }
  };

  const entry = coach[exercise.id] ?? {};
  const tip = entry.tip;
  const chat = entry.chat ?? [];
  // Dica pedida para as séries de agora (depois de outra série fica velha)
  const fresh = !!tip && entry.tipKey === key;
  const applied =
    !!tip && Math.abs(weight - tip.nextKg) < 0.01 && reps === tip.nextReps;
  const tipBusy = busy?.id === exercise.id && busy.kind === "tip";
  const chatBusy = busy?.id === exercise.id && busy.kind === "chat";
  const chatOn = liveChatEnabled();
  // Sem dica para as séries de agora: o toque pede uma
  const stale = !done && !fresh;

  // Um botão só: pede a dica que falta e abre o chat; com a dica em dia, abre e fecha
  const onAsk = () => {
    if (stale && !busy) {
      setChatOpen(true);
      askTip();
    } else setChatOpen((open) => !open);
  };

  return (
    <View className="mt-3">
      {(stale || chatOn) && (
        <Pressable
          onPress={onAsk}
          disabled={tipBusy}
          accessibilityRole="button"
          accessibilityState={chatOn ? { expanded: chatOpen } : undefined}
          className={`self-start ${PILL}`}
        >
          {tipBusy ? (
            <ActivityIndicator size="small" color="#38bdf8" />
          ) : (
            <Text className="text-sm">🧠</Text>
          )}
          <Text className="ml-2 text-xs font-semibold text-sky-300">
            {tipBusy ? text.thinking : text.ask}
            {!tipBusy && chat.length ? ` (${chat.length / 2})` : ""}
          </Text>
        </Pressable>
      )}

      {tip && (
        <View
          className={`mt-2 flex-row items-center rounded-2xl border border-sky-400/30 bg-sky-400/10 px-4 py-3 ${fresh ? "" : "opacity-60"}`}
        >
          <Text className="mr-3 text-lg">🧠</Text>
          <Text
            className="flex-1 pr-3 text-sm leading-5 text-white"
            numberOfLines={5}
          >
            {tip.line}
          </Text>
          <View className="mr-3">
            <ReportAiButton kind="live" compact content={tip.line} />
          </View>
          {fresh && tip.nextReps > 0 && !applied && (
            <Pressable
              onPress={() => onUse(tip.nextKg, tip.nextReps)}
              accessibilityRole="button"
              className="rounded-full bg-sky-500 px-3 py-2 active:opacity-80"
            >
              <Text
                className="text-xs font-bold text-white"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {load(tip.nextKg)} × {tip.nextReps}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {error?.id === exercise.id && (
        <Text className="mt-2 text-xs text-red-400">{error.text}</Text>
      )}

      {chatOpen && chatOn && (
        <View className="mt-2 rounded-2xl border border-neutral-800 bg-[#151515] p-3">
          {chat.length === 0 && (
            <Text className="mb-2 text-xs text-neutral-500">
              {text.chatHint}
            </Text>
          )}
          {chat.map((message, index) =>
            message.role === "user" ? (
              <Text
                key={index}
                className="mb-2 max-w-[85%] self-end rounded-2xl bg-sky-500/20 px-3 py-2 text-sm text-white"
              >
                {message.content}
              </Text>
            ) : (
              <View key={index} className="mb-2 max-w-[90%] self-start">
                <Text className="rounded-2xl bg-neutral-800 px-3 py-2 text-sm leading-5 text-white">
                  {message.content}
                </Text>
                <View className="mt-1 self-start">
                  <ReportAiButton
                    kind="live"
                    compact
                    content={message.content}
                  />
                </View>
              </View>
            ),
          )}
          {chatBusy && (
            <View className="mb-2 flex-row items-center">
              <ActivityIndicator size="small" color="#38bdf8" />
              <Text className="ml-2 text-xs text-neutral-400">
                {text.thinking}
              </Text>
            </View>
          )}
          <View className="flex-row items-end">
            {/* Ao lado de onde se escreve: fecha sem subir até o botão do coach */}
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setChatOpen(false);
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={text.hide}
              className="mr-2 h-9 w-9 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
            >
              <Ionicons name="chevron-up" size={18} color="#d4d4d4" />
            </Pressable>
            <TextInput
              value={question}
              onChangeText={setQuestion}
              placeholder={text.placeholder}
              placeholderTextColor="#737373"
              accessibilityLabel={text.placeholder}
              editable={!chatBusy}
              multiline
              maxLength={500}
              className="max-h-24 flex-1 rounded-xl border border-neutral-800 bg-[#0A0A0A] px-3 py-2 text-sm text-white"
            />
            <Pressable
              onPress={send}
              disabled={!question.trim() || !!busy}
              accessibilityRole="button"
              accessibilityLabel={text.send}
              className={`ml-2 h-9 w-9 items-center justify-center rounded-full bg-sky-500 active:opacity-80 ${!question.trim() || busy ? "opacity-40" : ""}`}
            >
              <Ionicons name="arrow-up" size={18} color="#fff" />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
