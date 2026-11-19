import type { Dictionary } from "@/i18n/en";
import type { Language } from "@/i18n";
import { buildRecordBoard } from "@/utils/personalRecords";
import {
  formatLoad,
  formatVolume,
  formatWeight,
  kgToLbs,
  weightUnit,
  type UnitSystem,
} from "@/utils/units";

export type ExportSet = {
  setNumber: number;
  weight: number; // sempre em kg
  reps: number;
  rpe: number | null;
  isWarmup: boolean;
};

export type ExportSession = {
  id: string;
  startedAt: string;
  finishedAt?: string;
  workoutName: string;
  exercises: {
    name: string; // em inglês, como está no banco
    muscleGroup: string;
    notes: string | null;
    sets: ExportSet[];
  }[];
};

export type ExportBodyWeight = { date: string; weightKg: number };
export type ExportMeasurement = {
  date: string;
  values: Partial<Record<string, number>>; // sempre em cm
};

export type ExportOptions = {
  t: Dictionary;
  language: Language;
  unitSystem: UnitSystem;
  exerciseName: (name: string) => string;
  isBodyweight: (name: string) => boolean;
};

type Cell = string | number | null;

// Excel em português usa ";" entre colunas e "," nos decimais; em inglês, "," e "."
const separator = (language: Language) => (language === "pt-BR" ? ";" : ",");

const round2 = (n: number) => Math.round(n * 100) / 100;

const cellText = (value: Cell, language: Language) => {
  if (value === null) return "";
  if (typeof value === "string") return value;
  const text = String(round2(value));
  return language === "pt-BR" ? text.replace(".", ",") : text;
};

// Aspas em volta quando o campo tem separador, aspas ou quebra de linha (RFC 4180)
export const csvField = (value: string, sep: string) =>
  value.includes(sep) || /["\r\n]/.test(value) ?
    `"${value.replace(/"/g, '""')}"`
  : value;

// BOM no começo: sem ele o Excel abre UTF-8 como Latin-1 e estraga os acentos
export const toCsv = (rows: Cell[][], language: Language) => {
  const sep = separator(language);
  return (
    "﻿" +
    rows
      .map((row) =>
        row.map((value) => csvField(cellText(value, language), sep)).join(sep),
      )
      .join("\r\n") +
    "\r\n"
  );
};

const pad = (n: number) => String(n).padStart(2, "0");

// Data local (não UTC) no formato AAAA-MM-DD
export const localDate = (iso: string) => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

// Peso na unidade do usuário com uma casa (o app arredonda libras para inteiro,
// mas na planilha a precisão importa)
const inUnit = (kg: number, unitSystem: UnitSystem) =>
  Math.round((unitSystem === "imperial" ? kgToLbs(kg) : kg) * 10) / 10;

const byDate = (a: ExportSession, b: ExportSession) =>
  new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime();

// Uma linha por série, do treino mais antigo ao mais novo
export const buildSetsCsv = (sessions: ExportSession[], options: ExportOptions) => {
  const { t, language, unitSystem, exerciseName, isBodyweight } = options;
  const c = t.profile.export.columns;
  const yesNo = (value: boolean) =>
    value ? t.profile.export.yes : t.profile.export.no;

  const header: Cell[] = [
    c.date,
    c.workout,
    c.exercise,
    c.exerciseDisplay,
    c.set,
    c.weightIn("kg"),
    // Coluna na unidade do usuário só quando não é kg (senão repete a anterior)
    ...(unitSystem === "imperial" ? [c.weightIn(weightUnit(unitSystem))] : []),
    c.reps,
    c.rpe,
    c.warmup,
    c.bodyweight,
    c.notes,
  ];

  const rows = [...sessions].sort(byDate).flatMap((session) =>
    session.exercises.flatMap((exercise) =>
      [...exercise.sets]
        // Aquecimento primeiro: as duas numerações começam em 1
        .sort(
          (a, b) =>
            Number(b.isWarmup) - Number(a.isWarmup) || a.setNumber - b.setNumber,
        )
        .map((set): Cell[] => [
          localDate(session.startedAt),
          session.workoutName,
          exercise.name,
          exerciseName(exercise.name),
          set.setNumber,
          round2(set.weight),
          ...(unitSystem === "imperial" ? [inUnit(set.weight, unitSystem)] : []),
          set.reps,
          set.rpe,
          yesNo(set.isWarmup),
          yesNo(isBodyweight(exercise.name)),
          exercise.notes ?? "",
        ]),
    ),
  );

  return toCsv([header, ...rows], language);
};

// Peso corporal e medidas juntos, uma linha por dia
export const buildBodyCsv = (
  weights: ExportBodyWeight[],
  measurements: ExportMeasurement[],
  options: ExportOptions,
) => {
  const { t, language, unitSystem } = options;
  const c = t.profile.export.columns;
  const labels = t.progress.bodyMeasurements.keys;
  const keys = Object.keys(labels) as (keyof typeof labels)[];

  const weightByDate = new Map(weights.map((entry) => [entry.date, entry.weightKg]));
  const valuesByDate = new Map(measurements.map((entry) => [entry.date, entry.values]));
  const dates = [...new Set([...weightByDate.keys(), ...valuesByDate.keys()])].sort();

  const header: Cell[] = [
    c.date,
    c.bodyWeightIn("kg"),
    ...(unitSystem === "imperial" ? [c.bodyWeightIn(weightUnit(unitSystem))] : []),
    ...keys.map((key) => `${labels[key]} (cm)`),
  ];

  const rows = dates.map((date): Cell[] => {
    const kg = weightByDate.get(date);
    const values = valuesByDate.get(date) ?? {};
    return [
      date,
      kg === undefined ? null : round2(kg),
      ...(unitSystem === "imperial" ? [kg === undefined ? null : inUnit(kg, unitSystem)] : []),
      ...keys.map((key) => values[key] ?? null),
    ];
  });

  return toCsv([header, ...rows], language);
};

// Texto do usuário (nomes, notas) não pode virar HTML
export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const workSets = (sets: ExportSet[]) => sets.filter((set) => !set.isWarmup);
const volumeOf = (sets: ExportSet[]) =>
  workSets(sets).reduce((acc, set) => acc + set.weight * set.reps, 0);
const sessionVolume = (session: ExportSession) =>
  session.exercises.reduce((acc, exercise) => acc + volumeOf(exercise.sets), 0);

const table = (head: string[], rows: string[][]) =>
  `<table><thead><tr>${head.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;

// Relatório para o expo-print: resumo, PRs, últimos treinos e peso corporal.
// Todo o histórico entra no resumo
export const buildReportHtml = (
  sessions: ExportSession[],
  weights: ExportBodyWeight[],
  options: ExportOptions,
  now = new Date(),
) => {
  const { t, language, unitSystem, exerciseName, isBodyweight } = options;
  const r = t.profile.export.report;
  const day = (date: Date) => date.toLocaleDateString(language);
  // AAAA-MM-DD sem hora vira meia-noite UTC; com "T00:00" fica no dia local
  const dayOf = (key: string) => day(new Date(`${key}T00:00`));
  const empty = `<p class="muted">${escapeHtml(r.empty)}</p>`;

  const sorted = [...sessions].sort(byDate);

  // Resumo
  const setsByMuscle = new Map<string, number>();
  sorted.forEach((session) =>
    session.exercises.forEach((exercise) => {
      const count = workSets(exercise.sets).length;
      if (count === 0) return;
      setsByMuscle.set(
        exercise.muscleGroup,
        (setsByMuscle.get(exercise.muscleGroup) ?? 0) + count,
      );
    }),
  );
  const totalVolume = sorted.reduce((acc, session) => acc + sessionVolume(session), 0);
  const muscles = t.muscles as Record<string, string>;

  const summary =
    sorted.length === 0 ? empty : (
      `<p>${escapeHtml(
        r.period(
          day(new Date(sorted[0].startedAt)),
          day(new Date(sorted[sorted.length - 1].startedAt)),
        ),
      )}</p>
      <div class="stats">
        <div><b>${sorted.length}</b><span>${escapeHtml(r.sessions)}</span></div>
        <div><b>${escapeHtml(formatVolume(totalVolume, unitSystem))}</b><span>${escapeHtml(r.totalVolume)}</span></div>
      </div>
      <h3>${escapeHtml(r.setsPerMuscle)}</h3>
      ${table(
        [r.muscle, r.sets],
        [...setsByMuscle.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([muscle, count]) => [muscles[muscle] ?? muscle, String(count)]),
      )}`
    );

  // PRs (só séries válidas, como na tela de recordes)
  const board = buildRecordBoard(
    sorted.map((session) => ({
      id: session.id,
      startedAt: session.startedAt,
      exercises: session.exercises.map((exercise) => ({
        name: exercise.name,
        sets: workSets(exercise.sets),
      })),
    })),
  );
  const prs =
    board.exercises.length === 0 ? empty : (
      table(
        [r.exercise, t.stats.records.weight, t.stats.records.oneRepMax, r.date],
        board.exercises.map(({ name, marks, lastRecordAt }) => [
          exerciseName(name),
          marks.weight ? formatLoad(marks.weight.value, unitSystem, isBodyweight(name))
          : isBodyweight(name) ? "BW"
          : "—",
          marks.oneRepMax ? formatWeight(marks.oneRepMax.value, unitSystem) : "—",
          day(new Date(lastRecordAt)),
        ]),
      )
    );

  // Últimos 10 treinos
  const recent =
    sorted.length === 0 ? empty : (
      table(
        [r.date, r.workout, r.sets, r.volume],
        sorted
          .slice(-10)
          .reverse()
          .map((session) => [
            day(new Date(session.startedAt)),
            session.workoutName,
            String(
              session.exercises.reduce(
                (acc, exercise) => acc + workSets(exercise.sets).length,
                0,
              ),
            ),
            formatVolume(sessionVolume(session), unitSystem),
          ]),
      )
    );

  // Peso corporal: primeiro, último, variação e os 10 registros mais recentes
  const byDay = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  let bodyWeight = empty;
  if (byDay.length > 0) {
    const first = byDay[0];
    const last = byDay[byDay.length - 1];
    const diff = last.weightKg - first.weightKg;
    const change = `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${formatWeight(Math.abs(diff), unitSystem)}`;
    bodyWeight = `<p>${escapeHtml(
      r.weightChange(
        formatWeight(first.weightKg, unitSystem),
        dayOf(first.date),
        formatWeight(last.weightKg, unitSystem),
        dayOf(last.date),
        change,
      ),
    )}</p>
    ${table(
      [r.date, r.weight],
      byDay
        .slice(-10)
        .reverse()
        .map((entry) => [dayOf(entry.date), formatWeight(entry.weightKg, unitSystem)]),
    )}`;
  }

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  @page { margin: 32px; }
  body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #111; background: #fff; font-size: 12px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 16px; margin: 24px 0 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  h3 { font-size: 13px; margin: 16px 0 6px; }
  .muted { color: #666; }
  .stats { display: flex; gap: 24px; margin: 8px 0; }
  .stats b { display: block; font-size: 18px; }
  .stats span { color: #666; }
  table { width: 100%; border-collapse: collapse; }
  th, td { text-align: left; padding: 4px 6px; border-bottom: 1px solid #eee; }
  th { color: #444; font-weight: 600; border-bottom: 1px solid #ccc; }
  tr { page-break-inside: avoid; }
</style>
</head>
<body>
<h1>${escapeHtml(r.title)}</h1>
<p class="muted">${escapeHtml(r.generated(day(now)))}</p>
<h2>${escapeHtml(r.summary)}</h2>
${summary}
<h2>${escapeHtml(r.prs)}</h2>
${prs}
<h2>${escapeHtml(r.lastWorkouts)}</h2>
${recent}
<h2>${escapeHtml(r.bodyWeight)}</h2>
${bodyWeight}
</body>
</html>`;
};
