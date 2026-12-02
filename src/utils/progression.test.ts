import { tr } from "@/i18n";
import { PastSet } from "@/lib/exerciseHistory";
import {
  suggestFromHistory,
  suggestProgression,
  weightIncrement,
} from "@/utils/progression";
import { KG_PER_LB, formatWeight } from "@/utils/units";

const set = (
  weight: number,
  reps: number,
  rpe: number | null = null,
  setNumber = 1,
): PastSet => ({ setNumber, weight, reps, rpe });
const flagged = (
  weight: number,
  reps: number,
  flag: PastSet["flag"],
  rpe: number | null = null,
): PastSet => ({ ...set(weight, reps, rpe), flag });
// Os textos vêm do idioma atual: compara com o mesmo dicionário
const text = () => tr().stats.suggestion;
const kg = (value: number) => formatWeight(value, "metric");

describe("weightIncrement", () => {
  test("métrico abaixo de 20 kg sobe de 1 em 1, no mínimo 1", () => {
    expect(weightIncrement(10, "metric")).toBe(1);
    expect(weightIncrement(19.9, "metric")).toBe(1);
  });

  test("métrico a partir de 20 kg sobe em passos de 2,5, no mínimo 2,5", () => {
    expect(weightIncrement(20, "metric")).toBe(2.5);
    expect(weightIncrement(60, "metric")).toBe(2.5);
    expect(weightIncrement(100, "metric")).toBe(5);
  });

  test("peso 0 ainda sobe um passo", () => {
    expect(weightIncrement(0, "metric")).toBe(1);
    expect(weightIncrement(0, "imperial")).toBeCloseTo(5 * KG_PER_LB, 10);
  });

  test("imperial sobe em múltiplos de 5 lbs, no mínimo 5", () => {
    expect(weightIncrement(20, "imperial")).toBeCloseTo(5 * KG_PER_LB, 10);
    // 220 lbs * 5% = 11 → 10 lbs
    expect(weightIncrement(100, "imperial")).toBeCloseTo(10 * KG_PER_LB, 10);
  });
});

describe("suggestProgression", () => {
  test("sem histórico ou meta inválida: sem sugestão", () => {
    expect(suggestProgression(undefined, 8, "metric")).toBeNull();
    expect(suggestProgression([], 8, "metric")).toBeNull();
    expect(suggestProgression([set(60, 8)], 0, "metric")).toBeNull();
    expect(suggestProgression([set(60, 8)], -1, "metric")).toBeNull();
  });

  test("bateu as reps com RPE até 8: sobe a carga", () => {
    expect(
      suggestProgression([set(60, 8, 7), set(60, 8, 8)], 8, "metric"),
    ).toEqual({
      kind: "increase",
      weight: 62.5,
      reps: 8,
      reason: text().increase(8, kg(60), 8, kg(2.5)),
    });
  });

  test("bateu as reps sem RPE: sobe com o texto sem RPE", () => {
    expect(suggestProgression([set(60, 10), set(60, 9)], 8, "metric")).toEqual({
      kind: "increase",
      weight: 62.5,
      reps: 8,
      reason: text().increaseNoRpe(8, kg(60), kg(2.5)),
    });
  });

  test("RPE nulo numa série não conta; vale o maior RPE informado", () => {
    const result = suggestProgression(
      [set(60, 8, null), set(60, 8, 7)],
      8,
      "metric",
    );
    expect(result?.kind).toBe("increase");
    expect(result?.reason).toBe(text().increase(8, kg(60), 7, kg(2.5)));
  });

  test("bateu as reps mas no limite (RPE acima de 8): repete a carga", () => {
    expect(
      suggestProgression([set(60, 8, 7), set(60, 8, 9)], 8, "metric"),
    ).toEqual({
      kind: "repeat",
      weight: 60,
      reps: 8,
      reason: text().repeatHard(kg(60), 9),
    });
  });

  test("faltou rep em alguma série: repete até bater", () => {
    expect(
      suggestProgression([set(60, 8, 7), set(60, 6, 7)], 8, "metric"),
    ).toEqual({
      kind: "reps",
      weight: 60,
      reps: 8,
      reason: text().stayUntil("8, 6", kg(60), 8),
    });
  });

  test("aquecimento (carga menor) não entra na conta", () => {
    const result = suggestProgression(
      [set(20, 3, 3, 1), set(40, 5, 5, 2), set(60, 8, 7, 3), set(60, 8, 7, 4)],
      8,
      "metric",
    );
    expect(result?.kind).toBe("increase");
    expect(result?.weight).toBe(62.5);
  });

  test("aquecimento com RPE alto não impede subir", () => {
    const result = suggestProgression(
      [set(40, 3, 10), set(60, 8, 7)],
      8,
      "metric",
    );
    expect(result?.kind).toBe("increase");
  });

  test("só séries leves iguais: elas são a carga de trabalho", () => {
    const result = suggestProgression([set(10, 15), set(10, 15)], 12, "metric");
    expect(result?.kind).toBe("increase");
    expect(result?.weight).toBe(11);
  });

  test("peso do corpo, bateu: pede uma rep a mais que a melhor", () => {
    expect(suggestProgression([set(0, 10), set(0, 12)], 10, "metric")).toEqual({
      kind: "reps",
      weight: 0,
      reps: 13,
      reason: text().bodyweightMore(12),
    });
  });

  test("peso do corpo, não bateu: mantém a meta", () => {
    expect(suggestProgression([set(0, 10), set(0, 7)], 10, "metric")).toEqual({
      kind: "reps",
      weight: 0,
      reps: 10,
      reason: text().bodyweightTarget("10, 7", 10),
    });
  });

  test("peso do corpo ignora RPE alto", () => {
    expect(suggestProgression([set(0, 10, 10)], 10, "metric")?.kind).toBe(
      "reps",
    );
  });

  test("imperial sobe em libras redondas", () => {
    const result = suggestProgression(
      [set(100 * KG_PER_LB, 8, 7)],
      8,
      "imperial",
    );
    expect(result?.kind).toBe("increase");
    expect(result!.weight / KG_PER_LB).toBeCloseTo(105, 6);
  });
});

describe("descarga", () => {
  const hard = [set(100, 8, 10), set(100, 8, 10, 2)];
  const missed = [set(100, 6, 9), set(100, 5, 9, 2)];

  test("dois treinos seguidos no RPE máximo sugerem ~10% a menos", () => {
    const result = suggestProgression(hard, 8, "metric", hard);
    expect(result?.kind).toBe("deload");
    expect(result?.weight).toBe(90);
    expect(result?.reps).toBe(8);
  });

  test("duas vezes sem bater as reps na mesma carga também", () => {
    expect(suggestProgression(missed, 8, "metric", missed)?.kind).toBe(
      "deload",
    );
  });

  test("arredonda para um passo de anilha e sempre fica abaixo", () => {
    const light = [set(22.5, 8, 10)];
    const result = suggestProgression(light, 8, "metric", light);
    expect(result?.weight).toBe(20);
    const mid = [set(5, 8, 10)];
    expect(suggestProgression(mid, 8, "metric", mid)?.weight).toBe(4);
  });

  test("imperial desce em passos de 5 lbs", () => {
    const heavy = [set(100 * KG_PER_LB, 8, 10)];
    const result = suggestProgression(heavy, 8, "imperial", heavy);
    expect(result?.weight).toBeCloseTo(90 * KG_PER_LB, 10);
  });

  test("não dispara com só uma sessão difícil, carga diferente ou sem histórico", () => {
    const easy = [set(100, 8, 7)];
    expect(suggestProgression(hard, 8, "metric", easy)?.kind).not.toBe(
      "deload",
    );
    expect(
      suggestProgression(hard, 8, "metric", [set(95, 8, 10)])?.kind,
    ).not.toBe("deload");
    expect(suggestProgression(hard, 8, "metric")?.kind).toBe("repeat");
  });
});

describe("séries marcadas, RPE fácil e pausa longa", () => {
  test("bateu as reps mas com ajuda/roubo/meia rep: repete até sair limpo", () => {
    expect(
      suggestProgression([set(60, 8, 7), flagged(60, 8, "assisted", 8)], 8, "metric"),
    ).toEqual({
      kind: "repeat",
      weight: 60,
      reps: 8,
      reason: text().repeatClean(kg(60)),
    });
  });

  test("reps não batidas mostram as marcadas com *", () => {
    expect(
      suggestProgression([set(60, 8), flagged(60, 6, "partial")], 8, "metric")?.reason,
    ).toBe(text().stayUntil("8, 6*", kg(60), 8));
  });

  test("só as últimas reps marcadas: conta as limpas", () => {
    const partial = (reps: number, flagReps: number): PastSet => ({
      ...flagged(60, reps, "assisted"),
      flagReps,
    });
    // 8 limpas + 2 com ajuda, meta 8: chegou na falha na meta, repete
    expect(
      suggestProgression([set(60, 8, 7), partial(10, 2)], 8, "metric")?.reason,
    ).toBe(text().repeatClean(kg(60)));
    // 10 limpas + 2 com ajuda, meta 8: sobravam 2 reps (RPE 8), sobe
    expect(
      suggestProgression([set(60, 8, 7), partial(12, 2)], 8, "metric")?.kind,
    ).toBe("increase");
    // 6 limpas + 2 com ajuda: bateu 8 só com ajuda
    expect(
      suggestProgression([set(60, 8), partial(8, 2)], 8, "metric")?.reason,
    ).toBe(text().repeatClean(kg(60)));
    // 6 limpas + 1 com ajuda nem com ajuda bate 8
    expect(
      suggestProgression([set(60, 8), partial(7, 1)], 8, "metric")?.reason,
    ).toBe(text().stayUntil("8, 6+1", kg(60), 8));
  });

  test("peso do corpo com série marcada não pede rep a mais", () => {
    expect(
      suggestProgression([set(0, 12), flagged(0, 12, "cheat")], 10, "metric")?.reps,
    ).toBe(10);
  });

  test("todas as séries com RPE até 6: sobe dois passos", () => {
    const result = suggestProgression([set(60, 8, 6), set(60, 8, 6)], 8, "metric");
    expect(result?.kind).toBe("increase");
    expect(result?.weight).toBe(65);
    // RPE 7 sobe um passo só
    expect(suggestProgression([set(60, 8, 7)], 8, "metric")?.weight).toBe(62.5);
  });

  test("ganhando reps na mesma carga não é descarga, mesmo sem bater a meta", () => {
    const before = [set(100, 6), set(100, 5, null, 2)];
    const now = [set(100, 7), set(100, 6, null, 2)];
    expect(suggestProgression(now, 8, "metric", before)?.kind).toBe("reps");
  });

  test("sem bater num treino e no limite no outro, sem ganhar reps: descarga", () => {
    const before = [set(100, 8, 10), set(100, 8, 10, 2)];
    const now = [set(100, 8, 9), set(100, 7, 9, 2)];
    expect(suggestProgression(now, 8, "metric", before)?.kind).toBe("deload");
  });

  test("série que virou ajudada conta como perda de reps limpas", () => {
    const before = [set(100, 7), set(100, 7, null, 2)];
    const now = [set(100, 8), flagged(100, 8, "assisted")];
    expect(suggestProgression(now, 8, "metric", before)?.kind).toBe("deload");
  });

  test("3+ semanas sem o exercício: volta com a carga de descarga", () => {
    const result = suggestProgression([set(100, 8, 7)], 8, "metric", undefined, 25);
    expect(result).toEqual({
      kind: "deload",
      weight: 90,
      reps: 8,
      reason: text().comeback(3, kg(100), kg(90)),
    });
    expect(
      suggestProgression([set(100, 8, 7)], 8, "metric", undefined, 20)?.kind,
    ).toBe("increase");
  });

  test("suggestFromHistory usa a sessão anterior e a data do histórico", () => {
    const hard = [set(100, 8, 10)];
    const now = Date.parse("2026-12-01T10:00:00Z");
    expect(
      suggestFromHistory(
        { date: "2026-11-28T10:00:00Z", sets: hard, prior: hard },
        8,
        "metric",
        now,
      )?.kind,
    ).toBe("deload");
    expect(
      suggestFromHistory(
        { date: "2026-10-01T10:00:00Z", sets: [set(100, 8, 7)] },
        8,
        "metric",
        now,
      )?.reason,
    ).toBe(text().comeback(8, kg(100), kg(90)));
    expect(suggestFromHistory(undefined, 8, "metric")).toBeNull();
  });
});
