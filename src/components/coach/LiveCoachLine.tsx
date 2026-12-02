import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import ReportAiButton from "@/components/coach/ReportAiButton";
import { useI18n } from "@/i18n";
import { coachEnabled, requestLiveTip, type LiveTip } from "@/lib/sessionCoach";
import { ExerciseSession, SetLog } from "@/types/workoutSession";
import { flaggedReps, type Suggestion } from "@/utils/progression";

type LiveCoachLineProps = {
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
  const reps =
    !set.flag ? `${set.reps}`
    : marked < set.reps ? `${set.reps - marked}+${marked} ${set.flag}`
    : `${set.reps} ${set.flag}`;
  return `${set.weight}kg x ${reps}${set.rpe ? ` @${set.rpe}` : ""}`;
};

// Série fora do plano: perto da falha, abaixo da meta ou marcada
const offPlan = (set: SetLog, targetReps: number) =>
  (set.rpe !== null && set.rpe >= 9) ||
  set.reps - flaggedReps(set) < targetReps ||
  !!set.flag;

// Espera o RPE e a marca da série antes de pedir (são escolhidos logo depois)
const SETTLE_MS = 2500;

// Uma linha do coach para a próxima série. Pede sozinho no começo do exercício
// e depois de uma série fora do plano; nas outras vezes fica um botão
export default function LiveCoachLine({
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
  const [tip, setTip] = useState<{ key: string; value: LiveTip | null } | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const { sets } = exercise;
  const last = sets[sets.length - 1];
  const done = sets.length >= exercise.targetSets;
  // Assinatura da situação: muda com cada série, carga, RPE ou marca
  const key = `${exercise.id}|${sets.map(setLine).join(",")}`;
  const auto = !done && (!last || offPlan(last, exercise.targetReps));

  useEffect(() => {
    let active = true;
    coachEnabled().then((value) => active && setEnabled(value));
    return () => {
      active = false;
    };
  }, []);

  const ask = (requestKey: string) => {
    setLoadingKey(requestKey);
    requestLiveTip(requestKey, {
      workoutName,
      exercise: {
        name: exercise.name,
        targetSets: exercise.targetSets,
        targetReps: exercise.targetReps,
        targetKg: exercise.targetWeight ?? null,
      },
      today: sets.map(setLine),
      appSuggestion:
        suggestion ? { kg: suggestion.weight, reps: suggestion.reps } : null,
    }).then((value) => {
      setTip({ key: requestKey, value });
      setLoadingKey((current) => (current === requestKey ? null : current));
    });
  };

  useEffect(() => {
    if (!enabled || !auto) return;
    const timer = setTimeout(() => ask(key), last ? SETTLE_MS : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, auto, key]);

  if (!enabled || done) return null;

  const current = tip?.key === key ? tip.value : null;
  // Pedido automático ainda sem resposta para esta situação também conta como carregando
  const loading = loadingKey === key || (auto && tip?.key !== key);
  const applied =
    current !== null &&
    Math.abs(weight - current.nextKg) < 0.01 &&
    reps === current.nextReps;

  if (!current) {
    return (
      <Pressable
        onPress={() => ask(key)}
        disabled={loading}
        accessibilityRole="button"
        className="mb-3 flex-row items-center self-start rounded-full border border-sky-400/40 px-3 py-1.5 active:opacity-70"
      >
        {loading ?
          <ActivityIndicator size="small" color="#38bdf8" />
        : <Text className="text-sm">🧠</Text>}
        <Text className="ml-2 text-xs font-semibold text-sky-300">
          {loading ? text.thinking : text.ask}
        </Text>
      </Pressable>
    );
  }

  return (
    <View className="mb-3 flex-row items-center rounded-2xl border border-sky-400/30 bg-sky-400/10 px-4 py-3">
      <Text className="mr-3 text-lg">🧠</Text>
      <Text className="flex-1 pr-3 text-sm leading-5 text-white" numberOfLines={3}>
        {current.line}
      </Text>
      <View className="mr-3">
        <ReportAiButton kind="live" compact content={current.line} />
      </View>
      {current.nextReps > 0 && !applied && (
        <Pressable
          onPress={() => onUse(current.nextKg, current.nextReps)}
          accessibilityRole="button"
          className="rounded-full bg-sky-500 px-3 py-2 active:opacity-80"
        >
          <Text
            className="text-xs font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {load(current.nextKg)} × {current.nextReps}
          </Text>
        </Pressable>
      )}
    </View>
  );
}
