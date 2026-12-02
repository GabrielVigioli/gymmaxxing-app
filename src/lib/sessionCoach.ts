// Coach pós-treino: avaliação curta de um treino, feita pela Edge Function
// ai-review (action "session") e guardada em session_reviews.
import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getLanguage } from "@/i18n";
import {
  normalizeLiveTip,
  normalizeSessionReview,
  type LiveTip,
  type SessionReview,
} from "../../supabase/functions/_shared/coach";

export type { SessionReview };
export type SessionCoachError =
  | "pending" // treino ainda não chegou ao servidor (fila sem rede)
  | "in_progress"
  | "rate_limited"
  | "failed";

// Liberado por conta no servidor (AI_ALLOWED_USERS). Guardado na memória: a
// resposta só muda com deploy, e o card não deve piscar a cada tela
let enabled: Promise<boolean> | null = null;
export const coachEnabled = () =>
  (enabled ??= (async () => {
    try {
      const { data, error } = await supabase.functions.invoke("ai-review", {
        body: { action: "status" },
      });
      // sessionCoach: só a função nova entende "session"; a antiga cairia na
      // análise completa do período, bem mais cara
      return !error && data?.enabled === true && data?.sessionCoach === true;
    } catch {
      return false;
    }
  })().then((value) => {
    // Falha de rede não fica guardada: tenta de novo na próxima tela
    if (!value) enabled = null;
    return value;
  }));

// Avaliação já feita deste treino, ou null
export async function loadSessionReview(
  sessionId: string,
): Promise<SessionReview | null> {
  const { data, error } = await supabase
    .from("session_reviews")
    .select("review")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (error || !data?.review) return null;
  return normalizeSessionReview(data.review);
}

export async function requestSessionReview(
  sessionId: string,
): Promise<{ review: SessionReview } | { error: SessionCoachError }> {
  const { data, error } = await supabase.functions.invoke("ai-review", {
    body: {
      action: "session",
      sessionId,
      language: getLanguage(),
      tzOffset: new Date().getTimezoneOffset(),
    },
  });
  if (!error && data?.review)
    return { review: normalizeSessionReview(data.review) };
  if (error instanceof FunctionsFetchError) return { error: "failed" };
  if (error instanceof FunctionsHttpError) {
    const body = await (error.context as Response).json().catch(() => null);
    if (body?.error === "not_found") return { error: "pending" };
    if (body?.error === "in_progress") return { error: "in_progress" };
    if (body?.error === "rate_limited") return { error: "rate_limited" };
  }
  return { error: "failed" };
}

// Dica do coach durante o treino. Guardada na memória pela "assinatura" das
// séries: a mesma situação não paga de novo ao voltar para o exercício
export type { LiveTip };
const liveTips = new Map<string, Promise<LiveTip | null>>();

export function requestLiveTip(
  key: string,
  input: {
    workoutName: string;
    exercise: { name: string; targetSets: number; targetReps: number; targetKg: number | null };
    today: string[];
    appSuggestion: { kg: number; reps: number } | null;
  },
): Promise<LiveTip | null> {
  const cached = liveTips.get(key);
  if (cached) return cached;
  const pending = supabase.functions
    .invoke("ai-review", {
      body: { action: "live", language: getLanguage(), ...input },
    })
    .then(({ data, error }) =>
      !error && data?.tip ? normalizeLiveTip(data.tip) : null,
    )
    .catch(() => null)
    .then((tip) => {
      // Erro não fica guardado: o próximo pedido tenta de novo
      if (!tip) liveTips.delete(key);
      return tip;
    });
  liveTips.set(key, pending);
  return pending;
}
