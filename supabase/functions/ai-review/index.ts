// Edge Function ai-review (Deno): monta os dados do usuário no servidor, pede
// a análise ao Claude e guarda o resultado em ai_reviews. A chave da Anthropic
// fica só aqui (segredo ANTHROPIC_API_KEY), nunca vai para o app.
import Anthropic from "npm:@anthropic-ai/sdk@1.8.0";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2.119.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2.119.1/cors";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";

// Troca de modelo: só aqui
const MODEL = "claude-opus-5-5";
// "medium" é o padrão do Opus 5.5. "high" analisa mais a fundo, mas demora mais e
// a função tem ~150 s para responder no plano gratuito
const EFFORT = "medium";
// Inclui o raciocínio; a análise em si fica em ~3 a 5 mil tokens
const MAX_TOKENS = 32000;
const DAY_MS = 24 * 60 * 60 * 1000;
const PHOTO_BUCKET = "progress-photos";
// Limite da API da Anthropic por imagem
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
// Fotos por análise: limita custo e tamanho do pedido
const MAX_PHOTOS = 10;
// Soma das fotos: em base64 (+33%) cabe no limite de 32 MB do pedido à API
const MAX_TOTAL_PHOTO_BYTES = 20 * 1024 * 1024;
// Períodos que o app oferece, em dias
// 0 = histórico inteiro
const PERIODS = [7, 30, 60, 90, 0];
// Teto de treinos enviados (custo e contexto do modelo), os mais recentes
const MAX_SESSIONS = 200;
const DEFAULT_DAYS = 30;
const UUID = /^[0-9a-f-]{36}$/;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type PhotoType = (typeof PHOTO_TYPES)[number];

// Chat sobre uma análise: o usuário escolhe o modelo por pergunta. Limite por
// dia (UTC) de cada modelo; o app mostra os mesmos números (CHAT_LIMITS em
// src/lib/aiReview.ts)
const CHAT_MODELS = {
  opus: { id: "claude-opus-5-5", dailyLimit: 2, fallbacks: true },
  sonnet: { id: "claude-sonnet-5-5", dailyLimit: 5, fallbacks: true },
  // Haiku não tem fallback no servidor
  haiku: { id: "claude-haiku-5-5", dailyLimit: 10, fallbacks: false },
} as const;
type ChatModel = keyof typeof CHAT_MODELS;
const MAX_QUESTION_CHARS = 2000;
const CHAT_MAX_TOKENS = 16000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

// Chave de serviço: formato novo (SUPABASE_SECRET_KEYS, JSON por nome) ou legado
const serviceKey = () => {
  const keys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (keys) {
    const parsed = JSON.parse(keys) as Record<string, string>;
    return parsed.default ?? Object.values(parsed)[0];
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
};

// Dia no fuso do celular. tzOffset = getTimezoneOffset() do app, em minutos (UTC - local)
const localDate = (iso: string, tzOffset: number) =>
  new Date(Date.parse(iso) - tzOffset * 60_000);
const day = (iso: string, tzOffset: number) =>
  localDate(iso, tzOffset).toISOString().slice(0, 10);

// Segunda-feira da semana da data, no fuso do celular
const weekStart = (iso: string, tzOffset: number) => {
  const date = localDate(iso, tzOffset);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return date.toISOString().slice(0, 10);
};

// Mesma fórmula do app (Epley, até 12 reps)
const oneRepMax = (weight: number, reps: number) =>
  reps <= 0 || reps > 12 ? 0
  : reps === 1 ? weight
  : weight * (1 + reps / 30);

const round = (value: number) => Math.round(value * 10) / 10;

const dropNulls = (row: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(row).filter(([, value]) => value != null));

// Tudo filtrado por user_id: a chave de serviço ignora RLS
async function buildInput(db: SupabaseClient, userId: string, tzOffset: number, days: number) {
  const since = days ? new Date(Date.now() - days * DAY_MS).toISOString() : new Date(0).toISOString();
  const since180 = day(new Date(Date.now() - 180 * DAY_MS).toISOString(), tzOffset);

  const [profile, sessions, weights, measurements] = await Promise.all([
    db
      .from("profiles")
      .select("sex, birth_year, height_cm, weight_kg, weekly_goal, unit_system")
      .eq("user_id", userId)
      .maybeSingle(),
    db
      .from("workout_sessions")
      .select(
        "workout_name, started_at, finished_at, session_exercises(name, muscle_group, notes, position, session_sets(set_number, weight, reps, rpe, is_warmup))",
      )
      .eq("user_id", userId)
      .gte("started_at", since)
      .order("started_at", { ascending: false })
      .limit(MAX_SESSIONS),
    db
      .from("body_weights")
      .select("measured_on, weight_kg")
      .eq("user_id", userId)
      .gte("measured_on", since180)
      .order("measured_on"),
    db
      .from("body_measurements")
      .select("measured_on, neck_cm, chest_cm, arm_cm, waist_cm, hips_cm, thigh_cm, calf_cm")
      .eq("user_id", userId)
      .order("measured_on"),
  ]);
  for (const result of [profile, sessions, weights, measurements]) {
    if (result.error) throw result.error;
  }

  // Séries de trabalho (sem aquecimento) por músculo principal, por semana
  const weeklySets: Record<string, Record<string, number>> = {};
  const sessionList = [...(sessions.data ?? [])].reverse().map((session) => {
    const week = (weeklySets[weekStart(session.started_at, tzOffset)] ??= {});
    return {
      date: day(session.started_at, tzOffset),
      workout: session.workout_name,
      minutes: Math.round(
        (Date.parse(session.finished_at) - Date.parse(session.started_at)) / 60000,
      ),
      exercises: [...session.session_exercises]
        .sort((a, b) => a.position - b.position)
        .map((exercise) => {
          const sets = [...exercise.session_sets].sort((a, b) => a.set_number - b.set_number);
          week[exercise.muscle_group] =
            (week[exercise.muscle_group] ?? 0) + sets.filter((set) => !set.is_warmup).length;
          return dropNulls({
            name: exercise.name,
            muscle: exercise.muscle_group,
            notes: exercise.notes || null,
            sets: sets.map(
              (set) =>
                `${set.is_warmup ? "W " : ""}${set.weight}kg x ${set.reps}${set.rpe ? ` @${set.rpe}` : ""}`,
            ),
          });
        }),
    };
  });

  const p = profile.data;
  return {
    profile:
      p ?
        dropNulls({
          sex: p.sex,
          age: p.birth_year ? new Date().getUTCFullYear() - p.birth_year : null,
          heightCm: p.height_cm,
          weightKg: p.weight_kg,
          weeklyWorkoutGoal: p.weekly_goal || null,
          preferredUnits: p.unit_system,
        })
      : {},
    periodDays: days || "all",
    sessionsInPeriod: sessionList,
    workingSetsPerMuscleByWeek: weeklySets,
    personalRecords: await bestSets(db, userId, tzOffset),
    bodyWeightKgLast180Days: (weights.data ?? []).map((row) => `${row.measured_on}: ${row.weight_kg}`),
    bodyMeasurementsCm: (measurements.data ?? []).map(dropNulls),
  };
}

// Melhor série de todos os tempos por exercício (maior 1RM estimado) e mais reps
async function bestSets(db: SupabaseClient, userId: string, tzOffset: number) {
  const best: Record<string, { set: string; e1rmKg: number; date: string; maxReps: number }> = {};
  const PAGE = 1000;
  // ponytail: até 20 mil séries; acima disso os PRs mais antigos ficam de fora
  for (let from = 0; from < 20 * PAGE; from += PAGE) {
    const { data, error } = await db
      .from("session_sets")
      .select("weight, reps, completed_at, session_exercises(name)")
      .eq("user_id", userId)
      .eq("is_warmup", false)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw error;

    for (const row of data) {
      const name = (row.session_exercises as unknown as { name: string } | null)?.name;
      if (!name) continue;
      const e1rm = oneRepMax(row.weight, row.reps);
      const current = (best[name] ??= { set: "", e1rmKg: -1, date: "", maxReps: 0 });
      current.maxReps = Math.max(current.maxReps, row.reps);
      if (e1rm > current.e1rmKg) {
        current.e1rmKg = round(e1rm);
        current.set = `${row.weight}kg x ${row.reps}`;
        current.date = day(row.completed_at, tzOffset);
      }
    }
    if (data.length < PAGE) break;
  }
  return best;
}

// Fotos escolhidas no app (até MAX_PHOTOS), da mais antiga à mais nova, como
// blocos de imagem em base64. App antigo sem photoIds: mais antiga e mais recente
async function loadPhotos(db: SupabaseClient, userId: string, photoIds: string[] | null) {
  type Row = { id: string; taken_at: string; path: string; pose: string | null };
  let rows: Row[];
  if (photoIds) {
    const { data, error } = await db
      .from("body_photos")
      .select("id, taken_at, path, pose")
      .eq("user_id", userId)
      .in("id", photoIds)
      .order("taken_at", { ascending: true })
      .limit(MAX_PHOTOS);
    if (error) throw error;
    rows = data;
  } else {
    const pick = (ascending: boolean) =>
      db
        .from("body_photos")
        .select("id, taken_at, path, pose")
        .eq("user_id", userId)
        .order("taken_at", { ascending })
        .limit(1)
        .maybeSingle();
    const [oldest, newest] = await Promise.all([pick(true), pick(false)]);
    rows = [oldest.data, newest.data].filter(
      (row, index, list): row is Row =>
        !!row && list.findIndex((other) => other?.id === row.id) === index,
    );
  }

  const blocks: Anthropic.Beta.BetaContentBlockParam[] = [];
  let totalBytes = 0;
  for (const [index, row] of rows.entries()) {
    // O caminho vem de uma linha que o próprio usuário grava: só aceita arquivo da
    // pasta dele, senão a chave de serviço baixaria a foto de outra pessoa
    // Formato exato {uid}/{uuid}.jpg: bloqueia "uid/../outro/..."
    if (!new RegExp(`^${userId}/[0-9a-f-]{36}\\.jpg$`).test(row.path)) continue;
    const { data: blob, error } = await db.storage.from(PHOTO_BUCKET).download(row.path);
    if (error || !blob || blob.size > MAX_PHOTO_BYTES || totalBytes + blob.size > MAX_TOTAL_PHOTO_BYTES) {
      console.error("Foto ignorada:", row.id, error ?? `tamanho ${blob?.size}`);
      continue;
    }
    totalBytes += blob.size;
    const mediaType: PhotoType =
      PHOTO_TYPES.includes(blob.type as PhotoType) ? (blob.type as PhotoType) : "image/jpeg";
    // Mesma legenda do PDF (photoLabel em src/utils/claudeReport.ts)
    const label =
      rows.length === 1 ? "only photo"
      : index === 0 ? "oldest photo"
      : index === rows.length - 1 ? "most recent photo"
      : `photo ${index + 1} of ${rows.length}`;
    blocks.push(
      { type: "text", text: `Progress photo taken on ${row.taken_at} (${label}${row.pose ? `, pose: ${row.pose}` : ""}):` },
      {
        type: "image",
        source: {
          type: "base64",
          media_type: mediaType,
          data: encodeBase64(new Uint8Array(await blob.arrayBuffer())),
        },
      },
    );
  }
  return blocks;
}

const SYSTEM_PROMPT = `You are an experienced strength coach and exercise scientist reviewing one lifter's data from a workout-tracking app.

Be complete, honest and specific. Point to real exercises, numbers and dates from the data, say plainly what is going well and what is not, and skip generic filler. If data is thin or missing for a section, say so in one line and keep conclusions proportional to the evidence.

How to read the data:
- All loads are in kg. A set is written "80kg x 8 @9": weight x reps, then RPE when logged. "W" marks a warm-up set; warm-ups are excluded from records and weekly set counts.
- For bodyweight exercises the weight is only the added load (0kg = body weight alone).
- workingSetsPerMuscleByWeek counts working sets by each exercise's primary muscle only, per week starting on Monday (lifter's local time). The current week may be incomplete.
- personalRecords holds the all-time best set per exercise by estimated 1RM (Epley, up to 12 reps) and the most reps in a set.
- Exercise notes are the lifter's own words.
- Write loads in the lifter's preferred units (preferredUnits: "imperial" means lb, 1 kg = 2.2046 lb; otherwise kg).

You are not a doctor. Make no diagnoses or medical claims, and for pain or health concerns recommend a qualified professional.`;

const sectionsFor = (withPhotos: boolean) =>
  [
    "Summary",
    "Strengths",
    "Weak points",
    "Muscle balance",
    "Volume & recovery",
    "Progression",
    ...(withPhotos ? ["Body composition"] : []),
    "Next 4 weeks",
  ].join(", ");

const taskPrompt = (language: string, withPhotos: boolean) => `Write a training review for this lifter covering the training in sessionsInPeriod: the last periodDays days, or the whole logged history when periodDays is "all" (at most the 200 most recent workouts).

Format: Markdown using only "##" headings, "-" bullets, "1." numbered lists and **bold**. No tables, links, images, code or horizontal rules. Aim for roughly 700 to 1200 words.

Sections, in this order: ${sectionsFor(withPhotos)}.
- Next 4 weeks: a concrete plan with the weekly split, exercises, sets x reps, load or RPE targets, a progression rule, and what changes compared with what they do now.
${
  withPhotos ?
    "- Body composition: compare the photos cautiously (visible changes in muscle size, definition, posture). Compare photos of the same pose when they are labeled. Mention limits such as lighting, pose and angle. No body-fat percentages, no medical claims, no comments on attractiveness."
  : "- No photos were provided: do not include a body composition section."
}

Write everything, headings included, in ${languageName(language)}.`;

const languageName = (language: string) =>
  language === "pt-BR" ?
    "Brazilian Portuguese (pt-BR), with exercise names in Portuguese"
  : "English";

const chatPrompt = (language: string) => `${SYSTEM_PROMPT}

You already wrote a training review for this lifter; it is below with their current data. Now answer their follow-up questions about the review, their training and the data. Answer the question asked, directly, and stay consistent with the review unless the data shows it was wrong. Keep answers under about 300 words unless they ask for a full plan.

Format: Markdown using only "##" headings, "-" bullets, "1." numbered lists and **bold**. No tables, links, images or code.

Write in ${languageName(language)}.`;

// Erros da Anthropic viram os códigos que o app entende
function errorResponse(error: unknown) {
  if (
    error instanceof Anthropic.RateLimitError ||
    error instanceof Anthropic.InternalServerError ||
    error instanceof Anthropic.APIConnectionError
  ) {
    console.error("Anthropic indisponível:", error.message);
    return json({ error: "ai_busy" }, 503);
  }
  if (error instanceof Anthropic.APIError) {
    console.error(`Erro da Anthropic ${error.status}:`, error.message);
    return json({ error: "ai_failed" }, 502);
  }
  console.error("Erro na análise:", error);
  return json({ error: "server_error" }, 500);
}

// Uma pergunta sobre uma análise: manda a análise, os dados atuais e a conversa
// até aqui, e guarda pergunta e resposta em ai_messages
async function chat(
  db: SupabaseClient,
  apiKey: string,
  userId: string,
  body: { reviewId?: unknown; question?: unknown; model?: unknown },
  language: string,
  tzOffset: number,
) {
  const key = body.model as ChatModel;
  const model = typeof body.model === "string" && Object.hasOwn(CHAT_MODELS, key) ?
    CHAT_MODELS[key] : null;
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!model || !question || question.length > MAX_QUESTION_CHARS || typeof body.reviewId !== "string") {
    return json({ error: "bad_request" }, 400);
  }

  // A análise tem que ser do usuário (a chave de serviço ignora RLS)
  const { data: review, error: reviewError } = await db
    .from("ai_reviews")
    .select("id, content, period_days")
    .eq("id", body.reviewId)
    .eq("user_id", userId)
    .maybeSingle();
  if (reviewError) throw reviewError;
  if (!review) return json({ error: "not_found" }, 404);

  const { data: history, error: historyError } = await db
    .from("ai_messages")
    .select("role, content")
    .eq("review_id", review.id)
    .order("created_at");
  if (historyError) throw historyError;
  const input = await buildInput(db, userId, tzOffset, review.period_days);

  const { data: claimed, error: claimError } = await db.rpc("claim_ai_chat_slot", {
    p_user_id: userId,
    p_model: key,
    p_limit: model.dailyLimit,
  });
  if (claimError) throw claimError;
  if (!claimed) return json({ error: "chat_limit", model: key }, 429);

  let paid = false;
  try {
    const client = new Anthropic({ apiKey, maxRetries: 1 });
    const message = await client.beta.messages
      .stream({
        model: model.id,
        max_tokens: CHAT_MAX_TOKENS,
        ...(model.fallbacks ?
          { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
        : {}),
        thinking: { type: "adaptive" },
        output_config: { effort: "medium" },
        // Dados e análise num bloco em cache: as perguntas seguintes leem do cache
        system: [
          { type: "text", text: chatPrompt(language) },
          {
            type: "text",
            text: `Today is ${day(new Date().toISOString(), tzOffset)}. Lifter data (JSON):\n${JSON.stringify(input)}\n\nYour review:\n${review.content}`,
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: [
          ...history.map((row) => ({
            role: row.role as "user" | "assistant",
            content: row.content,
          })),
          { role: "user" as const, content: question },
        ],
      })
      .finalMessage();
    paid = true;

    const content = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    if (message.stop_reason === "refusal" || !content) {
      console.error("Chat sem resposta:", message.stop_reason, message.stop_details);
      return json({ error: "ai_failed" }, 502);
    }

    // +1 ms na resposta mantém a ordem pergunta, resposta
    const now = Date.now();
    const messages = [
      { role: "user", content: question, model: null, created_at: new Date(now).toISOString() },
      { role: "assistant", content, model: message.model, created_at: new Date(now + 1).toISOString() },
    ].map((row) => ({ ...row, id: crypto.randomUUID(), review_id: review.id, user_id: userId }));
    const { error: saveError } = await db.from("ai_messages").insert(messages);
    // Já foi paga: devolve mesmo se não salvou
    if (saveError) console.error("Erro ao salvar mensagens:", saveError);

    return json({ messages });
  } catch (error) {
    // Falhou antes de receber a resposta (nada pago): devolve a pergunta
    if (!paid) {
      const { error: releaseError } = await db.rpc("release_ai_chat_slot", {
        p_user_id: userId,
        p_model: key,
      });
      if (releaseError) console.error("Erro ao liberar a pergunta:", releaseError);
    }
    throw error;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    console.error("ANTHROPIC_API_KEY não configurada");
    return json({ error: "not_configured" }, 500);
  }

  const db = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Quem chamou: valida o JWT do usuário no Auth
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  const { data: auth } = token ? await db.auth.getUser(token) : { data: { user: null } };
  const user = auth.user;
  if (!user) return json({ error: "unauthorized" }, 401);

  let body: {
    action?: unknown;
    language?: unknown;
    includePhotos?: unknown;
    photoIds?: unknown;
    days?: unknown;
    tzOffset?: unknown;
    reviewId?: unknown;
    question?: unknown;
    model?: unknown;
  } = {};
  try {
    body = await req.json();
  } catch {
    // Corpo vazio ou inválido: usa os padrões
  }
  const language = body.language === "pt-BR" ? "pt-BR" : "en";
  const includePhotos = body.includePhotos === true;
  const days =
    typeof body.days === "number" && PERIODS.includes(body.days) ? body.days : DEFAULT_DAYS;
  // Ids das fotos escolhidas: só UUIDs, no máximo MAX_PHOTOS (a consulta filtra pelo dono)
  const photoIds =
    Array.isArray(body.photoIds) ?
      body.photoIds
        .filter((id): id is string => typeof id === "string" && UUID.test(id))
        .slice(0, MAX_PHOTOS)
    : null;
  // Fusos reais vão de -14 h a +12 h; fora disso (ou app antigo) fica UTC
  const tzOffset =
    typeof body.tzOffset === "number" && Math.abs(body.tzOffset) <= 840 ? body.tzOffset : 0;

  if (body.action === "chat") {
    try {
      return await chat(db, apiKey, user.id, body, language, tzOffset);
    } catch (error) {
      return errorResponse(error);
    }
  }

  // Vaga reservada e ainda não paga: se a chamada falhar antes da resposta, devolve
  let slotClaimed = false;
  let paid = false;
  try {
    const input = await buildInput(db, user.id, tzOffset, days);
    // Sem treino no período não há o que analisar (e não gasta a vaga)
    if (input.sessionsInPeriod.length === 0) return json({ error: "no_data" }, 422);

    // Limite: 1 análise por 24 h, reservado de forma atômica em ai_review_usage
    // (apagar uma análise do histórico não libera outra)
    const { data: retryAt, error: claimError } = await db.rpc("claim_ai_review_slot", {
      p_user_id: user.id,
    });
    if (claimError) throw claimError;
    if (retryAt) return json({ error: "rate_limited", retryAt }, 429);
    slotClaimed = true;

    const photos = includePhotos ? await loadPhotos(db, user.id, photoIds) : [];
    const withPhotos = photos.length > 0;

    const client = new Anthropic({ apiKey, maxRetries: 1 });
    // Streaming evita timeout HTTP em respostas longas; finalMessage junta tudo.
    // fallbacks "default": se o modelo recusar por política, a API tenta outro
    // modelo na mesma chamada
    const message = await client.beta.messages
      .stream({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: EFFORT },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              ...photos,
              {
                type: "text",
                text: `Today is ${day(new Date().toISOString(), tzOffset)}. Lifter data (JSON):\n${JSON.stringify(input)}\n\n${taskPrompt(language, withPhotos)}`,
              },
            ],
          },
        ],
      })
      .finalMessage();
    paid = true;

    if (message.stop_reason === "refusal") {
      console.error("Recusa:", message.stop_details);
      return json({ error: "ai_failed" }, 502);
    }
    const content = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    if (!content) return json({ error: "ai_failed" }, 502);

    const review = {
      id: crypto.randomUUID(),
      user_id: user.id,
      created_at: new Date().toISOString(),
      language,
      included_photos: withPhotos,
      period_days: days,
      content,
      model: message.model,
    };
    const { error: saveError } = await db.from("ai_reviews").insert(review);
    // A análise já foi paga: devolve mesmo se não salvou (só não entra no histórico)
    if (saveError) console.error("Erro ao salvar análise:", saveError);

    return json({ review });
  } catch (error) {
    // Falhou antes de receber a resposta (nada pago): devolve a vaga
    if (slotClaimed && !paid) {
      const { error: releaseError } = await db.from("ai_review_usage").delete().eq("user_id", user.id);
      if (releaseError) console.error("Erro ao liberar a vaga:", releaseError);
    }
    return errorResponse(error);
  }
});
