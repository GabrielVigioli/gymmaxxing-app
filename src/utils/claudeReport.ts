import type { Language } from "@/i18n";
import type { Dictionary } from "@/i18n/en";
import {
  escapeHtml,
  localDate,
  type ExportBodyWeight,
  type ExportMeasurement,
  type ExportSession,
} from "@/utils/dataExport";
import { estimateOneRepMax } from "@/utils/strengthLevels";

// Relatório para o usuário mandar ao Claude pelo próprio plano (sem custo para o
// app). Mesmo contexto e mesmas instruções da Edge Function ai-review

export type ReportLabels = Dictionary["aiReview"]["report"];

export type ReportProfile = {
  sex: string | null;
  birthYear: number | null;
  heightCm: number | null;
  weightKg: number | null;
  weeklyGoal: number | null;
  unitSystem: string | null;
};

// Do mais antigo ao mais novo
export type ReportPhoto = { date: string; base64: string; pose?: string | null };

export type ClaudeReportInput = {
  now: Date;
  language: Language;
  labels: ReportLabels;
  profile: ReportProfile | null;
  days: number; // período analisado
  sessions: ExportSession[]; // histórico todo: os PRs usam tudo, a lista só o período
  weights: ExportBodyWeight[];
  measurements: ExportMeasurement[];
  withPhotos: boolean;
};

// ATENÇÃO: SYSTEM_PROMPT, sectionsFor e taskPrompt são cópia literal de
// supabase/functions/ai-review/index.ts. Mudou lá, muda aqui (e vice-versa)
export const SYSTEM_PROMPT = `You are an experienced strength coach and exercise scientist reviewing one lifter's data from a workout-tracking app.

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

export const taskPrompt = (language: string, withPhotos: boolean) => `Write a training review for this lifter covering the training in sessionsInPeriod: the last periodDays days, or the whole logged history when periodDays is "all" (at most the 200 most recent workouts).

Format: Markdown using only "##" headings, "-" bullets, "1." numbered lists and **bold**. No tables, links, images, code or horizontal rules. Aim for roughly 700 to 1200 words.

Sections, in this order: ${sectionsFor(withPhotos)}.
- Next 4 weeks: a concrete plan with the weekly split, exercises, sets x reps, load or RPE targets, a progression rule, and what changes compared with what they do now.
${
  withPhotos ?
    "- Body composition: compare the photos cautiously (visible changes in muscle size, definition, posture). Compare photos of the same pose when they are labeled. Mention limits such as lighting, pose and angle. No body-fat percentages, no medical claims, no comments on attractiveness."
  : "- No photos were provided: do not include a body composition section."
}

Write everything, headings included, in ${language === "pt-BR" ? "Brazilian Portuguese (pt-BR), with exercise names in Portuguese" : "English"}.`;

const DAY_MS = 24 * 60 * 60 * 1000;

// Dia no fuso do celular, como o peso corporal: treino às 23h não vira o dia seguinte
const day = localDate;

// Segunda-feira da semana da data, no fuso do celular
const weekStart = (iso: string) => {
  const date = new Date(iso);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return localDate(date.toISOString());
};

const round = (value: number) => Math.round(value * 10) / 10;

const setText = (set: { weight: number; reps: number; rpe: number | null; isWarmup: boolean }) =>
  `${set.isWarmup ? "W " : ""}${set.weight}kg x ${set.reps}${set.rpe ? ` @${set.rpe}` : ""}`;

// Treinos dos últimos `days` dias (0 = todos), do mais antigo ao mais novo.
// Só os 200 mais recentes, como a função
export const recentSessions = (sessions: ExportSession[], now: Date, days: number) =>
  sessions
    .filter((session) => !days || Date.parse(session.startedAt) >= now.getTime() - days * DAY_MS)
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
    .slice(-200);

// Melhor série de todos os tempos por exercício (maior 1RM estimado) e mais reps.
// Começa em -1 como a função: com só séries acima de 12 reps fica a primeira
const bestSets = (sessions: ExportSession[]) => {
  const best: Record<string, { set: string; e1rmKg: number; date: string; maxReps: number }> = {};
  [...sessions]
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))
    .forEach((session) =>
      session.exercises.forEach((exercise) =>
        exercise.sets
          .filter((set) => !set.isWarmup)
          .forEach((set) => {
            const e1rm = estimateOneRepMax(set.weight, set.reps);
            const current = (best[exercise.name] ??= { set: "", e1rmKg: -1, date: "", maxReps: 0 });
            current.maxReps = Math.max(current.maxReps, set.reps);
            if (e1rm > current.e1rmKg) {
              current.e1rmKg = round(e1rm);
              current.set = `${set.weight}kg x ${set.reps}`;
              current.date = day(session.startedAt);
            }
          }),
      ),
    );
  return best;
};

const list = (lines: string[], none: string) => (lines.length ? lines.join("\n") : none);

// Markdown com as instruções no topo e os dados embaixo
export const buildClaudeReport = (input: ClaudeReportInput) => {
  const { now, language, labels: l, profile: p, withPhotos } = input;
  const recent = recentSessions(input.sessions, now, input.days);

  const profile =
    p ?
      [
        ["sex", p.sex],
        ["age", p.birthYear ? now.getUTCFullYear() - p.birthYear : null],
        ["heightCm", p.heightCm],
        ["weightKg", p.weightKg],
        ["weeklyWorkoutGoal", p.weeklyGoal || null],
        ["preferredUnits", p.unitSystem],
      ]
        .filter(([, value]) => value != null)
        .map(([key, value]) => `- ${key}: ${value}`)
    : [];

  // Séries de trabalho (sem aquecimento) por músculo principal, por semana
  const weeklySets: Record<string, Record<string, number>> = {};
  const sessions = recent.map((session) => {
    const week = (weeklySets[weekStart(session.startedAt)] ??= {});
    const minutes =
      session.finishedAt ?
        ` (${Math.round((Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 60000)} min)`
      : "";
    const exercises = session.exercises.map((exercise) => {
      const sets = [...exercise.sets].sort((a, b) => a.setNumber - b.setNumber);
      week[exercise.muscleGroup] =
        (week[exercise.muscleGroup] ?? 0) + sets.filter((set) => !set.isWarmup).length;
      const notes = exercise.notes?.trim() ? `\n  - notes: ${exercise.notes.trim()}` : "";
      return `- ${exercise.name} (${exercise.muscleGroup}): ${sets.map(setText).join(", ")}${notes}`;
    });
    return `#### ${day(session.startedAt)} · ${session.workoutName}${minutes}\n${exercises.join("\n")}`;
  });

  const weeks = Object.entries(weeklySets).map(
    ([week, muscles]) =>
      `- ${week}: ${Object.entries(muscles)
        .map(([muscle, count]) => `${muscle} ${count}`)
        .join(", ")}`,
  );

  const records = Object.entries(bestSets(input.sessions)).map(
    ([name, r]) =>
      `- ${name}: set ${r.set}, e1rmKg ${r.e1rmKg}, date ${r.date}, maxReps ${r.maxReps}`,
  );

  const since180 = day(new Date(now.getTime() - 180 * DAY_MS).toISOString());
  const weights = input.weights
    .filter((entry) => entry.date >= since180)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((entry) => `- ${entry.date}: ${entry.weightKg}`);

  const measurements = [...input.measurements]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(
      (entry) =>
        `- ${entry.date}: ${Object.entries(entry.values)
          .filter(([, value]) => value != null)
          .map(([key, value]) => `${key} ${value}`)
          .join(", ")}`,
    );

  return `# ${l.title}

${l.intro(day(now.toISOString()))}

## ${l.instructions}

${SYSTEM_PROMPT}

${taskPrompt(language, withPhotos)}

## ${l.data}

Today is ${day(now.toISOString())}.${withPhotos ? " Progress photos are at the end of this document." : ""}

### ${l.profile} (profile)
${list(profile, l.none)}

periodDays: ${input.days || "all"}

### ${l.sessions} (sessionsInPeriod)
${list(sessions, l.none)}

### ${l.weeklySets} (workingSetsPerMuscleByWeek)
${list(weeks, l.none)}

### ${l.records} (personalRecords)
${list(records, l.none)}

### ${l.bodyWeight} (bodyWeightKgLast180Days)
${list(weights, l.none)}

### ${l.measurements} (bodyMeasurementsCm)
${list(measurements, l.none)}
`;
};

// Legenda de cada foto (da mais antiga à mais nova), igual à da função ai-review
export const photoLabel = (index: number, count: number) =>
  count === 1 ? "only photo"
  : index === 0 ? "oldest photo"
  : index === count - 1 ? "most recent photo"
  : `photo ${index + 1} of ${count}`;

// PDF: o markdown como texto (o Claude lê igual ao que foi copiado) e as fotos
// no fim, com a mesma legenda da função. A largura do img só reduz a exibição;
// o tamanho do arquivo depende do JPEG original
export const buildClaudeReportHtml = (
  markdown: string,
  photos: ReportPhoto[],
  language: Language,
) => {
  const figures = photos.map((photo, index) => {
    const label = photoLabel(index, photos.length);
    return `<figure><figcaption>Progress photo taken on ${escapeHtml(photo.date)} (${label}${photo.pose ? `, pose: ${photo.pose}` : ""}):</figcaption><img src="data:image/jpeg;base64,${photo.base64}" /></figure>`;
  });

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  @page { margin: 32px; }
  body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #111; background: #fff; font-size: 11px; }
  pre { font-family: inherit; white-space: pre-wrap; word-wrap: break-word; margin: 0; }
  figure { margin: 16px 0 0; page-break-inside: avoid; }
  figcaption { margin-bottom: 6px; }
  img { width: 260px; height: auto; }
</style>
</head>
<body>
<pre>${escapeHtml(markdown)}</pre>
${figures.join("\n")}
</body>
</html>`;
};
