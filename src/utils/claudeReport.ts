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
import {
  reportTaskPrompt,
  SYSTEM_PROMPT,
  trainingStats,
} from "../../supabase/functions/_shared/coach";

export { SYSTEM_PROMPT };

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
  trainingGoals?: string[] | null;
  experience?: string | null;
  equipment?: string | null;
  injuries?: string | null;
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

// Prompt e contas vêm de supabase/functions/_shared/coach.ts, os mesmos da função ai-review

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
        ["trainingGoals", p.trainingGoals?.length ? p.trainingGoals.join(", ") : null],
        ["experience", p.experience],
        ["equipment", p.equipment],
        ["injuries", p.injuries?.trim() || null],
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

  const stats = trainingStats(
    recent.map((session) => ({
      date: day(session.startedAt),
      exercises: session.exercises.map((exercise) => ({
        name: exercise.name,
        sets: exercise.sets.map((set) => ({ weight: set.weight, reps: set.reps, warmup: set.isWarmup })),
      })),
    })),
    p?.weeklyGoal ?? null,
    day(now.toISOString()),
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

${reportTaskPrompt(language, withPhotos)}

## ${l.data}

Today is ${day(now.toISOString())}.${withPhotos ? " Progress photos are at the end of this document." : ""}

### ${l.profile} (profile)
${list(profile, l.none)}

periodDays: ${input.days || "all"}

### ${l.stats} (trainingStats)
${JSON.stringify(stats)}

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
