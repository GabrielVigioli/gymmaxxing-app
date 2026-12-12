// AI coach: prompts, schema da resposta, contas prontas e markdown da análise.
// Sem imports: roda na Edge Function (Deno) e no app (relatório em PDF, testes),
// então os dois lados usam as mesmas instruções e os mesmos números.

export const MUSCLES = [
  "Chest", "Lats", "Traps", "Lower Back", "Shoulders", "Biceps", "Triceps",
  "Forearms", "Quads", "Hamstrings", "Glutes", "Adductors", "Calves", "Abs",
] as const;

export const SYSTEM_PROMPT = `You are an experienced strength coach and exercise scientist reviewing one lifter's data from a workout-tracking app.

Be complete, honest and specific. Point to real exercises, numbers and dates from the data, say plainly what is going well and what is not, and skip generic filler. If data is thin or missing for a section, say so in one line and keep conclusions proportional to the evidence.

How to read the data:
- All loads are in kg. A set is written "80kg x 8 @9": weight x reps, then RPE when logged. "W" marks a warm-up set; warm-ups are excluded from records, stats and weekly set counts.
- For bodyweight exercises the weight is only the added load (0kg = body weight alone).
- profile: trainingGoals (one or more of strength, hypertrophy, fat_loss, general; when there are several, balance the plan between them), experience (beginner, intermediate or advanced), equipment (full_gym, home_gym or bodyweight), injuries (the lifter's own words) and weeklyWorkoutGoal (training days per week they aim for). When a field is missing, assume general goal and full gym, and say what you assumed. profile may also have sex, age, heightCm and weightKg (current body weight): use them to judge loads against body weight, sex and age, and remember that on bodyweight exercises the real load is weightKg plus the added kg.
- trainingStats is computed by the app; trust these numbers instead of recounting the raw sets. exerciseTrends compares, for each exercise done at least twice in the period, the first, last and best session by estimated 1RM (Epley, up to 12 reps; metric "reps" means bodyweight-only sets, compared by best reps). changePct is last vs first. stalled means no new best for 21 days or more across at least 2 later sessions. adherence counts workouts per week (Monday start) against weeklyWorkoutGoal; the current week is excluded because it is not over.
- workingSetsPerMuscleByWeek counts working sets by each exercise's primary muscle only, per week starting on Monday (lifter's local time). The current week may be incomplete.
- personalRecords holds the all-time best set per exercise by estimated 1RM and the most reps in a set.
- cardioInPeriod lists runs, walks and rides. Exercise notes are the lifter's own words.
- previousReview, when present, is your last review for this lifter. Check what they did with it.
- Write loads in the lifter's preferred units (preferredUnits: "imperial" means lb, 1 kg = 2.2046 lb; otherwise kg).

You are not a doctor. Make no diagnoses or medical claims. Program around reported injuries (avoid loading the area, offer swaps) and recommend a qualified professional for pain or health concerns.`;

export const languageName = (language: string) =>
  language === "pt-BR" ? "Brazilian Portuguese (pt-BR), with exercise names in Portuguese" : "English";

const PERIOD = `the training in sessionsInPeriod: the last periodDays days, or the whole logged history when periodDays is "all" (at most the 200 most recent workouts)`;

const PHOTOS_RULE = "compare the photos cautiously (visible changes in muscle size, definition, posture). Compare photos of the same pose; when a photo has no pose label, identify the pose (front, side, back) from the image. Mention limits such as lighting, pose and angle. No body-fat percentages, no medical claims, no comments on attractiveness.";

const PLAN_RULE = "a concrete plan that fits their goal, experience, equipment, injuries and weeklyWorkoutGoal days: the weekly split, exercises, sets x reps, load or RPE targets, a progression rule, and what changes compared with what they do now. Start from the loads in their data.";

// Relatório em PDF (o usuário manda ao Claude pelo próprio plano): resposta em markdown
export const reportTaskPrompt = (language: string, withPhotos: boolean) => `Write a training review for this lifter covering ${PERIOD}.

Format: Markdown using only "##" headings, "-" bullets, "1." numbered lists and **bold**. No tables, links, images, code or horizontal rules. Aim for roughly 700 to 1200 words.

Sections, in this order: Summary, Top 3 actions, Strengths, Weak points, Muscle balance, Volume & recovery, Progression, ${withPhotos ? "Body composition, " : ""}Next 4 weeks.
- Top 3 actions: the three changes that would help most, most important first.
- Next 4 weeks: ${PLAN_RULE}
${withPhotos ? `- Body composition: ${PHOTOS_RULE}` : "- No photos were provided: do not include a body composition section."}

Write everything, headings included, in ${languageName(language)}.`;

// Análise no app: resposta em JSON (REVIEW_SCHEMA)
export const reviewTaskPrompt = (
  language: string,
  withPhotos: boolean,
  hasPrevious: boolean,
  exerciseNames: string[],
) => `Write a training review for this lifter covering ${PERIOD}. Answer with JSON that matches the schema.

The lifter reads this on a phone in under a minute: the score, summary and action titles must stand alone.
- summary: one sentence, at most 140 characters, on where they stand.
- sessionCoachVerdicts are the short verdicts the in-app coach gave after each workout. Stay consistent with them, or say why not.
- score: 1 to 10 for how well their training serves their goal in this period (consistency, progression, balance, recovery). Be honest: 5 is average.
- actions: exactly 3, the changes that would help most, most important first. title is a short imperative line of at most 60 characters with a number when possible; detail says why, with numbers from the data, and how.
- sections, in this order, each with a title and a body: ${hasPrevious ? "Since last review, " : ""}Strengths, Weak points, Muscle balance, Volume & recovery, Progression${withPhotos ? ", Body composition" : ""}.${hasPrevious ? "\n  Since last review: did they follow previousReview's actions, and what changed." : ""}${withPhotos ? `\n  Body composition: ${PHOTOS_RULE}` : ""}
  Each body is Markdown using only "-" bullets, "1." numbered lists and **bold**, no headings. Roughly 60 to 180 words each.
- tweaks: 0 to 5 small edits to the routines they already have (currentRoutines), the quickest wins, most important first. Not a new plan.
  workout and exercise are copied exactly from currentRoutines. change is sets, reps, load or swap; fill only its field (sets, reps, loadKg, or newExercise from the app's exercise names) and leave the others 0 or "". newExerciseLabel is newExercise in their language. why: at most 70 characters, with a number when possible.
- plan: the next 4 weeks, ${PLAN_RULE}
  overview: the split and what changes, in 2 to 4 sentences. progressionRule: one or two sentences.
  days: one entry per training day of the week (weeklyWorkoutGoal days, 1 to 7). Each exercise: name, label, muscleGroup (its primary muscle), sets, reps (one target number), loadKg (starting load in kg; 0 when it is set by RPE or is body weight alone), rpe (target RPE 5 to 10, or 0 for none) and note (short cue or empty).
  name is in English${exerciseNames.length ? " and must be one of the app's exercise names below, exactly as written" : ""}. label is the name shown to the lifter, in their language.

Write every text field in ${languageName(language)}.${exerciseNames.length ? `\n\nApp exercise names: ${exerciseNames.join("; ")}` : ""}`;

const text = { type: "string" } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

export const REVIEW_SCHEMA = obj({
  summary: text,
  score: { type: "integer" },
  actions: { type: "array", items: obj({ title: text, detail: text }) },
  sections: { type: "array", items: obj({ title: text, body: text }) },
  tweaks: {
    type: "array",
    items: obj({
      workout: text,
      exercise: text,
      change: { type: "string", enum: ["sets", "reps", "load", "swap"] },
      sets: { type: "integer" },
      reps: { type: "integer" },
      loadKg: { type: "number" },
      newExercise: text,
      newExerciseLabel: text,
      why: text,
    }),
  },
  plan: obj({
    overview: text,
    progressionRule: text,
    days: {
      type: "array",
      items: obj({
        name: text,
        exercises: {
          type: "array",
          items: obj({
            name: text,
            label: text,
            muscleGroup: { type: "string", enum: [...MUSCLES] },
            sets: { type: "integer" },
            reps: { type: "integer" },
            loadKg: { type: "number" },
            rpe: { type: "number" },
            note: text,
          }),
        },
      }),
    },
  }),
});

export type PlanExercise = {
  name: string;
  label: string;
  muscleGroup: string;
  sets: number;
  reps: number;
  loadKg: number;
  rpe: number;
  note: string;
};
export type PlanDay = { name: string; exercises: PlanExercise[] };
// Ajuste pequeno numa rotina que já existe (aplicado com um toque no app)
export type RoutineTweak = {
  workout: string;
  exercise: string;
  change: "sets" | "reps" | "load" | "swap";
  sets: number;
  reps: number;
  loadKg: number;
  newExercise: string;
  newExerciseLabel: string;
  why: string;
};
export type CoachReview = {
  summary: string;
  score: number;
  actions: { title: string; detail: string }[];
  sections: { title: string; body: string }[];
  // Análises antigas não têm
  tweaks: RoutineTweak[];
  plan: { overview: string; progressionRule: string; days: PlanDay[] };
};

const TWEAK_CHANGES = ["sets", "reps", "load", "swap"] as const;

const clamp = (value: unknown, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(Number(value)) ? Number(value) : min));
const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const arr = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value : []);

// O schema garante o formato, não os limites: corta e prende os números aqui
export const normalizeReview = (raw: unknown): CoachReview => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const plan = (r.plan ?? {}) as Record<string, unknown>;
  return {
    summary: str(r.summary),
    score: Math.round(clamp(r.score, 1, 10)),
    actions: arr(r.actions).slice(0, 3).map((a) => ({ title: str(a.title), detail: str(a.detail) })),
    sections: arr(r.sections)
      .slice(0, 8)
      .map((s) => ({ title: str(s.title), body: str(s.body) }))
      .filter((s) => s.title && s.body),
    tweaks: arr(r.tweaks)
      .slice(0, 5)
      .map((t) => ({
        workout: str(t.workout),
        exercise: str(t.exercise),
        change: TWEAK_CHANGES.find((c) => c === t.change) ?? "sets",
        sets: Math.round(clamp(t.sets, 0, 10)),
        reps: Math.round(clamp(t.reps, 0, 50)),
        loadKg: Math.round(clamp(t.loadKg, 0, 1000) * 10) / 10,
        newExercise: str(t.newExercise),
        newExerciseLabel: str(t.newExerciseLabel) || str(t.newExercise),
        why: str(t.why),
      }))
      // Só ajuste completo: o campo da mudança precisa estar preenchido
      .filter(
        (t) =>
          t.workout &&
          t.exercise &&
          ((t.change === "sets" && t.sets > 0) ||
            (t.change === "reps" && t.reps > 0) ||
            (t.change === "load" && t.loadKg > 0) ||
            (t.change === "swap" && t.newExercise)),
      ),
    plan: {
      overview: str(plan.overview),
      progressionRule: str(plan.progressionRule),
      days: arr(plan.days)
        .slice(0, 7)
        .map((d) => ({
          name: str(d.name),
          exercises: arr(d.exercises)
            .slice(0, 12)
            .map((e) => ({
              name: str(e.name),
              label: str(e.label) || str(e.name),
              muscleGroup: (MUSCLES as readonly string[]).includes(str(e.muscleGroup)) ? str(e.muscleGroup) : "Chest",
              sets: Math.round(clamp(e.sets, 1, 10)),
              reps: Math.round(clamp(e.reps, 1, 50)),
              loadKg: Math.round(clamp(e.loadKg, 0, 1000) * 10) / 10,
              rpe: clamp(e.rpe, 0, 10) >= 5 ? Math.round(clamp(e.rpe, 0, 10) * 2) / 2 : 0,
              note: str(e.note),
            }))
            .filter((e) => e.name),
        }))
        .filter((d) => d.name && d.exercises.length),
    },
  };
};

const LABELS = {
  en: { summary: "Summary", score: "Score", actions: "Top 3 actions", plan: "Next 4 weeks", progression: "Progression rule", bw: "BW" },
  "pt-BR": { summary: "Resumo", score: "Nota", actions: "3 prioridades", plan: "Próximas 4 semanas", progression: "Regra de progressão", bw: "PC" },
};

// Uma linha do plano: "Supino: 3 x 8, 60 kg, RPE 8 (nota)"
export const planLine = (e: PlanExercise, language: string, imperial: boolean) => {
  const l = LABELS[language === "pt-BR" ? "pt-BR" : "en"];
  const load =
    e.loadKg > 0 ?
      imperial ? `${Math.round(e.loadKg * 2.2046)} lb` : `${e.loadKg} kg`
    : null;
  return [`${e.label}: ${e.sets} x ${e.reps}`, load, e.rpe ? `RPE ${e.rpe}` : null]
    .filter(Boolean)
    .join(", ") + (e.note ? ` (${e.note})` : "");
};

// A análise em markdown: histórico, chat e app antigo leem content
export const reviewMarkdown = (review: CoachReview, language: string, imperial: boolean) => {
  const l = LABELS[language === "pt-BR" ? "pt-BR" : "en"];
  return [
    `## ${l.summary}`,
    `**${l.score}: ${review.score}/10**`,
    review.summary,
    `## ${l.actions}`,
    review.actions.map((a, i) => `${i + 1}. **${a.title}** ${a.detail}`).join("\n"),
    ...review.sections.flatMap((s) => [`## ${s.title}`, s.body]),
    `## ${l.plan}`,
    review.plan.overview,
    ...review.plan.days.map(
      (d) => `**${d.name}**\n${d.exercises.map((e) => `- ${planLine(e, language, imperial)}`).join("\n")}`,
    ),
    `**${l.progression}:** ${review.plan.progressionRule}`,
  ]
    .filter(Boolean)
    .join("\n\n");
};

// --- Contas prontas (o modelo erra soma em centenas de séries) ---

export type StatSession = {
  date: string; // YYYY-MM-DD no fuso do celular
  exercises: { name: string; sets: { weight: number; reps: number; warmup: boolean }[] }[];
};

const DAY_MS = 24 * 60 * 60 * 1000;
const dayNumber = (date: string) => Math.floor(Date.parse(`${date}T00:00:00Z`) / DAY_MS);
// Segunda-feira da semana
const mondayOf = (date: string) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};
const round1 = (value: number) => Math.round(value * 10) / 10;
// Epley até 12 reps, igual ao app
const e1rm = (weight: number, reps: number) =>
  reps <= 0 || reps > 12 ? 0 : reps === 1 ? weight : weight * (1 + reps / 30);

type Point = { date: string; value: number; set: string; topReps: number };

// sessions do mais antigo ao mais novo; today = hoje no fuso do celular
export const trainingStats = (sessions: StatSession[], weeklyGoal: number | null, today: string) => {
  const byExercise: Record<string, { reps: boolean; points: Point[] }> = {};
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      const sets = exercise.sets.filter((set) => !set.warmup && set.reps > 0);
      if (!sets.length) continue;
      const entry = (byExercise[exercise.name] ??= { reps: true, points: [] });
      if (sets.some((set) => set.weight > 0)) entry.reps = false;
      // Melhor série do treino: por 1RM estimado, ou carga se tudo passou de 12 reps
      const best = sets.reduce((a, b) =>
        (e1rm(b.weight, b.reps) || b.weight) > (e1rm(a.weight, a.reps) || a.weight) ? b : a,
      );
      entry.points.push({
        date: session.date,
        value: e1rm(best.weight, best.reps) || best.weight,
        set: `${best.weight}kg x ${best.reps}`,
        topReps: Math.max(...sets.map((set) => set.reps)),
      });
    }
  }

  const exerciseTrends = Object.entries(byExercise)
    .filter(([, entry]) => entry.points.length >= 2)
    .map(([exercise, entry]) => {
      // Só com peso do corpo: compara reps
      const points = entry.reps ?
        entry.points.map((p) => ({ ...p, value: p.topReps, set: `${p.topReps} reps` }))
      : entry.points;
      const first = points[0];
      const last = points[points.length - 1];
      let best = first;
      let laterSessions = 0;
      for (const point of points.slice(1)) {
        if (point.value > best.value) {
          best = point;
          laterSessions = 0;
        } else laterSessions += 1;
      }
      const daysSinceBest = dayNumber(last.date) - dayNumber(best.date);
      const view = (p: Point) => ({ date: p.date, value: round1(p.value), set: p.set });
      return {
        exercise,
        metric: entry.reps ? "reps" : "e1rmKg",
        sessions: points.length,
        first: view(first),
        last: view(last),
        best: view(best),
        changePct: first.value ? round1(((last.value - first.value) / first.value) * 100) : 0,
        daysSinceBest,
        stalled: daysSinceBest >= 21 && laterSessions >= 2,
      };
    })
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 30);

  // Treinos por semana, da primeira semana com treino até a passada
  const thisWeek = mondayOf(today);
  const counts: Record<string, number> = {};
  for (const session of sessions) counts[mondayOf(session.date)] = (counts[mondayOf(session.date)] ?? 0) + 1;
  const weeks: { week: string; workouts: number }[] = [];
  if (sessions.length) {
    for (let w = mondayOf(sessions[0].date); w < thisWeek; ) {
      weeks.push({ week: w, workouts: counts[w] ?? 0 });
      const next = new Date(`${w}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 7);
      w = next.toISOString().slice(0, 10);
    }
  }
  const total = weeks.reduce((sum, w) => sum + w.workouts, 0);

  return {
    exerciseTrends,
    stalledExercises: exerciseTrends.filter((t) => t.stalled).map((t) => t.exercise),
    adherence: {
      weeklyWorkoutGoal: weeklyGoal || null,
      completeWeeks: weeks.length,
      averagePerWeek: weeks.length ? round1(total / weeks.length) : null,
      weeksAtGoal: weeklyGoal ? weeks.filter((w) => w.workouts >= weeklyGoal).length : null,
      currentWeekSoFar: counts[thisWeek] ?? 0,
      byWeek: weeks,
    },
  };
};

// Avaliação de um treino só (coach pós-treino): nota e cartões curtos, mais um
// relatório no fim que conversa com as notas e o sentimento do dia
export const SESSION_VERDICTS = ["great", "good", "ok", "off"] as const;
export const SESSION_CALLS = ["up", "hold", "down", "fix"] as const;

export const SESSION_REVIEW_SCHEMA = obj({
  verdict: { type: "string", enum: [...SESSION_VERDICTS] },
  score: { type: "integer" },
  headline: text,
  exercises: {
    type: "array",
    items: obj({
      name: text,
      call: { type: "string", enum: [...SESSION_CALLS] },
      nextKg: { type: "number" },
      nextReps: { type: "integer" },
      tip: text,
    }),
  },
  focus: text,
  report: text,
});

export type SessionReview = {
  verdict: (typeof SESSION_VERDICTS)[number];
  // Nota de 0 a 10 contra os treinos anteriores; avaliações antigas não têm
  score: number | null;
  headline: string;
  exercises: {
    name: string;
    call: (typeof SESSION_CALLS)[number];
    nextKg: number;
    nextReps: number;
    tip: string;
  }[];
  focus: string;
  // Relatório em texto corrido; avaliações antigas não têm (string vazia)
  report: string;
};

export const sessionReviewPrompt = (language: string) => `Review the workout in "today" for this lifter, against their goals and the recent sessions of the same workout in "before". Answer with JSON that matches the schema.

The lifter reads this right after training. The score, headline, exercise cards and focus are short and concrete. The report at the end is where you talk to them like a coach who watched the session: warm, direct and specific, never generic praise or a list of numbers.
Judge the session as a coach who was there, not as a calculator. The numbers say what happened; feeling, dayNotes and the exercise notes say what the day allowed. A lifter who slept 4 hours, is sick, stressed, sore or hurt and still pushed hard (high RPE, sets completed) had a strong session even if the numbers are below "before". Holding the line on a bad day is a win; do not punish lower numbers that the day explains. The other way round, a great feeling with easy sets (low RPE) and no progress is not a great session.

- verdict: how well the lifter used what the day allowed, toward their goals: great, good, ok or off.
- score: 0 to 10 for the effort and quality given today's conditions. Weigh load and reps against "before", target sets and reps completed, rep quality (assisted, cheat and partial reps are worth less than clean reps) and RPE, then adjust for feeling, dayNotes and exercise notes (sleep, energy, pain, stress, illness, time). 5 = about what was expected for the day; 8+ = clear progress, or a hard, clean session on a rough day; 3 or less = gave up early or skipped most of the workout without a reason. With no "before", judge against the targets. With no feeling or notes, judge by the numbers and RPE. Be honest, and keep it consistent with verdict.
- headline: one sentence, at most 70 characters, the main takeaway with a number when possible. When the day's conditions changed the score, say so (for example: strong effort on little sleep).
- exercises: one entry per exercise in "today", same order, name exactly as written in the data.
  call: up = add load next time, hold = keep the load, down = reduce it, fix = clean up help, cheating, partials or form before adding load.
  nextKg and nextReps: the target for every working set next time, in kg (0 = body weight alone). Use the app's double progression: add load only when every working set reached the target reps cleanly at RPE 8 or less. Load steps: 2.5 kg (1 kg under 20 kg); when preferredUnits is "imperial", steps of 5 lb converted to kg.
  tip: at most 60 characters, or empty when there is nothing useful to add. When the exercise has notes, answer them (for example, pain, a machine setting, grip).
- focus: the single most useful action for the next session, at most 90 characters.
- report: 3 to 5 sentences, at most 600 characters, plain text with no lists or markdown. Say how the session went and why it got this score. Bring in what the lifter told you: feeling, dayNotes and the exercise notes, quoting or naming them (for example "you said you slept badly" or "the shoulder you mentioned on the bench"). Point out the best moment of the session and the one thing that held it back. When there are no notes and no feeling, base it on the sets and RPE and say nothing about missing notes. Do not repeat the headline or the focus word for word.

Set notation: "80kg x 8 @9" is weight x reps at RPE 9. "80kg x 8+2 assisted" means 8 clean reps, then 2 more with help (assisted), cheating (cheat) or partial range (partial); "x 10 assisted" without "+" means the whole set. "W" marks a warm-up set. target is the planned sets x reps (and load) for the exercise. notes are the lifter's own words about the exercise that day. feeling is how the lifter said they felt that day (awful, tired, normal, good or great) and dayNotes are their own words about the whole session; both are missing when they left them blank.

Write every text field in ${languageName(language)}. Exercise names stay in English, as written in the data.`;

// Normaliza a resposta: campos ausentes ou fora do formato viram valores seguros
export const normalizeSessionReview = (raw: unknown): SessionReview => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
  const num = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
  return {
    verdict:
      SESSION_VERDICTS.includes(r.verdict as SessionReview["verdict"]) ?
        (r.verdict as SessionReview["verdict"])
      : "ok",
    score:
      typeof r.score === "number" && Number.isFinite(r.score) ?
        Math.round(Math.min(10, Math.max(0, r.score)))
      : null,
    headline: str(r.headline),
    exercises: (Array.isArray(r.exercises) ? r.exercises : []).flatMap((item) => {
      const e = (item ?? {}) as Record<string, unknown>;
      const name = str(e.name);
      if (!name) return [];
      return [
        {
          name,
          call:
            SESSION_CALLS.includes(e.call as SessionReview["exercises"][number]["call"]) ?
              (e.call as SessionReview["exercises"][number]["call"])
            : "hold",
          nextKg: num(e.nextKg),
          nextReps: Math.round(num(e.nextReps)),
          tip: str(e.tip),
        },
      ];
    }),
    focus: str(r.focus),
    report: str(r.report),
  };
};

// Coach durante o treino: uma linha para a próxima série
export const LIVE_TIP_SCHEMA = obj({
  call: { type: "string", enum: [...SESSION_CALLS] },
  line: text,
  nextKg: { type: "number" },
  nextReps: { type: "integer" },
});

export type LiveTip = {
  call: (typeof SESSION_CALLS)[number];
  line: string;
  nextKg: number;
  nextReps: number;
};

export const liveTipPrompt = (language: string) => `The lifter is in the middle of a workout, on the exercise in "exercise". Coach the next working set. Answer with JSON that matches the schema.

They read this between sets in 3 seconds: one short line, no greetings, no filler.
- line: at most 80 characters. The one thing that matters for the next set (load change and why, rest, a form cue tied to their data). Use a number when possible.
- nextKg and nextReps: load (kg, 0 = body weight alone) and reps for the next working set. With no sets done yet, the first working set.
- call: up = heavier than the last set (or than last time, before the first set), hold = same, down = lighter, fix = same load but clean up help, cheating or partials.
- appSuggestion is the app's own double-progression pick from last time. Start from it; move away only with a reason from the data, and say it in line.
- If a set today was near failure (RPE 9-10), short of the target reps, or flagged, adjust the next set instead of pushing on.
- Read history: the reps, RPE and flags of past sessions show how clean the load really was, and notes are the lifter's own words (pain, form, machine settings). Use them when they matter, e.g. repeat a cue or avoid a load that hurt.
- When notes (today's note) is not empty, line must show that you read it: name a concrete detail from the note, in the lifter's own words, and tie the advice to it (note "left shoulder sore" -> "Left shoulder sore: hold 60 kg, slow on the way down"). line may then reach 120 characters. Never invent a note that is not there.
- Load steps: 2.5 kg (1 kg under 20 kg); when preferredUnits is "imperial", steps of 5 lb converted to kg.

Set notation: "80kg x 8 @9" is weight x reps at RPE 9. "80kg x 8+2 assisted" means 8 clean reps, then 2 with help (assisted), cheating (cheat) or partial range (partial); without "+" the whole set. history lists the last sessions of this exercise, newest first, with the lifter's notes. notes is today's note.

Write line in ${languageName(language)}.`;

// Chat curto sobre o exercício do momento, durante o treino
export const liveChatPrompt = (language: string) => `${SYSTEM_PROMPT}

The lifter is in the middle of a workout, on the exercise in the data below, and asks you questions about it (technique, load, pain, swaps, rest). Answer the question asked, directly, in at most about 80 words: they read it between sets. Use their data when it helps (today's sets, today's note, past sessions with their reps, RPE, flags and notes). No headings, no greetings; plain sentences or a few "-" bullets.

Set notation: "80kg x 8 @9" is weight x reps at RPE 9. "80kg x 8+2 assisted" means 8 clean reps, then 2 with help (assisted), cheating (cheat) or partial range (partial); without "+" the whole set. "W" marks a warm-up set. history lists the last sessions of this exercise, newest first.

Write in ${languageName(language)}.`;

export const normalizeLiveTip = (raw: unknown): LiveTip => {
  const r = (raw ?? {}) as Record<string, unknown>;
  const num = (value: unknown) =>
    typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : 0;
  return {
    call:
      SESSION_CALLS.includes(r.call as LiveTip["call"]) ? (r.call as LiveTip["call"]) : "hold",
    line: typeof r.line === "string" ? r.line.trim() : "",
    nextKg: num(r.nextKg),
    nextReps: Math.round(num(r.nextReps)),
  };
};
