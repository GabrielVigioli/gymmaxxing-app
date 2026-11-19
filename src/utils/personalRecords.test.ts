import { tr } from "@/i18n";
import {
  ExerciseBests,
  beatenRecords,
  bestsOf,
  buildRecordBoard,
  countRecordsBySession,
  emptyBests,
  mergeBests,
  recordLabel,
  recordSetIndexes,
} from "@/utils/personalRecords";
import { estimateOneRepMax } from "@/utils/strengthLevels";

const set = (weight: number, reps: number) => ({ weight, reps });
const session = (
  id: string,
  startedAt: string,
  exercises: { name: string; sets: { weight: number; reps: number }[] }[],
) => ({ id, startedAt, exercises });

describe("bestsOf", () => {
  test("lista vazia: tudo zero", () => {
    expect(bestsOf([])).toEqual(emptyBests);
  });

  test("maior carga, maior 1RM estimado e volume somado", () => {
    expect(bestsOf([set(100, 5), set(90, 8)])).toEqual({
      weight: 100,
      oneRepMax: Math.max(estimateOneRepMax(100, 5), estimateOneRepMax(90, 8)),
      volume: 100 * 5 + 90 * 8,
    });
  });

  test("mais de 12 reps não estima 1RM, mas a carga conta", () => {
    expect(bestsOf([set(40, 20)])).toEqual({ weight: 40, oneRepMax: 0, volume: 800 });
  });

  test("peso do corpo (carga 0): tudo zero", () => {
    expect(bestsOf([set(0, 15), set(0, 12)])).toEqual(emptyBests);
  });

  test("peso do corpo com carga extra: sem 1RM, mas carga e volume contam", () => {
    expect(bestsOf([set(10, 5)], true)).toEqual({ weight: 10, oneRepMax: 0, volume: 50 });
  });
});

describe("mergeBests", () => {
  test("fica com o maior de cada marca", () => {
    expect(
      mergeBests(
        { weight: 100, oneRepMax: 110, volume: 500 },
        { weight: 90, oneRepMax: 120, volume: 900 },
      ),
    ).toEqual({ weight: 100, oneRepMax: 120, volume: 900 });
  });
});

describe("beatenRecords", () => {
  const previous: ExerciseBests = { weight: 100, oneRepMax: 120, volume: 1000 };

  test("sem histórico não há recorde (primeira vez é a base)", () => {
    expect(beatenRecords([set(200, 5)], undefined)).toEqual([]);
  });

  test("sem séries não há recorde", () => {
    expect(beatenRecords([], previous)).toEqual([]);
  });

  test("bate só as marcas que passou", () => {
    expect(beatenRecords([set(105, 1)], previous)).toEqual([
      { kind: "weight", previous: 100, current: 105 },
    ]);
  });

  test("bate as três marcas de uma vez", () => {
    const records = beatenRecords([set(110, 10), set(110, 10)], previous);
    expect(records.map((record) => record.kind)).toEqual([
      "weight",
      "oneRepMax",
      "volume",
    ]);
  });

  test("empatar não é recorde", () => {
    expect(beatenRecords([set(100, 1)], previous)).toEqual([]);
  });

  test("diferença de arredondamento (até 0,01) não é recorde", () => {
    expect(beatenRecords([set(100.005, 1)], previous)).toEqual([]);
    expect(beatenRecords([set(100.02, 1)], previous)).toHaveLength(1);
  });

  test("peso do corpo contra histórico zerado não é recorde", () => {
    expect(beatenRecords([set(0, 20)], emptyBests)).toEqual([]);
  });

  test("primeira carga contra histórico zerado é recorde", () => {
    expect(beatenRecords([set(20, 15)], emptyBests).map((r) => r.kind)).toEqual([
      "weight",
      "volume",
    ]);
  });
});

describe("recordSetIndexes", () => {
  test("sem histórico: nenhuma série marcada", () => {
    expect(recordSetIndexes([set(200, 1)], undefined).size).toBe(0);
  });

  test("marca a série que bateu, considerando as anteriores do treino", () => {
    const previous = bestsOf([set(100, 5)]);
    const indexes = recordSetIndexes(
      [set(100, 5), set(105, 5), set(102.5, 5), set(110, 1)],
      previous,
    );
    // 105x5 bate carga e 1RM; 102,5 já não bate o 105; 110x1 bate a carga
    expect([...indexes]).toEqual([1, 3]);
  });

  test("bater só o 1RM estimado também marca", () => {
    const previous = bestsOf([set(100, 1)]);
    expect([...recordSetIndexes([set(90, 8)], previous)]).toEqual([0]);
  });

  test("volume sozinho não marca série", () => {
    const previous = { weight: 100, oneRepMax: 200, volume: 0 };
    expect(recordSetIndexes([set(50, 10)], previous).size).toBe(0);
  });
});

describe("countRecordsBySession", () => {
  test("lista vazia: nada", () => {
    expect(countRecordsBySession([])).toEqual({});
  });

  test("primeiro treino não conta recorde; os seguintes comparam com o passado", () => {
    const counts = countRecordsBySession([
      // Fora de ordem de propósito
      session("b", "2025-10-08T10:00:00Z", [{ name: "Bench Press", sets: [set(105, 5)] }]),
      session("a", "2025-10-01T10:00:00Z", [{ name: "Bench Press", sets: [set(100, 5)] }]),
      session("c", "2025-10-15T10:00:00Z", [{ name: "Bench Press", sets: [set(100, 5)] }]),
    ]);
    expect(counts).toEqual({ a: 0, b: 3, c: 0 });
  });

  test("exercício sem séries é ignorado e não vira base", () => {
    const counts = countRecordsBySession([
      session("a", "2025-10-01T10:00:00Z", [{ name: "Squat", sets: [] }]),
      session("b", "2025-10-08T10:00:00Z", [{ name: "Squat", sets: [set(100, 5)] }]),
    ]);
    expect(counts).toEqual({ a: 0, b: 0 });
  });

  test("peso do corpo não conta 1RM: só carga e volume batem", () => {
    const counts = countRecordsBySession([
      session("a", "2025-10-01T10:00:00Z", [{ name: "Pull Up", sets: [set(10, 5)] }]),
      session("b", "2025-10-08T10:00:00Z", [{ name: "Pull Up", sets: [set(10, 12)] }]),
    ]);
    // Carga empata e o 1RM não existe; só o volume bate
    expect(counts).toEqual({ a: 0, b: 1 });
  });

  test("exercícios diferentes têm históricos separados", () => {
    const counts = countRecordsBySession([
      session("a", "2025-10-01T10:00:00Z", [{ name: "Squat", sets: [set(100, 5)] }]),
      session("b", "2025-10-08T10:00:00Z", [{ name: "Deadlift", sets: [set(140, 5)] }]),
    ]);
    expect(counts).toEqual({ a: 0, b: 0 });
  });
});

describe("buildRecordBoard", () => {
  test("lista vazia: nada", () => {
    expect(buildRecordBoard([])).toEqual({ exercises: [], events: [] });
  });

  test("marcas atuais e linha do tempo do mais recente ao mais antigo", () => {
    const { exercises, events } = buildRecordBoard([
      session("a", "2025-10-01T10:00:00Z", [
        { name: "Bench Press", sets: [set(100, 5)] },
        { name: "Squat", sets: [set(120, 5)] },
      ]),
      session("b", "2025-10-08T10:00:00Z", [{ name: "Bench Press", sets: [set(105, 5)] }]),
      session("c", "2025-10-15T10:00:00Z", [{ name: "Squat", sets: [set(125, 1)] }]),
    ]);

    // Squat bateu carga por último, então vem primeiro
    expect(exercises.map((exercise) => exercise.name)).toEqual(["Squat", "Bench Press"]);
    const squat = exercises[0];
    expect(squat.marks.weight).toEqual({ value: 125, sessionId: "c", date: "2025-10-15T10:00:00Z" });
    // 1RM e volume continuam os do primeiro treino
    expect(squat.marks.volume?.sessionId).toBe("a");
    expect(squat.marks.oneRepMax?.sessionId).toBe("a");

    expect(events.map((event) => [event.sessionId, event.name, event.kind])).toEqual([
      ["c", "Squat", "weight"],
      ["b", "Bench Press", "volume"],
      ["b", "Bench Press", "oneRepMax"],
      ["b", "Bench Press", "weight"],
    ]);
  });

  test("peso do corpo não cria marca", () => {
    const { exercises } = buildRecordBoard([
      session("a", "2025-10-01T10:00:00Z", [{ name: "Pull Up", sets: [set(0, 10)] }]),
    ]);
    expect(exercises[0].marks).toEqual({});
  });

  test("peso do corpo não tem marca nem evento de 1RM; exercício com carga tem", () => {
    const { exercises, events } = buildRecordBoard([
      session("a", "2025-10-01T10:00:00Z", [
        { name: "Chest Dip", sets: [set(10, 5)] },
        { name: "Bench Press", sets: [set(100, 5)] },
      ]),
      session("b", "2025-10-08T10:00:00Z", [
        { name: "Chest Dip", sets: [set(10, 12)] },
        { name: "Bench Press", sets: [set(100, 5)] },
      ]),
    ]);
    const dip = exercises.find((exercise) => exercise.name === "Chest Dip");
    const bench = exercises.find((exercise) => exercise.name === "Bench Press");
    expect(dip?.marks.oneRepMax).toBeUndefined();
    expect(dip?.marks.weight?.value).toBe(10);
    expect(bench?.marks.oneRepMax).toBeDefined();
    expect(events.filter((event) => event.name === "Chest Dip").map((event) => event.kind)).toEqual(["volume"]);
  });

  test("sem recorde batido, a data é a do primeiro treino", () => {
    const { exercises } = buildRecordBoard([
      session("a", "2025-10-01T10:00:00Z", [{ name: "Squat", sets: [set(100, 5)] }]),
      session("b", "2025-10-08T10:00:00Z", [{ name: "Squat", sets: [set(90, 5)] }]),
    ]);
    expect(exercises[0].lastRecordAt).toBe("2025-10-01T10:00:00Z");
  });
});

describe("recordLabel", () => {
  test("usa o texto traduzido", () => {
    expect(recordLabel("weight")).toBe(tr().stats.records.weight);
  });
});
