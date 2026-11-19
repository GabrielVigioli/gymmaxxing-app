import type { Dictionary } from "@/i18n/en";
import type { Language } from "@/i18n";
import { buildRecordBoard } from "@/utils/personalRecords";
import {
  formatLoad,
  formatSetList,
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

  // Nome no idioma do usuário; em português, o nome em inglês do banco também
  // (é o mesmo em qualquer idioma, bom para filtrar e cruzar planilhas)
  const withOriginal = language !== "en";

  const header: Cell[] = [
    c.date,
    c.workout,
    c.exercise,
    ...(withOriginal ? [c.exerciseOriginal] : []),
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
          exerciseName(exercise.name),
          ...(withOriginal ? [exercise.name] : []),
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
  // Só as medidas que o usuário já registrou: coluna sempre vazia só confunde
  const keys = (Object.keys(labels) as (keyof typeof labels)[]).filter((key) =>
    measurements.some((entry) => entry.values[key] !== undefined),
  );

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

// Colunas em `numeric` ficam alinhadas à direita (números um embaixo do outro)
const table = (head: string[], rows: string[][], numeric: number[] = []) => {
  const cls = (index: number) => (numeric.includes(index) ? ' class="num"' : "");
  return `<table><thead><tr>${head.map((h, i) => `<th${cls(i)}>${escapeHtml(h)}</th>`).join("")}</tr></thead><tbody>${rows
    .map(
      (row) =>
        `<tr>${row.map((cell, i) => `<td${cls(i)}>${escapeHtml(cell)}</td>`).join("")}</tr>`,
    )
    .join("")}</tbody></table>`;
};

const stat = (value: string, label: string) =>
  `<div class="stat"><b>${escapeHtml(value)}</b><span>${escapeHtml(label)}</span></div>`;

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
  const count = (n: number) => n.toLocaleString(language);

  const sorted = [...sessions].sort(byDate);
  const workSetCount = (session: ExportSession) =>
    session.exercises.reduce((acc, exercise) => acc + workSets(exercise.sets).length, 0);

  // Resumo
  const setsByMuscle = new Map<string, number>();
  sorted.forEach((session) =>
    session.exercises.forEach((exercise) => {
      const n = workSets(exercise.sets).length;
      if (n === 0) return;
      setsByMuscle.set(exercise.muscleGroup, (setsByMuscle.get(exercise.muscleGroup) ?? 0) + n);
    }),
  );
  const totalVolume = sorted.reduce((acc, session) => acc + sessionVolume(session), 0);
  const totalSets = sorted.reduce((acc, session) => acc + workSetCount(session), 0);
  const muscles = t.muscles as Record<string, string>;
  const muscleRows = [...setsByMuscle.entries()].sort((a, b) => b[1] - a[1]);
  const maxSets = muscleRows[0]?.[1] ?? 1;

  const period =
    sorted.length === 0 ? "" : (
      r.period(
        day(new Date(sorted[0].startedAt)),
        day(new Date(sorted[sorted.length - 1].startedAt)),
      )
    );

  // Barra proporcional ao músculo mais treinado: dá para comparar de relance
  const summary =
    sorted.length === 0 ? empty : (
      `<div class="stats">
        ${stat(count(sorted.length), r.sessions)}
        ${stat(count(totalSets), r.sets)}
        ${stat(formatVolume(totalVolume, unitSystem), r.totalVolume)}
      </div>
      <p class="note">${escapeHtml(t.progress.byWorkout.volumeHint)}</p>
      <h3>${escapeHtml(r.setsPerMuscle)}</h3>
      <table class="muscles"><tbody>${muscleRows
        .map(
          ([muscle, n]) =>
            `<tr><td>${escapeHtml(muscles[muscle] ?? muscle)}</td><td class="bar"><i style="width:${Math.round((n / maxSets) * 100)}%"></i></td><td class="num">${n}</td></tr>`,
        )
        .join("")}</tbody></table>`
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
          // Com peso do corpo o 1RM sairia só da carga extra (ex.: "14 kg" na paralela): engana
          marks.oneRepMax && !isBodyweight(name) ?
            formatWeight(marks.oneRepMax.value, unitSystem)
          : "—",
          day(new Date(lastRecordAt)),
        ]),
        [1, 2, 3],
      )
    );

  // Últimos 10 treinos, cada um com os exercícios e as séries de trabalho
  const recent =
    sorted.length === 0 ? empty : (
      sorted
        .slice(-10)
        .reverse()
        .map((session) => {
          const rows = session.exercises
            .filter((exercise) => workSets(exercise.sets).length > 0)
            .map((exercise) => [
              exerciseName(exercise.name),
              formatSetList(
                [...workSets(exercise.sets)].sort((a, b) => a.setNumber - b.setNumber),
                unitSystem,
                isBodyweight(exercise.name),
              ),
            ]);
          return `<div class="workout">
            <div class="workout-head"><b>${escapeHtml(session.workoutName)}</b><span>${escapeHtml(
              `${day(new Date(session.startedAt))} · ${r.workoutTotals(
                workSetCount(session),
                formatVolume(sessionVolume(session), unitSystem),
              )}`,
            )}</span></div>
            ${rows.length === 0 ? empty : table([r.exercise, r.sets], rows)}
          </div>`;
        })
        .join("")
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
      [1],
    )}`;
  }

  // Fundo branco e texto escuro (sai bem impresso); print-color-adjust mantém as barras
  return `<!DOCTYPE html>
<html lang="${language}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  @page { margin: 36px 40px; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif; color: #111827; background: #fff; font-size: 12px; line-height: 1.4; margin: 0; }
  header { border-bottom: 3px solid #22c55e; padding-bottom: 12px; margin-bottom: 8px; }
  .brand { color: #15803d; font-weight: 700; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; }
  h1 { font-size: 24px; margin: 2px 0 4px; }
  h2 { font-size: 16px; margin: 28px 0 10px; break-after: avoid; page-break-after: avoid; }
  h3 { font-size: 13px; margin: 18px 0 6px; break-after: avoid; page-break-after: avoid; }
  .muted { color: #6b7280; }
  .note { color: #6b7280; font-size: 10px; margin: 6px 0 0; }
  .stats { display: flex; gap: 10px; }
  .stat { flex: 1; border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px 12px; background: #f9fafb; }
  .stat b { display: block; font-size: 20px; font-variant-numeric: tabular-nums; }
  .stat span { color: #6b7280; font-size: 11px; }
  table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  th, td { text-align: left; padding: 5px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  th { color: #6b7280; font-size: 10px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #d1d5db; }
  tbody tr:nth-child(even) td { background: #f9fafb; }
  .num { text-align: right; white-space: nowrap; }
  tr { break-inside: avoid; page-break-inside: avoid; }
  .muscles td:first-child { width: 30%; }
  .muscles .bar { width: 60%; vertical-align: middle; }
  .muscles .bar i { display: block; height: 8px; border-radius: 4px; background: #22c55e; }
  .workout { break-inside: avoid; page-break-inside: avoid; margin-bottom: 14px; }
  .workout-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 6px 8px; background: #f0fdf4; border-left: 3px solid #22c55e; }
  .workout-head span { color: #4b5563; white-space: nowrap; }
  .workout td:first-child { width: 38%; }
  .workout thead { display: none; }
  .keep { break-inside: avoid; page-break-inside: avoid; }
</style>
</head>
<body>
<header>
  <div class="brand">Gymmaxxing</div>
  <h1>${escapeHtml(r.title)}</h1>
  <div class="muted">${escapeHtml([period, r.generated(day(now))].filter(Boolean).join(" · "))}</div>
</header>
<h2>${escapeHtml(r.summary)}</h2>
${summary}
<h2>${escapeHtml(r.prs)}</h2>
${prs}
<h2>${escapeHtml(r.lastWorkouts)}</h2>
${recent}
<div class="keep">
<h2>${escapeHtml(r.bodyWeight)}</h2>
${bodyWeight}
</div>
</body>
</html>`;
};
