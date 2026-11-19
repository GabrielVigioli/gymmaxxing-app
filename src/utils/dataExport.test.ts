import en from "@/i18n/en";
import ptBR from "@/i18n/pt-BR";
import {
  buildBodyCsv,
  buildReportHtml,
  buildSetsCsv,
  csvField,
  escapeHtml,
  toCsv,
  type ExportOptions,
  type ExportSession,
} from "@/utils/dataExport";

const BOM = "﻿";

const enOptions: ExportOptions = {
  t: en,
  language: "en",
  unitSystem: "metric",
  exerciseName: (name) => name,
  isBodyweight: (name) => name === "Pull-up",
};

const ptOptions: ExportOptions = {
  ...enOptions,
  t: ptBR,
  language: "pt-BR",
  exerciseName: (name) => (name === "Bench Press" ? "Supino reto" : name),
};

const lines = (csv: string) => csv.replace(BOM, "").trimEnd().split("\r\n");

const session = (over: Partial<ExportSession> = {}): ExportSession => ({
  id: "s1",
  startedAt: new Date(2025, 9, 15, 18).toISOString(),
  workoutName: "Push",
  exercises: [
    {
      name: "Bench Press",
      muscleGroup: "Chest",
      notes: null,
      sets: [
        { setNumber: 2, weight: 80, reps: 8, rpe: 8.5, isWarmup: false },
        { setNumber: 1, weight: 40, reps: 10, rpe: null, isWarmup: true },
      ],
    },
  ],
  ...over,
});

describe("csvField", () => {
  test("texto simples fica como está", () => {
    expect(csvField("Supino", ",")).toBe("Supino");
  });

  test("aspas, separador e quebra de linha vão entre aspas", () => {
    expect(csvField('diz "oi"', ",")).toBe('"diz ""oi"""');
    expect(csvField("a,b", ",")).toBe('"a,b"');
    expect(csvField("a;b", ";")).toBe('"a;b"');
    expect(csvField("a;b", ",")).toBe("a;b");
    expect(csvField("linha 1\nlinha 2", ",")).toBe('"linha 1\nlinha 2"');
    expect(csvField("a\r\nb", ",")).toBe('"a\r\nb"');
  });
});

describe("toCsv", () => {
  test("começa com BOM, usa CRLF e vazio para null", () => {
    expect(toCsv([["a", null, 1.5]], "en")).toBe(`${BOM}a,,1.5\r\n`);
  });

  test("em português: ponto e vírgula e vírgula decimal", () => {
    expect(toCsv([["Supino", 82.5, 3]], "pt-BR")).toBe(`${BOM}Supino;82,5;3\r\n`);
  });

  test("acentos passam intactos", () => {
    expect(toCsv([["Elevação pélvica", "ç ã é"]], "pt-BR")).toContain(
      "Elevação pélvica;ç ã é",
    );
  });
});

describe("buildSetsCsv", () => {
  test("sem treinos: só o cabeçalho", () => {
    const rows = lines(buildSetsCsv([], enOptions));
    expect(rows).toEqual([
      "Date,Workout,Exercise,Exercise (display name),Set,Weight (kg),Weight (kg),Reps,RPE,Warm-up,Bodyweight exercise,Notes",
    ]);
  });

  test("uma linha por série, ordenadas pelo número da série", () => {
    const rows = lines(buildSetsCsv([session()], enOptions));
    expect(rows.slice(1)).toEqual([
      "2025-10-15,Push,Bench Press,Bench Press,1,40,40,10,,yes,no,",
      "2025-10-15,Push,Bench Press,Bench Press,2,80,80,8,8.5,no,no,",
    ]);
  });

  test("aquecimentos antes das séries de trabalho, cada um na sua ordem", () => {
    const sets = [
      { setNumber: 1, weight: 80, reps: 8, rpe: null, isWarmup: false },
      { setNumber: 2, weight: 60, reps: 5, rpe: null, isWarmup: true },
      { setNumber: 1, weight: 40, reps: 10, rpe: null, isWarmup: true },
    ];
    const rows = lines(
      buildSetsCsv(
        [session({ exercises: [{ name: "Bench Press", muscleGroup: "Chest", notes: null, sets }] })],
        enOptions,
      ),
    );
    expect(rows.slice(1).map((row) => row.split(",").slice(4, 6).join("/"))).toEqual([
      "1/40",
      "2/60",
      "1/80",
    ]);
  });

  test("em libras: kg exato e libras com uma casa", () => {
    const rows = lines(
      buildSetsCsv([session()], { ...enOptions, unitSystem: "imperial" }),
    );
    expect(rows[0]).toContain("Weight (kg),Weight (lbs)");
    expect(rows[2]).toContain(",80,176.4,");
  });

  test("português: nome exibido traduzido, notas com quebra e aspas escapadas", () => {
    const csv = buildSetsCsv(
      [
        session({
          workoutName: "Peito; ombro",
          exercises: [
            {
              name: "Bench Press",
              muscleGroup: "Chest",
              notes: 'pegada "fechada"\ncotovelo dói',
              sets: [{ setNumber: 1, weight: 82.5, reps: 5, rpe: 9, isWarmup: false }],
            },
          ],
        }),
      ],
      ptOptions,
    );
    expect(csv.startsWith(BOM)).toBe(true);
    expect(csv).toContain(
      '2025-10-15;"Peito; ombro";Bench Press;Supino reto;1;82,5;82,5;5;9;não;não;"pegada ""fechada""\ncotovelo dói"\r\n',
    );
  });

  test("exercício com peso do corpo marcado", () => {
    const csv = buildSetsCsv(
      [
        session({
          exercises: [
            {
              name: "Pull-up",
              muscleGroup: "Back",
              notes: null,
              sets: [{ setNumber: 1, weight: 0, reps: 10, rpe: null, isWarmup: false }],
            },
          ],
        }),
      ],
      enOptions,
    );
    expect(lines(csv)[1]).toBe("2025-10-15,Push,Pull-up,Pull-up,1,0,0,10,,no,yes,");
  });
});

describe("buildBodyCsv", () => {
  test("sem dados: só o cabeçalho", () => {
    expect(lines(buildBodyCsv([], [], enOptions))).toEqual([
      "Date,Body weight (kg),Body weight (kg),Waist (cm),Chest (cm),Hips (cm),Neck (cm),Arm (cm),Thigh (cm),Calf (cm)",
    ]);
  });

  test("junta peso e medidas por dia, em ordem de data", () => {
    const rows = lines(
      buildBodyCsv(
        [
          { date: "2025-10-02", weightKg: 80.25 },
          { date: "2025-10-01", weightKg: 81 },
        ],
        [{ date: "2025-10-02", values: { waist: 85.5, arm: 38 } }],
        { ...enOptions, unitSystem: "imperial" },
      ),
    );
    expect(rows[0]).toContain("Body weight (kg),Body weight (lbs)");
    expect(rows.slice(1)).toEqual([
      "2025-10-01,81,178.6,,,,,,,",
      "2025-10-02,80.25,176.9,85.5,,,,38,,",
    ]);
  });

  test("dia só com medidas deixa o peso vazio", () => {
    const rows = lines(
      buildBodyCsv([], [{ date: "2025-10-03", values: { calf: 40 } }], ptOptions),
    );
    expect(rows[0]).toContain("Cintura (cm)");
    expect(rows[1]).toBe("2025-10-03;;;;;;;;;40");
  });
});

describe("escapeHtml", () => {
  test("escapa caracteres especiais e mantém acentos", () => {
    expect(escapeHtml(`<b>"Tom" & 'Ana'</b> ção`)).toBe(
      "&lt;b&gt;&quot;Tom&quot; &amp; &#39;Ana&#39;&lt;/b&gt; ção",
    );
  });
});

describe("buildReportHtml", () => {
  const now = new Date(2025, 9, 20);

  test("sem dados: seções com aviso de vazio", () => {
    const html = buildReportHtml([], [], enOptions, now);
    expect(html.startsWith("<!DOCTYPE html>")).toBe(true);
    expect(html).toContain("Training report");
    expect(html.match(/No data yet\./g)).toHaveLength(4);
  });

  test("resumo, PRs, últimos treinos e peso corporal", () => {
    const older = session({
      id: "s0",
      startedAt: new Date(2025, 9, 10, 18).toISOString(),
      exercises: [
        {
          name: "Bench Press",
          muscleGroup: "Chest",
          notes: null,
          sets: [{ setNumber: 1, weight: 70, reps: 8, rpe: null, isWarmup: false }],
        },
      ],
    });
    const html = buildReportHtml(
      [session(), older],
      [
        { date: "2025-10-01", weightKg: 82 },
        { date: "2025-10-15", weightKg: 80.5 },
      ],
      enOptions,
      now,
    );
    // Volume sem aquecimento: 80×8 + 70×8
    expect(html).toContain(`<b>2</b>`);
    expect(html).toContain((1200).toLocaleString());
    // Séries por músculo (2 válidas de peito)
    expect(html).toContain("<td>Chest</td><td>2</td>");
    // PR: carga mais pesada 80 kg
    expect(html).toContain("<td>Bench Press</td><td>80 kg</td>");
    // Variação de peso
    expect(html).toContain("(−1.5 kg)");
  });

  test("português e nomes escapados", () => {
    const html = buildReportHtml(
      [session({ workoutName: "<script>alert(1)</script>" })],
      [],
      ptOptions,
      now,
    );
    expect(html).toContain('lang="pt-BR"');
    expect(html).toContain("Relatório de treino");
    expect(html).toContain("<td>Peito</td>");
    expect(html).toContain("Supino reto");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
