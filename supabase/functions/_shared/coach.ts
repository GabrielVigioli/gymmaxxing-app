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
- profile: trainingGoals (one or more of strength, hypertrophy, fat_loss, general; when there are several, balance the plan between them), experience (beginner, intermediate or advanced), equipment (full_gym, home_gym or bodyweight), injuries (the lifter's own words) and weeklyWorkoutGoal (training days per week they aim for). When a field is missing, assume general goal and full gym, and say what you assumed.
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

- summary: 2 to 4 sentences on where they stand.
- score: 1 to 10 for how well their training serves their goal in this period (consistency, progression, balance, recovery). Be honest: 5 is average.
- actions: exactly 3, the changes that would help most, most important first. title is a short imperative line; detail says why, with numbers from the data, and how.
- sections, in this order, each with a title and a body: ${hasPrevious ? "Since last review, " : ""}Strengths, Weak points, Muscle balance, Volume & recovery, Progression${withPhotos ? ", Body composition" : ""}.${hasPrevious ? "\n  Since last review: did they follow previousReview's actions, and what changed." : ""}${withPhotos ? `\n  Body composition: ${PHOTOS_RULE}` : ""}
  Each body is Markdown using only "-" bullets, "1." numbered lists and **bold**, no headings. Roughly 60 to 180 words each.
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
export type CoachReview = {
  summary: string;
  score: number;
  actions: { title: string; detail: string }[];
  sections: { title: string; body: string }[];
  plan: { overview: string; progressionRule: string; days: PlanDay[] };
};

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
