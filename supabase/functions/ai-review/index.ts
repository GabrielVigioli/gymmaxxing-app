// Edge Function ai-review (Deno): monta os dados do usuário no servidor, pede
// a análise ao Claude e guarda o resultado em ai_reviews. A chave da Anthropic
// fica só aqui (segredo ANTHROPIC_API_KEY), nunca vai para o app.
import Anthropic from "npm:@anthropic-ai/sdk@1.8.0";
import { createClient, SupabaseClient } from "npm:@supabase/supabase-js@2.119.1";
import { corsHeaders } from "npm:@supabase/supabase-js@2.119.1/cors";
import { encodeBase64 } from "jsr:@std/encoding@1/base64";
import {
  languageName,
  liveChatPrompt,
  LIVE_TIP_SCHEMA,
  liveTipPrompt,
  normalizeLiveTip,
  normalizeReview,
  normalizeSessionReview,
  REVIEW_SCHEMA,
  reviewMarkdown,
  reviewTaskPrompt,
  SESSION_REVIEW_SCHEMA,
  sessionReviewPrompt,
  SYSTEM_PROMPT,
  trainingStats,
} from "../_shared/coach.ts";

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
const MAX_EXERCISE_NAMES = 500;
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
// Mensagens anteriores reenviadas no chat (as mais recentes): o custo por pergunta não cresce sem fim
const CHAT_HISTORY_LIMIT = 20;

// Coach pós-treino: modelo rápido, resposta curta. Teto por dia além de 1 por treino
const SESSION_MODEL = "claude-sonnet-5-5";
const SESSION_MAX_TOKENS = 8000;
const SESSION_DAILY_LIMIT = 6;
// Avaliação reservada há mais que isso sem resposta (função caiu no meio): pode tentar de novo
const SESSION_STALE_MS = 3 * 60 * 1000;
// Treinos anteriores do mesmo treino enviados para comparar
const SESSION_HISTORY = 3;
const SESSION_SELECT =
  "id, workout_id, workout_name, started_at, finished_at, feeling, notes, session_exercises(name, muscle_group, notes, position, target_sets, target_reps, target_weight, session_sets(set_number, weight, reps, rpe, is_warmup, flag, flag_reps))";

// Coach durante o treino: modelo mais rápido, uma linha por série. Limite por dia
// no mesmo contador do chat (ai_chat_usage, modelo "live")
const LIVE_MODEL = "claude-haiku-5-5";
const LIVE_MAX_TOKENS = 1000;
const LIVE_DAILY_LIMIT = 80;
const LIVE_MAX_SETS = 20;
// Treinos anteriores do exercício enviados (com notas, reps e marcas)
const LIVE_HISTORY = 5;
// Chat do exercício no treino: perguntas livres, modelo médio. Conversa fica no
// aparelho; o app reenvia as últimas mensagens
const LIVE_CHAT_MODEL = "claude-sonnet-5-5";
const LIVE_CHAT_MAX_TOKENS = 4000;
const LIVE_CHAT_DAILY_LIMIT = 30;
const LIVE_CHAT_HISTORY = 12;
const LIVE_QUESTION_CHARS = 500;

// Quem pode usar a IA dentro do app: ids separados por vírgula no secret AI_ALLOWED_USERS,
// ou "*" para todos.
// ponytail: lista fixa de ids; quando houver plano pago, trocar aiEnabledFor por
// uma consulta à assinatura do usuário (único ponto que decide o acesso). Vazio ou não configurado = ninguém: se o secret faltar no deploy,
// nenhuma conta gasta a chave da Anthropic. Os outros usuários continuam com o
// relatório em PDF, que vai para a conta Claude deles.
const allowedUsers = () =>
  (Deno.env.get("AI_ALLOWED_USERS") ?? "").split(",").map((id) => id.trim()).filter(Boolean);
const aiEnabledFor = (userId: string) => {
  const allowed = allowedUsers();
  return allowed.includes("*") || allowed.includes(userId);
};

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

const dropNulls = (row: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(row).filter(([, value]) => value != null));

// Tudo filtrado por user_id: a chave de serviço ignora RLS
async function buildInput(db: SupabaseClient, userId: string, tzOffset: number, days: number) {
  const since = days ? new Date(Date.now() - days * DAY_MS).toISOString() : new Date(0).toISOString();
  const since180 = day(new Date(Date.now() - 180 * DAY_MS).toISOString(), tzOffset);

  const [profile, sessions, weights, measurements, cardio, records, verdicts, routines] = await Promise.all([
    db
      .from("profiles")
      .select("sex, birth_year, height_cm, weight_kg, weekly_goal, unit_system, training_goals, experience, equipment, injuries")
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
    db
      .from("cardio_sessions")
      .select("kind, performed_on, duration_seconds, distance_m")
      .eq("user_id", userId)
      .gte("performed_on", day(since, tzOffset))
      .order("performed_on")
      .limit(MAX_SESSIONS),
    // Melhor série por exercício, calculada no banco
    db.rpc("ai_best_sets", { p_user_id: userId }),
    // O que o coach de cada treino já disse no período
    db
      .from("session_reviews")
      .select("created_at, review")
      .eq("user_id", userId)
      .gte("created_at", since)
      .not("review", "is", null)
      .order("created_at")
      .limit(MAX_SESSIONS),
    // Rotinas atuais: base dos ajustes pequenos (tweaks)
    db
      .from("workouts")
      .select("name, workout_exercises(name, target_sets, target_reps, target_weight, position)")
      .eq("user_id", userId)
      .order("position"),
  ]);
  for (const result of [profile, sessions, weights, measurements, cardio, records, verdicts, routines]) {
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

  // Mesmos treinos em formato simples para as contas prontas
  const statSessions = [...(sessions.data ?? [])].reverse().map((session) => ({
    date: day(session.started_at, tzOffset),
    exercises: session.session_exercises.map((exercise) => ({
      name: exercise.name,
      sets: exercise.session_sets.map((set) => ({ weight: set.weight, reps: set.reps, warmup: set.is_warmup })),
    })),
  }));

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
          trainingGoals: p.training_goals,
          experience: p.experience,
          equipment: p.equipment,
          injuries: p.injuries?.trim() || null,
        })
      : {},
    periodDays: days || "all",
    trainingStats: trainingStats(
      statSessions,
      p?.weekly_goal ?? null,
      day(new Date().toISOString(), tzOffset),
    ),
    sessionsInPeriod: sessionList,
    workingSetsPerMuscleByWeek: weeklySets,
    personalRecords: Object.fromEntries(
      (records.data ?? []).map((r: { name: string; weight: number; reps: number; e1rm: number; completed_at: string; max_reps: number }) => [
        r.name,
        { set: `${r.weight}kg x ${r.reps}`, e1rmKg: Number(r.e1rm), date: day(r.completed_at, tzOffset), maxReps: r.max_reps },
      ]),
    ),
    cardioInPeriod: (cardio.data ?? []).map((row) =>
      dropNulls({
        date: row.performed_on,
        kind: row.kind,
        minutes: Math.round(row.duration_seconds / 60),
        km: row.distance_m ? Math.round(row.distance_m / 100) / 10 : null,
      }),
    ),
    bodyWeightKgLast180Days: (weights.data ?? []).map((row) => `${row.measured_on}: ${row.weight_kg}`),
    bodyMeasurementsCm: (measurements.data ?? []).map(dropNulls),
    currentRoutines: (routines.data ?? []).map((routine) => ({
      name: routine.name ?? "",
      exercises: [...routine.workout_exercises]
        .sort((a, b) => a.position - b.position)
        .map(
          (e) =>
            `${e.name}: ${e.target_sets} x ${e.target_reps}${e.target_weight ? ` @${e.target_weight}kg` : ""}`,
        ),
    })),
    sessionCoachVerdicts: (verdicts.data ?? []).map((row) => {
      const review = normalizeSessionReview(row.review);
      const score = review.score === null ? "" : ` ${review.score}/10`;
      return `${day(row.created_at, tzOffset)}: ${review.verdict}${score}, ${review.headline} Focus: ${review.focus}`;
    }),
  };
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

const chatPrompt = (language: string) => `${SYSTEM_PROMPT}

You already wrote a training review for this lifter; it is below with their current data. Now answer their follow-up questions about the review, their training and the data. Answer the question asked, directly, and stay consistent with the review unless the data shows it was wrong. Keep answers under about 300 words unless they ask for a full plan.

Format: Markdown using only "##" headings, "-" bullets, "1." numbered lists and **bold**. No tables, links, images or code.

Write in ${languageName(language)}.`;

// Última análise do usuário, para o coach ver se a pessoa seguiu as ações.
// A versão em JSON é menor; análise antiga (só markdown) vai cortada
async function lastReview(db: SupabaseClient, userId: string) {
  const { data, error } = await db
    .from("ai_reviews")
    .select("created_at, content, structured")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const s = data.structured as { summary?: string; actions?: unknown; plan?: { overview?: string } } | null;
  return {
    date: data.created_at.slice(0, 10),
    ...(s ?
      { summary: s.summary, actions: s.actions, planOverview: s.plan?.overview }
    : { review: data.content.slice(0, 6000) }),
  };
}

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

  const { data: recent, error: historyError } = await db
    .from("ai_messages")
    .select("role, content")
    .eq("review_id", review.id)
    .order("created_at", { ascending: false })
    .limit(CHAT_HISTORY_LIMIT);
  if (historyError) throw historyError;
  const history = (recent ?? []).reverse();

  // Reserva a pergunta antes das consultas pesadas; se algo falhar antes de pagar, devolve
  const { data: claimed, error: claimError } = await db.rpc("claim_ai_chat_slot", {
    p_user_id: userId,
    p_model: key,
    p_limit: model.dailyLimit,
  });
  if (claimError) throw claimError;
  if (!claimed) return json({ error: "chat_limit", model: key }, 429);

  let paid = false;
  try {
    const input = await buildInput(db, userId, tzOffset, review.period_days);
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

type SessionRow = {
  id: string;
  workout_id: string | null;
  workout_name: string;
  started_at: string;
  finished_at: string;
  feeling: number | null;
  notes: string | null;
  session_exercises: {
    name: string;
    muscle_group: string;
    notes: string | null;
    position: number;
    target_sets: number;
    target_reps: number;
    target_weight: number | null;
    session_sets: {
      set_number: number;
      weight: number;
      reps: number;
      rpe: number | null;
      is_warmup: boolean;
      flag: string | null;
      flag_reps: number | null;
    }[];
  }[];
};
type SessionSetRow = SessionRow["session_exercises"][number]["session_sets"][number];

// "80kg x 8+2 assisted @9": mesma notação explicada em sessionReviewPrompt
const sessionSetLine = (set: SessionSetRow) => {
  const flagReps = set.flag && set.flag_reps && set.flag_reps < set.reps ? set.flag_reps : 0;
  const reps =
    !set.flag ? `${set.reps}`
    : flagReps ? `${set.reps - flagReps}+${flagReps} ${set.flag}`
    : `${set.reps} ${set.flag}`;
  return `${set.is_warmup ? "W " : ""}${set.weight}kg x ${reps}${set.rpe ? ` @${set.rpe}` : ""}`;
};

const FEELINGS = ["", "awful", "tired", "normal", "good", "great"];

const sessionSummary = (session: SessionRow, tzOffset: number) => ({
  date: day(session.started_at, tzOffset),
  minutes: Math.round((Date.parse(session.finished_at) - Date.parse(session.started_at)) / 60000),
  // Como a pessoa disse que estava no dia e a nota geral (sono, energia, dor...)
  ...dropNulls({
    feeling: FEELINGS[session.feeling ?? 0] || null,
    dayNotes: session.notes?.trim().slice(0, 1000) || null,
  }),
  exercises: [...session.session_exercises]
    .sort((a, b) => a.position - b.position)
    .map((exercise) =>
      dropNulls({
        name: exercise.name,
        muscle: exercise.muscle_group,
        target: `${exercise.target_sets} x ${exercise.target_reps}${exercise.target_weight ? ` @ ${exercise.target_weight}kg` : ""}`,
        notes: exercise.notes || null,
        // Aquecimento primeiro, depois as séries de trabalho
        sets: [...exercise.session_sets]
          .sort((a, b) => Number(b.is_warmup) - Number(a.is_warmup) || a.set_number - b.set_number)
          .map(sessionSetLine),
      }),
    ),
});

// Avaliação curta de um treino. Uma por treino (session_reviews.session_id é a
// chave): a linha é reservada antes de chamar o modelo e apagada se der erro
async function sessionReview(
  db: SupabaseClient,
  apiKey: string,
  userId: string,
  sessionId: unknown,
  language: string,
  tzOffset: number,
) {
  if (typeof sessionId !== "string" || !UUID.test(sessionId)) {
    return json({ error: "bad_request" }, 400);
  }

  // O treino tem que ser do usuário (a chave de serviço ignora RLS)
  const { data: session, error: sessionError } = await db
    .from("workout_sessions")
    .select(SESSION_SELECT)
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle<SessionRow>();
  if (sessionError) throw sessionError;
  // Treino ainda na fila do aparelho (sem rede) também cai aqui
  if (!session) return json({ error: "not_found" }, 404);

  const { data: existing, error: existingError } = await db
    .from("session_reviews")
    .select("review, created_at")
    .eq("session_id", sessionId)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.review) return json({ review: existing.review });
  if (existing) {
    if (Date.now() - Date.parse(existing.created_at) < SESSION_STALE_MS) {
      return json({ error: "in_progress" }, 409);
    }
    await db.from("session_reviews").delete().eq("session_id", sessionId).is("review", null);
  }

  const { count, error: countError } = await db
    .from("session_reviews")
    .select("session_id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", new Date(Date.now() - DAY_MS).toISOString());
  if (countError) throw countError;
  if ((count ?? 0) >= SESSION_DAILY_LIMIT) return json({ error: "rate_limited" }, 429);

  // Reserva o treino: outro toque ao mesmo tempo bate na chave e não paga de novo
  const { error: claimError } = await db
    .from("session_reviews")
    .insert({ session_id: sessionId, user_id: userId, language });
  if (claimError?.code === "23505") return json({ error: "in_progress" }, 409);
  if (claimError) throw claimError;

  let saved = false;
  try {
    const sameWorkout = db
      .from("workout_sessions")
      .select(SESSION_SELECT)
      .eq("user_id", userId)
      .lt("started_at", session.started_at)
      .order("started_at", { ascending: false })
      .limit(SESSION_HISTORY);
    const [before, profile] = await Promise.all([
      session.workout_id ?
        sameWorkout.eq("workout_id", session.workout_id)
      : sameWorkout.eq("workout_name", session.workout_name),
      db
        .from("profiles")
        .select("sex, birth_year, height_cm, weight_kg, unit_system, training_goals, experience, equipment, injuries")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);
    if (before.error) throw before.error;
    if (profile.error) throw profile.error;

    const p = profile.data;
    const input = {
      profile:
        p ?
          dropNulls({
            sex: p.sex,
            age: p.birth_year ? new Date().getUTCFullYear() - p.birth_year : null,
            heightCm: p.height_cm,
            weightKg: p.weight_kg,
            preferredUnits: p.unit_system,
            trainingGoals: p.training_goals,
            experience: p.experience,
            equipment: p.equipment,
            injuries: p.injuries?.trim() || null,
          })
        : {},
      workout: session.workout_name,
      today: sessionSummary(session, tzOffset),
      before: ((before.data ?? []) as SessionRow[]).map((row) => sessionSummary(row, tzOffset)),
    };

    const client = new Anthropic({ apiKey, maxRetries: 1 });
    const message = await client.beta.messages
      .stream({
        model: SESSION_MODEL,
        max_tokens: SESSION_MAX_TOKENS,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive" },
        output_config: { effort: "low", format: { type: "json_schema", schema: SESSION_REVIEW_SCHEMA } },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: `Lifter data (JSON):\n${JSON.stringify(input)}\n\n${sessionReviewPrompt(language)}`,
          },
        ],
      })
      .finalMessage();

    const text = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    let review;
    try {
      review = normalizeSessionReview(JSON.parse(text));
    } catch {
      // Só metadados: o texto pode ter dados de saúde do usuário
      console.error("Avaliação fora do formato:", message.stop_reason, `${text.length} caracteres`);
      return json({ error: "ai_failed" }, 502);
    }
    if (message.stop_reason === "refusal" || !review.headline) {
      return json({ error: "ai_failed" }, 502);
    }

    const { error: saveError } = await db
      .from("session_reviews")
      .update({ review, model: message.model })
      .eq("session_id", sessionId);
    // Já foi paga: devolve mesmo se não salvou
    if (saveError) console.error("Erro ao salvar avaliação:", saveError);
    else saved = true;
    return json({ review });
  } finally {
    // Sem avaliação salva: libera o treino para tentar de novo
    if (!saved) {
      const { error } = await db
        .from("session_reviews")
        .delete()
        .eq("session_id", sessionId)
        .is("review", null);
      if (error) console.error("Erro ao liberar a avaliação:", error);
    }
  }
}

type LiveBody = {
  workoutName?: unknown;
  exercise?: { name?: unknown; targetSets?: unknown; targetReps?: unknown; targetKg?: unknown };
  today?: unknown;
  // Nota de hoje do exercício
  notes?: unknown;
  appSuggestion?: { kg?: unknown; reps?: unknown } | null;
  // Só no chat: conversa até aqui e a pergunta nova
  chat?: unknown;
  question?: unknown;
};

// Coach do exercício no treino: uma dica para a próxima série ("live") ou uma
// resposta no chat ("live_chat"). Não guarda nada: o app guarda no aparelho
async function liveCoach(
  db: SupabaseClient,
  apiKey: string,
  userId: string,
  body: LiveBody,
  language: string,
  isChat: boolean,
) {
  const exercise = body.exercise ?? {};
  const name = typeof exercise.name === "string" ? exercise.name.slice(0, 80) : "";
  const today =
    Array.isArray(body.today) ?
      body.today
        .filter((line): line is string => typeof line === "string" && line.length <= 60)
        .slice(0, LIVE_MAX_SETS)
    : [];
  const int = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? Math.round(value) : 0;
  const kg = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!name || (isChat && (!question || question.length > LIVE_QUESTION_CHARS))) {
    return json({ error: "bad_request" }, 400);
  }
  // Pares pergunta/resposta anteriores; a API exige começar pelo usuário
  const chat = (Array.isArray(body.chat) ? body.chat : [])
    .filter(
      (m): m is { role: "user" | "assistant"; content: string } =>
        (m?.role === "user" || m?.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.length > 0 &&
        m.content.length <= 2000,
    )
    .slice(-LIVE_CHAT_HISTORY);
  if (chat[0]?.role === "assistant") chat.shift();
  const slot = isChat ? "live_chat" : "live";

  const { data: claimed, error: claimError } = await db.rpc("claim_ai_chat_slot", {
    p_user_id: userId,
    p_model: slot,
    p_limit: isChat ? LIVE_CHAT_DAILY_LIMIT : LIVE_DAILY_LIMIT,
  });
  if (claimError) throw claimError;
  if (!claimed) return json({ error: "rate_limited" }, 429);

  let paid = false;
  try {
    const [history, profile] = await Promise.all([
      // Últimos treinos com o exercício (mesma consulta do histórico do app)
      db
        .from("workout_sessions")
        .select("started_at, session_exercises!inner(name, notes, session_sets(set_number, weight, reps, rpe, is_warmup, flag, flag_reps))")
        .eq("user_id", userId)
        .eq("session_exercises.name", name)
        .order("started_at", { ascending: false })
        .limit(LIVE_HISTORY),
      db
        .from("profiles")
        .select("sex, birth_year, height_cm, weight_kg, unit_system, training_goals, experience, equipment, injuries")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);
    if (history.error) throw history.error;
    if (profile.error) throw profile.error;

    const p = profile.data;
    const suggestion = body.appSuggestion;
    const input = {
      profile:
        p ?
          dropNulls({
            sex: p.sex,
            age: p.birth_year ? new Date().getUTCFullYear() - p.birth_year : null,
            heightCm: p.height_cm,
            weightKg: p.weight_kg,
            preferredUnits: p.unit_system,
            trainingGoals: p.training_goals,
            experience: p.experience,
            equipment: p.equipment,
            injuries: p.injuries?.trim() || null,
          })
        : {},
      workout: typeof body.workoutName === "string" ? body.workoutName.slice(0, 80) : null,
      exercise: dropNulls({
        name,
        target: `${int(exercise.targetSets)} x ${int(exercise.targetReps)}`,
        targetKg: kg(exercise.targetKg),
      }),
      appSuggestion:
        suggestion && kg(suggestion.kg) !== null ?
          `${kg(suggestion.kg)}kg x ${int(suggestion.reps)}`
        : null,
      today,
      notes: typeof body.notes === "string" && body.notes.trim() ? body.notes.trim().slice(0, 500) : null,
      history: (history.data ?? []).map(
        (row: { started_at: string; session_exercises: { notes: string | null; session_sets: SessionSetRow[] }[] }) =>
          dropNulls({
            date: row.started_at.slice(0, 10),
            notes: row.session_exercises.map((exercise) => exercise.notes?.trim().slice(0, 300)).filter(Boolean).join(" / ") || null,
            sets: row.session_exercises
              .flatMap((exercise) => exercise.session_sets)
              .sort((a, b) => Number(b.is_warmup) - Number(a.is_warmup) || a.set_number - b.set_number)
              .map(sessionSetLine),
          }),
      ),
    };

    const client = new Anthropic({ apiKey, maxRetries: 1 });

    if (isChat) {
      const message = await client.beta.messages.create({
        model: LIVE_CHAT_MODEL,
        max_tokens: LIVE_CHAT_MAX_TOKENS,
        thinking: { type: "adaptive" },
        output_config: { effort: "low" },
        system: `${liveChatPrompt(language)}\n\nLifter data (JSON):\n${JSON.stringify(input)}`,
        messages: [...chat, { role: "user" as const, content: question }],
      });
      paid = true;
      const answer = message.content
        .flatMap((block) => (block.type === "text" ? [block.text] : []))
        .join("")
        .trim();
      if (message.stop_reason === "refusal" || !answer) return json({ error: "ai_failed" }, 502);
      return json({ answer });
    }

    const message = await client.beta.messages.create({
      model: LIVE_MODEL,
      max_tokens: LIVE_MAX_TOKENS,
      output_config: { format: { type: "json_schema", schema: LIVE_TIP_SCHEMA } },
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Lifter data (JSON):\n${JSON.stringify(input)}\n\n${liveTipPrompt(language)}`,
        },
      ],
    });
    paid = true;

    const text = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    let tip;
    try {
      tip = normalizeLiveTip(JSON.parse(text));
    } catch {
      console.error("Dica fora do formato:", message.stop_reason, `${text.length} caracteres`);
      return json({ error: "ai_failed" }, 502);
    }
    if (!tip.line) return json({ error: "ai_failed" }, 502);
    return json({ tip });
  } catch (error) {
    // Falhou antes de receber a resposta (nada pago): devolve a vaga
    if (!paid) {
      const { error: releaseError } = await db.rpc("release_ai_chat_slot", {
        p_user_id: userId,
        p_model: slot,
      });
      if (releaseError) console.error("Erro ao liberar a dica:", releaseError);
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
    exerciseNames?: unknown;
    sessionId?: unknown;
  } & LiveBody = {};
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
  // Nomes de exercício do app para o plano (catálogo + criados pelo usuário). App antigo não manda
  const exerciseNames =
    Array.isArray(body.exerciseNames) ?
      body.exerciseNames
        .filter((name): name is string => typeof name === "string" && name.length > 0 && name.length <= 80)
        .slice(0, MAX_EXERCISE_NAMES)
    : [];
  // Fusos reais vão de -14 h a +12 h; fora disso (ou app antigo) fica UTC
  const tzOffset =
    typeof body.tzOffset === "number" && Math.abs(body.tzOffset) <= 840 ? body.tzOffset : 0;

  // O app pergunta antes de mostrar a análise no app; sem permissão, mostra só o PDF
  // sessionCoach: esta versão entende action "session" (app novo não chama a função antiga)
  if (body.action === "status") {
    return json({ enabled: aiEnabledFor(user.id), sessionCoach: true, liveChat: true });
  }
  if (!aiEnabledFor(user.id)) return json({ error: "ai_not_enabled" }, 403);

  if (body.action === "live" || body.action === "live_chat") {
    try {
      return await liveCoach(db, apiKey, user.id, body, language, body.action === "live_chat");
    } catch (error) {
      return errorResponse(error);
    }
  }

  if (body.action === "session") {
    try {
      return await sessionReview(db, apiKey, user.id, body.sessionId, language, tzOffset);
    } catch (error) {
      return errorResponse(error);
    }
  }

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

    const [photos, previousReview] = await Promise.all([
      includePhotos ? loadPhotos(db, user.id, photoIds) : Promise.resolve([]),
      lastReview(db, user.id),
    ]);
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
        // Resposta em JSON no formato de REVIEW_SCHEMA (cartões e plano no app)
        output_config: { effort: EFFORT, format: { type: "json_schema", schema: REVIEW_SCHEMA } },
        system: SYSTEM_PROMPT,
        messages: [
          {
            role: "user",
            content: [
              ...photos,
              {
                type: "text",
                text: `Today is ${day(new Date().toISOString(), tzOffset)}. Lifter data (JSON):\n${JSON.stringify(previousReview ? { ...input, previousReview } : input)}\n\n${reviewTaskPrompt(language, withPhotos, !!previousReview, exerciseNames)}`,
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
    const text = message.content
      .flatMap((block) => (block.type === "text" ? [block.text] : []))
      .join("")
      .trim();
    let structured;
    try {
      structured = normalizeReview(JSON.parse(text));
    } catch {
      // JSON cortado (max_tokens) ou inválido
      // Só metadados: o texto pode ter dados de saúde do usuário
      console.error("Resposta fora do formato:", message.stop_reason, `${text.length} caracteres`);
      return json({ error: "ai_failed" }, 502);
    }
    if (!structured.summary) return json({ error: "ai_failed" }, 502);
    const content = reviewMarkdown(structured, language, input.profile.preferredUnits === "imperial");

    const review = {
      id: crypto.randomUUID(),
      user_id: user.id,
      created_at: new Date().toISOString(),
      language,
      included_photos: withPhotos,
      period_days: days,
      content,
      structured,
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
