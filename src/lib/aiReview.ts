import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { Language } from "@/i18n";

export type AiReview = {
  id: string;
  createdAt: string;
  language: string | null;
  includedPhotos: boolean;
  content: string;
  model: string | null;
};

export type AiReviewError =
  | "rate_limited"
  | "offline"
  | "not_deployed"
  | "no_data"
  | "unauthorized"
  | "busy"
  | "failed";

export type GenerateResult =
  | { review: AiReview }
  | { error: AiReviewError; retryAt?: string };

type Row = {
  id: string;
  created_at: string;
  language: string | null;
  included_photos: boolean;
  content: string;
  model: string | null;
};

const toAiReview = (row: Row): AiReview => ({
  id: row.id,
  createdAt: row.created_at,
  language: row.language,
  includedPhotos: row.included_photos,
  content: row.content,
  model: row.model,
});

// Pede uma análise nova à Edge Function ai-review (pode levar 30 a 60 s).
// A função monta os dados no servidor; o app só manda idioma e consentimento
export async function generateAiReview(
  language: Language,
  includePhotos: boolean,
): Promise<GenerateResult> {
  const { data, error } = await supabase.functions.invoke("ai-review", {
    body: { language, includePhotos },
  });
  if (!error) return { review: toAiReview(data.review) };

  if (error instanceof FunctionsFetchError) return { error: "offline" };
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const body = await response.json().catch(() => null);
    // 404 sem o nosso código de erro = a função não existe no projeto
    if (response.status === 404 && !body?.error) return { error: "not_deployed" };
    if (body?.error === "rate_limited") {
      return { error: "rate_limited", retryAt: body.retryAt };
    }
    if (body?.error === "no_data") return { error: "no_data" };
    if (body?.error === "ai_busy") return { error: "busy" };
    if (response.status === 401) return { error: "unauthorized" };
  }
  console.log("Erro ao gerar análise por IA:", error);
  return { error: "failed" };
}

// Mais recente primeiro
export async function fetchAiReviews(): Promise<AiReview[] | null> {
  const { data, error } = await supabase
    .from("ai_reviews")
    .select("id, created_at, language, included_photos, content, model")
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
