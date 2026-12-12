import { ReactNode, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import ReportAiButton from "@/components/coach/ReportAiButton";
import { isBodyweight } from "@/data/exercises";
import { exerciseLabel, useI18n } from "@/i18n";
import { usePreferences } from "@/lib/preferences";
import {
  coachEnabled,
  loadSessionReview,
  requestSessionReview,
  type SessionCoachError,
  type SessionReview,
} from "@/lib/sessionCoach";
import { formatLoad } from "@/utils/units";

type SessionCoachCardProps = {
  // Nulo = treino ainda não salvo no servidor
  sessionId: string | null;
  // Pede a avaliação sozinho ao abrir (resumo do treino); senão mostra um botão
  auto?: boolean;
  // Mostrado quando o coach não está liberado para a conta (ou o treino não sincronizou)
  fallback?: ReactNode;
  // Margem do card na tela
  className?: string;
};

type State =
  | { kind: "checking" }
  | { kind: "off" }
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; review: SessionReview }
  | { kind: "error"; error: SessionCoachError };

const VERDICT_STYLE = {
  great: "border-green-500/50 bg-green-500/15 text-green-400",
  good: "border-sky-400/50 bg-sky-400/15 text-sky-300",
  ok: "border-amber-400/50 bg-amber-400/15 text-amber-300",
  off: "border-red-500/50 bg-red-500/15 text-red-400",
} as const;

const CALL_STYLE = {
  up: { icon: "↑", color: "text-green-400" },
  hold: { icon: "=", color: "text-neutral-300" },
  down: { icon: "↓", color: "text-amber-300" },
  fix: { icon: "!", color: "text-sky-300" },
} as const;

// Avaliação curta do coach: veredito, uma frase, a carga da próxima vez por
// exercício e um foco. Pensada para ler em 10 segundos
export default function SessionCoachCard({
  sessionId,
  auto = false,
  fallback = null,
  className = "mt-4",
}: SessionCoachCardProps) {
  const { t } = useI18n();
  const text = t.aiReview.coach;
  const { unitSystem } = usePreferences();
  const [state, setState] = useState<State>({ kind: "checking" });

  const request = async (id: string) => {
    setState({ kind: "loading" });
    const result = await requestSessionReview(id);
    setState(
      "review" in result ?
        { kind: "done", review: result.review }
      : { kind: "error", error: result.error },
    );
  };

  useEffect(() => {
    if (!sessionId) return;
    let active = true;
    (async () => {
      if (!(await coachEnabled())) {
        if (active) setState({ kind: "off" });
        return;
      }
      const saved = await loadSessionReview(sessionId);
      if (!active) return;
      if (saved) setState({ kind: "done", review: saved });
      else if (auto) request(sessionId);
      else setState({ kind: "idle" });
    })();
    return () => {
      active = false;
    };
  }, [sessionId, auto]);

  if (!sessionId || state.kind === "off") return <>{fallback}</>;
  if (state.kind === "checking") return null;

  return (
    <View
      className={`${className} rounded-2xl border border-neutral-800 bg-[#151515] p-4`}
    >
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-bold text-white">🧠 {text.title}</Text>
        {state.kind === "done" && (
          <Text
            className={`overflow-hidden rounded-full border px-2.5 py-0.5 text-xs font-semibold ${VERDICT_STYLE[state.review.verdict]}`}
          >
            {text.verdict[state.review.verdict]}
          </Text>
        )}
      </View>

      {state.kind === "done" && state.review.score !== null && (
        <View className="mt-3 flex-row items-baseline">
          <Text
            className="text-4xl font-bold text-white"
            style={{ fontVariant: ["tabular-nums"] }}
            accessibilityLabel={`${text.score} ${state.review.score}/10`}
          >
            {state.review.score}
          </Text>
          <Text className="ml-1 text-base font-semibold text-neutral-500">/10</Text>
          <Text className="ml-3 text-xs uppercase tracking-wide text-neutral-500">
            {text.score}
          </Text>
        </View>
      )}

      {state.kind === "loading" && (
        <View className="mt-3 flex-row items-center">
          <ActivityIndicator size="small" color="#22c55e" />
          <Text className="ml-2 text-sm text-neutral-400">{text.loading}</Text>
        </View>
      )}

      {(state.kind === "idle" || state.kind === "error") && sessionId && (
        <>
          {state.kind === "error" && (
            <Text className="mt-2 text-sm text-neutral-400">
              {text.errors[state.error]}
            </Text>
          )}
          <Pressable
            onPress={() => request(sessionId)}
            accessibilityRole="button"
            className="mt-3 items-center rounded-xl border border-green-500/50 py-2.5 active:opacity-70"
          >
            <Text className="text-sm font-semibold text-green-400">
              {state.kind === "error" ? text.retry : text.ask}
            </Text>
          </Pressable>
        </>
      )}

      {state.kind === "done" && (
        <>
          <Text className="mt-2 text-base font-semibold leading-snug text-white">
            {state.review.headline}
          </Text>

          {state.review.exercises.map((exercise) => {
            const call = CALL_STYLE[exercise.call];
            const bodyweight = isBodyweight(exercise.name);
            return (
              <View
                key={exercise.name}
                className="mt-3 border-t border-neutral-800 pt-3"
              >
                <View className="flex-row items-center">
                  <View className="flex-1 pr-3">
                    <Text
                      className="text-sm font-semibold text-white"
                      numberOfLines={1}
                    >
                      {exerciseLabel(exercise.name)}
                    </Text>
                    <Text
                      className={`mt-0.5 text-xs font-semibold ${call.color}`}
                    >
                      {call.icon} {text.calls[exercise.call]}
                    </Text>
                  </View>
                  {exercise.nextReps > 0 && (
                    <Text
                      className="text-base font-bold text-white"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {exercise.nextKg > 0 || bodyweight ?
                        `${formatLoad(exercise.nextKg, unitSystem, bodyweight)} × ${exercise.nextReps}`
                      : t.execute.repsChip(exercise.nextReps)}
                    </Text>
                  )}
                </View>
                {exercise.tip !== "" && (
                  <Text className="mt-1 text-xs text-neutral-400">
                    {exercise.tip}
                  </Text>
                )}
              </View>
            );
          })}

          {state.review.focus !== "" && (
            <View className="mt-3 rounded-xl bg-green-500/10 px-3 py-2.5">
              <Text className="text-sm text-white">
                <Text className="font-bold text-green-400">{text.next}: </Text>
                {state.review.focus}
              </Text>
            </View>
          )}

          {state.review.report !== "" && (
            <View className="mt-3 border-t border-neutral-800 pt-3">
              <Text className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                {text.report}
              </Text>
              <Text className="mt-1.5 text-sm leading-relaxed text-neutral-200">
                {state.review.report}
              </Text>
            </View>
          )}

          <View className="mt-3">
            <ReportAiButton kind="session" content={JSON.stringify(state.review)} />
          </View>
        </>
      )}
    </View>
  );
}
