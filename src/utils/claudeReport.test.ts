import en from "@/i18n/en";
import ptBR from "@/i18n/pt-BR";
import {
  buildClaudeReport,
  buildClaudeReportHtml,
  photoLabel,
  SYSTEM_PROMPT,
  type ClaudeReportInput,
} from "@/utils/claudeReport";
import type { ExportSession } from "@/utils/dataExport";

const now = new Date("2026-11-18T12:00:00Z");

const session = (over: Partial<ExportSession> = {}): ExportSession => ({
  id: "s1",
  startedAt: "2026-11-17T18:00:00Z",
  finishedAt: "2026-11-17T19:02:00Z",
  workoutName: "Push",
  exercises: [
    {
      name: "Bench Press",
      muscleGroup: "Chest",
      notes: "felt heavy",
      sets: [
        { setNumber: 2, weight: 80, reps: 8, rpe: 9, isWarmup: false },
        { setNumber: 1, weight: 40, reps: 10, rpe: null, isWarmup: true },
        { setNumber: 3, weight: 80, reps: 7, rpe: null, isWarmup: false },
      ],
    },
  ],
  ...over,
});

const input = (over: Partial<ClaudeReportInput> = {}): ClaudeReportInput => ({
  now,
  language: "en",
  labels: en.aiReview.report,
  profile: null,
  days: 30,
  sessions: [],
  weights: [],
  measurements: [],
  withPhotos: false,
  ...over,
});

// Linhas da seção cujo título termina com "(key)"
const section = (markdown: string, key: string) =>
  markdown.split(`(${key})\n`)[1].split("\n\n")[0].trimEnd();

test("sem dados: instruções completas e seções vazias", () => {
  const md = buildClaudeReport(input());
  expect(md).toContain(SYSTEM_PROMPT);
  expect(md).toContain("Today is 2026-11-18.");
  expect(md).toContain("do not include a body composition section");
  expect(section(md, "sessionsInPeriod")).toBe("None.");
  expect(section(md, "personalRecords")).toBe("None.");
  expect(section(md, "profile")).toBe("None.");
});

test("séries no formato do prompt, ordenadas, com aquecimento e notas", () => {
  const md = buildClaudeReport(input({ sessions: [session()] }));
  expect(section(md, "sessionsInPeriod")).toBe(
    "#### 2026-11-17 · Push (62 min)\n" +
      "- Bench Press (Chest): W 40kg x 10, 80kg x 8 @9, 80kg x 7\n" +
      "  - notes: felt heavy",
  );
});

test("aquecimento fica fora das séries por semana e dos recordes", () => {
  const md = buildClaudeReport(input({ sessions: [session()] }));
  expect(section(md, "workingSetsPerMuscleByWeek")).toBe("- 2026-11-16: Chest 2");
  expect(section(md, "personalRecords")).toBe(
    "- Bench Press: set 80kg x 8, e1rmKg 101.3, date 2026-11-17, maxReps 8",
  );
});

test("treino com mais de 30 dias fica fora da lista, mas conta nos recordes", () => {
  const old = session({
    id: "old",
    startedAt: "2026-09-01T18:00:00Z",
    finishedAt: undefined,
    exercises: [
      {
        name: "Squat",
        muscleGroup: "Quads",
        notes: null,
        sets: [{ setNumber: 1, weight: 120, reps: 5, rpe: null, isWarmup: false }],
      },
    ],
  });
  const md = buildClaudeReport(input({ sessions: [old] }));
  expect(section(md, "sessionsInPeriod")).toBe("None.");
  expect(section(md, "personalRecords")).toContain("- Squat: set 120kg x 5");
  // Período de 90 dias inclui o mesmo treino
  const wide = buildClaudeReport(input({ sessions: [old], days: 90 }));
  expect(section(wide, "sessionsInPeriod")).toContain("Squat");
  expect(wide).toContain("periodDays: 90");
});

test("peso corporal: 0kg = só o corpo, e o recorde fica com mais reps", () => {
  const pullUps = session({
    exercises: [
      {
        name: "Pull-up",
        muscleGroup: "Back",
        notes: "  ",
        sets: [
          { setNumber: 1, weight: 0, reps: 10, rpe: null, isWarmup: false },
          { setNumber: 2, weight: 0, reps: 12, rpe: null, isWarmup: false },
        ],
      },
    ],
  });
  const md = buildClaudeReport(input({ sessions: [pullUps] }));
  expect(md).toContain("- Pull-up (Back): 0kg x 10, 0kg x 12\n");
  expect(md).not.toContain("notes:");
  expect(section(md, "personalRecords")).toBe(
    "- Pull-up: set 0kg x 10, e1rmKg 0, date 2026-11-17, maxReps 12",
  );
});

test("perfil, unidades e corpo: cargas sempre em kg, preferência informada", () => {
  const md = buildClaudeReport(
    input({
      profile: {
        sex: "male",
        birthYear: 1996,
        heightCm: 180,
        weightKg: 82.5,
        weeklyGoal: 0,
        unitSystem: "imperial",
      },
      sessions: [session()],
      weights: [
        { date: "2026-11-10", weightKg: 82.5 },
        { date: "2026-01-01", weightKg: 90 },
        { date: "2026-10-01", weightKg: 84 },
      ],
      measurements: [{ date: "2026-11-01", values: { waist: 80, arm: 38 } }],
    }),
  );
  expect(section(md, "profile")).toBe(
    "- sex: male\n- age: 30\n- heightCm: 180\n- weightKg: 82.5\n- preferredUnits: imperial",
  );
  expect(md).toContain("80kg x 8 @9");
  expect(md).not.toContain("lb x");
  // Só os últimos 180 dias, do mais antigo ao mais novo
  expect(section(md, "bodyWeightKgLast180Days")).toBe("- 2026-10-01: 84\n- 2026-11-10: 82.5");
  expect(section(md, "bodyMeasurementsCm")).toBe("- 2026-11-01: waist 80, arm 38");
});

test("idioma: títulos traduzidos e pedido de resposta em pt-BR", () => {
  const pt = buildClaudeReport(
    input({ language: "pt-BR", labels: ptBR.aiReview.report, withPhotos: true }),
  );
  expect(pt).toContain("# Relatório de treino para o Claude");
  expect(pt).toContain("### Treinos do período (sessionsInPeriod)\nNenhum registro.");
  expect(pt).toContain("in Brazilian Portuguese (pt-BR), with exercise names in Portuguese");
  expect(pt).toContain("Body composition, Next 4 weeks");
  expect(pt).toContain("Progress photos are at the end of this document.");

  const english = buildClaudeReport(input());
  expect(english).toContain("# Training report for Claude");
  expect(english).toContain("headings included, in English.");
});

test("HTML: markdown escapado e fotos com legenda da função", () => {
  const html = buildClaudeReportHtml(
    "# <b>x</b>",
    [
      { date: "2026-01-01", base64: "AAA" },
      { date: "2026-11-01", base64: "BBB" },
    ],
    "en",
  );
  expect(html).toContain("<pre># &lt;b&gt;x&lt;/b&gt;</pre>");
  expect(html).toContain("Progress photo taken on 2026-01-01 (oldest photo):");
  expect(html).toContain("Progress photo taken on 2026-11-01 (most recent photo):");
  expect(html).toContain('src="data:image/jpeg;base64,BBB"');
  expect(buildClaudeReportHtml("x", [{ date: "2026-01-01", base64: "A" }], "en")).toContain(
    "(only photo)",
  );
  expect(photoLabel(1, 4)).toBe("photo 2 of 4");
  expect(photoLabel(3, 4)).toBe("most recent photo");
});

test("datas no fuso do celular: treino às 23h30 de domingo fica no domingo", () => {
  // Domingo, 22/11, 23h30 locais; em UTC pode já ser segunda
  const late = new Date(2026, 10, 22, 23, 30);
  const md = buildClaudeReport(
    input({
      now: new Date(2026, 10, 22, 23, 45),
      sessions: [session({ startedAt: late.toISOString(), finishedAt: late.toISOString() })],
    }),
  );
  expect(md).toContain("Today is 2026-11-22.");
  expect(md).toContain("#### 2026-11-22 · Push");
  expect(section(md, "workingSetsPerMuscleByWeek")).toBe("- 2026-11-16: Chest 2");
});
