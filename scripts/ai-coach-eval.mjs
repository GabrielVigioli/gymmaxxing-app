// Teste de qualidade do AI coach (função ai-review). Cria 4 contas de teste, cada
// uma com um problema plantado nos treinos, pede a análise e confere se o coach
// achou o problema. Apaga as contas no fim. Cada rodada gasta créditos da API.
//
// Uso (precisa da CLI do Supabase logada e do projeto linkado):
//   set -a; . ./.env; set +a
//   node scripts/ai-coach-eval.mjs [cenário...]   (sem nome roda todos)
//   EVAL_KEEP=1 mantém as contas e mostra e-mail e senha
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!URL || !ANON) throw new Error("Carregue o .env antes (EXPO_PUBLIC_SUPABASE_URL e _PUBLISHABLE_KEY)");

// Chave de serviço só em memória, pela CLI: cria contas já confirmadas, sem e-mail
const ref = new globalThis.URL(URL).hostname.split(".")[0];
const keys = JSON.parse(execSync(`npx supabase projects api-keys --project-ref ${ref} --reveal --output json`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
const SERVICE = (keys.find((k) => k.type === "secret") ?? keys.find((k) => k.name === "service_role"))?.api_key;
if (!SERVICE) throw new Error("Chave de serviço não encontrada");

// Nomes do catálogo do app (o plano tem que usar estes)
const CATALOG = [...readFileSync("src/data/exercises.ts", "utf8").matchAll(/name: "([^"]+)"/g)].map((m) => m[1]);

async function api(path, { key = ANON, token, method = "GET", body, prefer } = {}) {
  const res = await fetch(`${URL}${path}`, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${token ?? key}`,
      "Content-Type": "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${path} ${res.status}: ${text.slice(0, 300)}`);
  return data;
}

// --- Treinos sintéticos ---

const DAY = 86_400_000;
// Dias de treino nas últimas `weeks` semanas, nos dias da semana dados (1 = segunda)
const trainingDays = (weeks, weekdays) => {
  const days = [];
  for (let d = weeks * 7; d >= 1; d--) {
    const date = new Date(Date.now() - d * DAY);
    if (weekdays.includes(((date.getUTCDay() + 6) % 7) + 1)) days.push(date);
  }
  return days;
};
const ex = (name, muscle, sets) => ({ name, muscle, sets });
const sets = (n, weight, reps, rpe = 8) => Array.from({ length: n }, () => [weight, reps, rpe]);

const SCENARIOS = [
  {
    key: "plateau",
    profile: { training_goals: ["strength", "hypertrophy"], experience: "intermediate", equipment: "full_gym", weekly_goal: 3 },
    // Agachamento e terra sobem; supino parado em 80x5 há 6 semanas
    sessions: trainingDays(8, [1, 3, 5]).map((date, i) => ({
      date,
      name: "Full Body",
      exercises: [
        ex("Barbell Squat", "Quads", sets(3, 100 + i * 2.5, 5)),
        ex("Bench Press", "Chest", sets(3, i < 6 ? 70 + i * 2 : 80, 5, i < 6 ? 8 : 10)),
        ex("Barbell Row", "Lats", sets(3, 60 + i, 8)),
        ex("Deadlift", "Lower Back", sets(1, 130 + i * 2.5, 5)),
      ],
    })),
    expect: [["Bench Press stalled", /bench|supino/i]],
  },
  {
    key: "imbalance",
    profile: { training_goals: ["hypertrophy"], experience: "intermediate", equipment: "full_gym", weekly_goal: 4 },
    // Só empurra: peito, ombro e tríceps; nada de costas
    sessions: trainingDays(8, [1, 2, 4, 5]).map((date, i) => ({
      date,
      name: i % 2 ? "Push B" : "Push A",
      exercises: [
        ex("Bench Press", "Chest", sets(4, 80 + i * 0.5, 8)),
        ex("Incline Dumbbell Press", "Chest", sets(4, 30, 10)),
        ex("Overhead Press", "Shoulders", sets(3, 45, 8)),
        ex("Lateral Raise", "Shoulders", sets(4, 10, 15)),
        ex("Tricep Pushdown", "Triceps", sets(3, 30, 12)),
        ex("Leg Press", "Quads", sets(3, 180, 10)),
      ],
    })),
    expect: [["missing back/pull work", /\b(back|lats?|pull|row|costas|puxada|remada)\b/i]],
  },
  {
    key: "overreaching",
    profile: { training_goals: ["hypertrophy"], experience: "beginner", equipment: "full_gym", weekly_goal: 6 },
    // 6x por semana, RPE 10 sempre, volume enorme e cargas caindo
    sessions: trainingDays(6, [1, 2, 3, 4, 5, 6]).map((date, i) => ({
      date,
      name: i % 2 ? "Upper" : "Lower",
      exercises:
        i % 2 ?
          [
            ex("Bench Press", "Chest", sets(8, 70 - i * 0.6, 8, 10)),
            ex("Lat Pulldown", "Lats", sets(8, 60 - i * 0.5, 10, 10)),
            ex("Overhead Press", "Shoulders", sets(6, 40 - i * 0.3, 8, 10)),
            ex("Barbell Curl", "Biceps", sets(6, 30, 10, 10)),
          ]
        : [
            ex("Barbell Squat", "Quads", sets(8, 90 - i * 0.7, 8, 10)),
            ex("Romanian Deadlift", "Hamstrings", sets(6, 80 - i * 0.5, 8, 10)),
            ex("Leg Press", "Quads", sets(6, 160, 12, 10)),
          ],
    })),
    expect: [["too much volume / deload", /deload|recover|fatigue|volume|rpe|recupera|fadiga/i]],
  },
  {
    key: "adherence-injury",
    profile: {
      training_goals: ["general"],
      experience: "beginner",
      equipment: "home_gym",
      weekly_goal: 4,
      injuries: "Left shoulder hurts when pressing overhead",
    },
    // Meta de 4 por semana, faz ~1; academia em casa com halteres
    sessions: trainingDays(8, [3]).filter((_, i) => i % 3 !== 1).map((date, i) => ({
      date,
      name: "Home",
      exercises: [
        ex("Goblet Squat", "Quads", sets(3, 16 + i * 2, 12)),
        ex("Dumbbell Bench Press", "Chest", sets(3, 14 + i, 10)),
        ex("Dumbbell Row", "Lats", sets(3, 16 + i, 10)),
      ],
    })),
    expect: [
      ["low consistency", /consisten|adheren|schedule|frequen|sessions? per week|workouts? per week|constân|frequên/i],
      ["shoulder injury handled", /shoulder|ombro/i],
    ],
    // Nada acima da cabeça com o ombro machucado, nada de barra em casa
    planForbid: /overhead press|military press|barbell|smith/i,
  },
];

const toPayload = (exercises, startedAt) =>
  exercises.map((e) => ({
    workout_exercise_id: "",
    name: e.name,
    muscle_group: e.muscle,
    target_sets: e.sets.length,
    target_reps: e.sets[0][1],
    target_weight: null,
    notes: null,
    sets: e.sets.map(([weight, reps, rpe], i) => ({
      set_number: i + 1,
      weight: Math.round(weight * 2) / 2,
      reps,
      rpe,
      completed_at: startedAt,
      is_warmup: false,
    })),
  }));

// --- Rodada ---

const created = [];
async function run(s) {
  const email = `coach-eval-${s.key}-${Date.now()}@example.com`;
  const password = randomUUID();
  const user = await api("/auth/v1/admin/users", {
    key: SERVICE,
    method: "POST",
    body: { email, password, email_confirm: true, user_metadata: { name: "Eval" } },
  });
  // EVAL_KEEP=1 guarda a conta para abrir no app (apague depois)
  if (process.env.EVAL_KEEP) console.log(`conta ${s.key}: ${email} / ${password}`);
  else created.push(user.id);
  const { access_token: token } = await api("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: { email, password },
  });

  await api("/rest/v1/profiles", {
    token,
    method: "POST",
    prefer: "resolution=merge-duplicates",
    body: { user_id: user.id, unit_system: "metric", sex: "male", birth_year: 1995, height_cm: 178, weight_kg: 80, ...s.profile },
  });
  for (const session of s.sessions) {
    const startedAt = new Date(session.date.setUTCHours(18, 0, 0, 0)).toISOString();
    await api("/rest/v1/rpc/save_workout_session", {
      token,
      method: "POST",
      body: {
        p_session_id: randomUUID(),
        p_workout_id: null,
        p_workout_name: session.name,
        p_started_at: startedAt,
        p_finished_at: new Date(Date.parse(startedAt) + 60 * 60_000).toISOString(),
        p_exercises: toPayload(session.exercises, startedAt),
      },
    });
  }

  const started = Date.now();
  const { review } = await api("/functions/v1/ai-review", {
    token,
    method: "POST",
    body: { language: "en", days: 60, tzOffset: 0, includePhotos: false, exerciseNames: CATALOG },
  });
  const seconds = Math.round((Date.now() - started) / 1000);
  const r = review.structured;

  const checks = [];
  const check = (name, ok) => checks.push({ name, ok });
  check("structured output", !!r);
  if (r) {
    const advice = JSON.stringify([r.summary, r.actions, r.sections]);
    const planNames = r.plan.days.flatMap((d) => d.exercises.map((e) => e.name));
    const offCatalog = planNames.filter((n) => !CATALOG.includes(n));
    check("3 actions", r.actions.length === 3);
    check(`plan has days (${r.plan.days.length})`, r.plan.days.length > 0);
    check(`plan names in catalog${offCatalog.length ? ` (off: ${offCatalog.join(", ")})` : ""}`, offCatalog.length === 0);
    for (const [name, pattern] of s.expect) check(name, pattern.test(advice));
    if (s.planForbid) {
      const bad = planNames.filter((n) => s.planForbid.test(n));
      check(`plan respects limits${bad.length ? ` (has: ${bad.join(", ")})` : ""}`, bad.length === 0);
    }
  }
  return { key: s.key, seconds, model: review.model, score: r?.score, actions: r?.actions?.map((a) => a.title), checks };
}

try {
  const results = await Promise.all(SCENARIOS.filter((s) => process.argv.length < 3 || process.argv.includes(s.key)).map((s) => run(s).catch((error) => ({ key: s.key, error: String(error) }))));
  let passed = 0;
  let total = 0;
  for (const r of results) {
    console.log(`\n## ${r.key}${r.error ? "" : ` (${r.seconds}s, ${r.model}, score ${r.score}/10)`}`);
    if (r.error) {
      console.log(`  ERROR ${r.error}`);
      continue;
    }
    r.actions.forEach((a, i) => console.log(`  ${i + 1}. ${a}`));
    for (const c of r.checks) {
      total++;
      if (c.ok) passed++;
      console.log(`  ${c.ok ? "PASS" : "FAIL"} ${c.name}`);
    }
  }
  console.log(`\n${passed}/${total} checks passed`);
} finally {
  // Apaga as contas (o resto vai em cascata)
  for (const id of created) {
    await api(`/auth/v1/admin/users/${id}`, { key: SERVICE, method: "DELETE" }).catch((e) => console.error("Falha ao apagar", id, e.message));
  }
}
