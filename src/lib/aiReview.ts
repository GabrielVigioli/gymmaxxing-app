import { Clipboard } from "react-native";
import { File, Paths } from "expo-file-system";
import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/currentUser";
import { fetchAllSessions, fetchBody, share, writePdf } from "@/lib/dataExport";
import { fetchBodyPhotos } from "@/lib/bodyPhotos";
import { Language } from "@/i18n";
import {
  buildClaudeReport,
  buildClaudeReportHtml,
  recentSessions,
  type ReportLabels,
  type ReportPhoto,
} from "@/utils/claudeReport";
import { localDate } from "@/utils/dataExport";
import { exercises as catalog } from "@/data/exercises";
import { fetchCustomExercises } from "@/lib/customExercises";
import type { CoachReview } from "../../supabase/functions/_shared/coach";

export type {
  CoachReview,
  RoutineTweak,
  PlanDay,
  PlanExercise,
} from "../../supabase/functions/_shared/coach";

export type AiReview = {
  id: string;
  createdAt: string;
  language: string | null;
  includedPhotos: boolean;
  periodDays: number;
  content: string;
  model: string | null;
  // Análise em JSON (cartões e plano); null nas análises antigas, só markdown
  structured: CoachReview | null;
};

export type AiReviewError =
  | "rate_limited"
  | "offline"
  | "not_deployed"
  | "no_data"
  | "unauthorized"
  | "busy"
  | "chat_limit"
  | "not_enabled"
  | "failed";

export type GenerateResult =
  { review: AiReview } | { error: AiReviewError; retryAt?: string };

type Row = {
  id: string;
  created_at: string;
  language: string | null;
  included_photos: boolean;
  period_days: number;
  content: string;
  model: string | null;
  structured?: unknown;
};

const toAiReview = (row: Row): AiReview => ({
  id: row.id,
  createdAt: row.created_at,
  language: row.language,
  includedPhotos: row.included_photos,
  periodDays: row.period_days,
  content: row.content,
  model: row.model,
  structured: (row.structured as CoachReview | null) ?? null,
});

// Catálogo e exercícios criados pelo usuário, em inglês como no banco
async function exerciseNames() {
  const custom = await fetchCustomExercises();
  return [...catalog, ...custom].map((e) => e.name);
}

// Recuperação da análise quando a conexão cai: só depois de 20 s de chamada, até ~90 s
const RECOVER_AFTER_MS = 20_000;
const RECOVER_TRIES = 18;
const RECOVER_WAIT_MS = 5_000;

// Pede uma análise nova à Edge Function ai-review (pode levar 30 a 60 s).
// A função monta os dados no servidor; o app só manda idioma, fotos escolhidas e fuso
export async function generateAiReview(
  language: Language,
  photoIds: string[],
  days: number,
): Promise<GenerateResult> {
  const startedAt = Date.now();
  const before = await fetchAiReviews();
  const { data, error } = await supabase.functions.invoke("ai-review", {
    // Fuso do celular: os dias do relatório batem com os do app
    body: {
      language,
      includePhotos: photoIds.length > 0,
      photoIds,
      days,
      tzOffset: new Date().getTimezoneOffset(),
      // Nomes que o plano pode usar: o botão "Usar este plano" acha cada um no catálogo
      exerciseNames: await exerciseNames(),
    },
  });
  if (!error) return { review: toAiReview(data.review) };
  const result = await invokeError(error);
  // A análise leva 1 a 2 min e a conexão do celular às vezes cai antes da resposta;
  // o servidor continua e salva. Se a chamada ficou aberta um tempo, procura a análise
  // nova no histórico antes de mostrar o erro (a vaga do dia já foi gasta)
  const longCall = Date.now() - startedAt > RECOVER_AFTER_MS;
  if (
    before &&
    longCall &&
    (result.error === "offline" || result.error === "failed")
  ) {
    const known = new Set(before.map((review) => review.id));
    for (let i = 0; i < RECOVER_TRIES; i++) {
      const fresh = (await fetchAiReviews())?.find(
        (review) => !known.has(review.id),
      );
      if (fresh) return { review: fresh };
      await new Promise((resolve) => setTimeout(resolve, RECOVER_WAIT_MS));
    }
  }
  return result;
}

// Se a conta pode usar a análise no app (a função libera só os ids em AI_ALLOWED_USERS).
// Na dúvida (offline, função antiga) esconde: o relatório em PDF continua para todos
export async function aiReviewEnabled(): Promise<boolean> {
  const { data, error } = await supabase.functions.invoke("ai-review", {
    body: { action: "status" },
  });
  return !error && data?.enabled === true;
}

// Erro da Edge Function no código que a tela mostra
async function invokeError(
  error: unknown,
): Promise<{ error: AiReviewError; retryAt?: string }> {
  if (error instanceof FunctionsFetchError) return { error: "offline" };
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const body = await response.json().catch(() => null);
    // 404 sem o nosso código de erro = a função não existe no projeto
    if (response.status === 404 && !body?.error)
      return { error: "not_deployed" };
    if (body?.error === "rate_limited") {
      return { error: "rate_limited", retryAt: body.retryAt };
    }
    if (body?.error === "chat_limit") return { error: "chat_limit" };
    if (body?.error === "ai_not_enabled") return { error: "not_enabled" };
    if (body?.error === "no_data") return { error: "no_data" };
    if (body?.error === "ai_busy") return { error: "busy" };
    if (response.status === 401) return { error: "unauthorized" };
  }
  console.log("Erro na função ai-review:", error);
  return { error: "failed" };
}

// --- Chat sobre uma análise ---

export type ChatModel = "opus" | "sonnet" | "haiku";

// Perguntas por dia (UTC) em cada modelo. Só para mostrar: quem limita é a
// função ai-review (CHAT_MODELS), mantenha os dois iguais
export const CHAT_LIMITS: Record<ChatModel, number> = {
  opus: 2,
  sonnet: 5,
  haiku: 10,
};

export type AiMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

type MessageRow = {
  id: string;
  role: string;
  content: string;
  created_at: string;
};

const toAiMessage = (row: MessageRow): AiMessage => ({
  id: row.id,
  role: row.role === "user" ? "user" : "assistant",
  content: row.content,
  createdAt: row.created_at,
});

export async function fetchAiMessages(
  reviewId: string,
): Promise<AiMessage[] | null> {
  const { data, error } = await supabase
    .from("ai_messages")
    .select("id, role, content, created_at")
    .eq("review_id", reviewId)
    .order("created_at");

  if (error) {
    console.log("Erro ao buscar conversa da análise:", error);
    return null;
  }
  return data.map(toAiMessage);
}

// Perguntas já feitas hoje (UTC) em cada modelo
export async function fetchChatUsage(): Promise<Record<ChatModel, number>> {
  const used = { opus: 0, sonnet: 0, haiku: 0 };
  const { data, error } = await supabase
    .from("ai_chat_usage")
    .select("model, count")
    .eq("day", new Date().toISOString().slice(0, 10));

  if (error) console.log("Erro ao buscar uso do chat:", error);
  for (const row of data ?? []) {
    if (row.model in used) used[row.model as ChatModel] = row.count;
  }
  return used;
}

export type AskResult = { messages: AiMessage[] } | { error: AiReviewError };

// Pergunta e resposta voltam juntas, já salvas no histórico
export async function askAiReview(
  reviewId: string,
  question: string,
  model: ChatModel,
  language: Language,
): Promise<AskResult> {
  const { data, error } = await supabase.functions.invoke("ai-review", {
    body: {
      action: "chat",
      reviewId,
      question,
      model,
      language,
      tzOffset: new Date().getTimezoneOffset(),
    },
  });
  if (!error) return { messages: data.messages.map(toAiMessage) };
  return invokeError(error);
}

// Mais recente primeiro
export async function fetchAiReviews(): Promise<AiReview[] | null> {
  const { data, error } = await supabase
    .from("ai_reviews")
    .select(
      "id, created_at, language, included_photos, period_days, content, model, structured",
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.log("Erro ao buscar análises por IA:", error);
    return null;
  }
  return data.map(toAiReview);
}

export async function deleteAiReview(id: string) {
  const { error } = await supabase.from("ai_reviews").delete().eq("id", id);

  if (error) {
    console.log("Erro ao apagar análise por IA:", error);
    return false;
  }
  return true;
}

// --- Caminho grátis: o usuário manda o relatório ao Claude pelo próprio plano ---

// Fotos escolhidas, da mais antiga à mais nova, baixadas e em base64.
// Foto que falhar fica de fora, como na função
async function loadReportPhotos(photoIds: string[]): Promise<ReportPhoto[]> {
  if (photoIds.length === 0) return [];
  const photos = (await fetchBodyPhotos()) ?? [];
  const picked = photos
    .filter((photo) => !!photo.url && photoIds.includes(photo.id))
    .reverse();
  const result: ReportPhoto[] = [];
  for (const [index, photo] of picked.entries()) {
    try {
      const file = await File.downloadFileAsync(
        photo.url!,
        new File(Paths.cache, `claude-photo-${index}.jpg`),
        { idempotent: true },
      );
      result.push({
        date: photo.date,
        pose: photo.pose,
        base64: await file.base64(),
      });
      file.delete();
    } catch (error) {
      console.log("Foto ignorada no relatório:", error);
    }
  }
  return result;
}

// Monta o markdown com os dados do servidor. null = nenhum treino no período
async function buildReport(
  language: Language,
  labels: ReportLabels,
  photos: ReportPhoto[],
  days: number,
) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sem usuário logado");

  const [sessions, { weights, measurements }, profile] = await Promise.all([
    fetchAllSessions(),
    fetchBody(),
    supabase
      .from("profiles")
      .select(
        "sex, birth_year, height_cm, weight_kg, weekly_goal, unit_system, training_goals, experience, equipment, injuries",
      )
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (profile.error) throw profile.error;

  const now = new Date();
  if (recentSessions(sessions, now, days).length === 0) return null;

  const p = profile.data;
  return buildClaudeReport({
    now,
    language,
    labels,
    profile: p && {
      sex: p.sex,
      birthYear: p.birth_year,
      heightCm: p.height_cm,
      weightKg: p.weight_kg,
      weeklyGoal: p.weekly_goal,
      unitSystem: p.unit_system,
      trainingGoals: p.training_goals,
      experience: p.experience,
      equipment: p.equipment,
      injuries: p.injuries,
    },
    sessions,
    weights,
    measurements,
    days,
    withPhotos: photos.length > 0,
  });
}

// Gera o PDF (instruções, dados e fotos se consentiu) e abre o menu de
// compartilhar para o usuário escolher o app do Claude. Lança em caso de erro
export async function shareClaudeReport(
  language: Language,
  labels: ReportLabels,
  photoIds: string[],
  days: number,
): Promise<"shared" | "no_data"> {
  const photos = await loadReportPhotos(photoIds);
  const markdown = await buildReport(language, labels, photos, days);
  if (markdown === null) return "no_data";

  const file = await writePdf(
    buildClaudeReportHtml(markdown, photos, language),
    `gymmaxxing-claude-${localDate(new Date().toISOString())}.pdf`,
  );
  await share(file, "application/pdf", "com.adobe.pdf");
  return "shared";
}

// Alternativa sem PDF: copia o texto (sem fotos) para colar numa conversa.
// Clipboard do próprio React Native (descontinuado, mas sem dependência nova)
export async function copyClaudeReport(
  language: Language,
  labels: ReportLabels,
  days: number,
): Promise<"copied" | "no_data"> {
  const markdown = await buildReport(language, labels, [], days);
  if (markdown === null) return "no_data";
  Clipboard.setString(markdown);
  return "copied";
}
