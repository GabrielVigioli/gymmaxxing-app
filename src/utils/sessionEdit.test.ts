import { EditExercise, EditSet, toEditSet, toUpdatePayload } from "@/utils/sessionEdit";
import { lbsToKg } from "@/utils/units";

const exercise = (sets: EditExercise["sets"], notes = ""): EditExercise => ({
  key: "e1",
  workoutExerciseId: "we1",
  name: "Bench Press",
  muscleGroup: "Chest",
  targetSets: 3,
  targetReps: 8,
  targetWeight: 80,
  notes,
  sets,
});

const saved = (id: string, weight: number, reps: number, isWarmup = false) =>
  toEditSet(
    { id, weight, reps, rpe: isWarmup ? null : 8, completedAt: "2026-11-18T10:00:00Z", isWarmup },
    "metric",
  );

describe("toUpdatePayload", () => {
  test("sem mudanças devolve o que estava salvo", () => {
    const [payload] = toUpdatePayload(
      [exercise([saved("w", 40, 10, true), saved("a", 80, 8), saved("b", 82.5, 6)], "furo 4")],
      "metric",
    );
    expect(payload).toEqual({
      workout_exercise_id: "we1",
      name: "Bench Press",
      muscle_group: "Chest",
      target_sets: 3,
      target_reps: 8,
      target_weight: 80,
      notes: "furo 4",
      sets: [
        { set_number: 1, weight: 40, reps: 10, rpe: null, completed_at: "2026-11-18T10:00:00Z", is_warmup: true, flag: null, flag_reps: null },
        { set_number: 1, weight: 80, reps: 8, rpe: 8, completed_at: "2026-11-18T10:00:00Z", is_warmup: false, flag: null, flag_reps: null },
        { set_number: 2, weight: 82.5, reps: 6, rpe: 8, completed_at: "2026-11-18T10:00:00Z", is_warmup: false, flag: null, flag_reps: null },
      ],
    });
  });

  test("série sem reps some e as outras são renumeradas", () => {
    const empty = { ...saved("b", 80, 8), reps: "" };
    const zero = { ...saved("c", 80, 8), reps: "0" };
    const [payload] = toUpdatePayload(
      [exercise([saved("a", 80, 8), empty, zero, saved("d", 70, 10)])],
      "metric",
    );
    expect(payload.sets.map((set) => [set.set_number, set.weight])).toEqual([
      [1, 80],
      [2, 70],
    ]);
  });

  test("marca da série (ajuda, roubo, meia rep) vai e volta; aquecimento nunca leva", () => {
    const flagged = toEditSet(
      { id: "a", weight: 80, reps: 8, rpe: 9, flag: "partial", completedAt: null, isWarmup: false },
      "metric",
    );
    expect(flagged.flag).toBe("partial");
    const warmup = { ...saved("w", 40, 10, true), flag: "assisted" as const };
    const [payload] = toUpdatePayload([exercise([flagged, warmup])], "metric");
    expect(payload.sets.map((set) => [set.is_warmup, set.flag])).toEqual([
      [true, null],
      [false, "partial"],
    ]);
  });

  test("aquecimento vai primeiro e nunca leva RPE", () => {
    const warmup = { ...saved("w", 40, 10, true), rpe: 9 };
    const [payload] = toUpdatePayload([exercise([saved("a", 80, 8), warmup])], "metric");
    expect(payload.sets[0]).toMatchObject({ is_warmup: true, rpe: null, set_number: 1 });
    expect(payload.sets[1]).toMatchObject({ is_warmup: false, set_number: 1 });
  });

  test("lbs: carga intacta mantém o kg exato, carga mudada converte", () => {
    const untouched = toEditSet(
      { id: "a", weight: 80, reps: 8, rpe: null, completedAt: null, isWarmup: false },
      "imperial",
    );
    expect(untouched.weight).toBe("176");
    const changed = { ...untouched, weight: "180" };
    const [payload] = toUpdatePayload([exercise([untouched, changed])], "imperial");
    expect(payload.sets[0].weight).toBe(80);
    expect(payload.sets[1].weight).toBeCloseTo(lbsToKg(180), 10);
  });

  test("série nova, vírgula decimal, carga vazia e nota em branco", () => {
    const added = (weight: string) => ({
      key: "n",
      isWarmup: false,
      weight,
      reps: "5",
      rpe: null,
      flag: null,
      flagReps: null,
      completedAt: null,
      savedKg: null,
      initialWeight: "",
    });
    const [payload] = toUpdatePayload(
      [exercise([added("82,5"), added("")], "   ")],
      "metric",
    );
    expect(payload.notes).toBeNull();
    expect(payload.sets.map((set) => set.weight)).toEqual([82.5, 0]);
    expect(payload.sets[0].completed_at).toBeNull();
  });

  test("carga apagada mantém o kg salvo, exceto no peso do corpo", () => {
    const cleared = { ...saved("a", 80, 8), weight: "" };
    const [bench] = toUpdatePayload([exercise([cleared])], "metric");
    expect(bench.sets[0].weight).toBe(80);
    const [pullUp] = toUpdatePayload(
      [{ ...exercise([{ ...saved("b", 10, 8), weight: "" }]), name: "Pull Up" }],
      "metric",
    );
    expect(pullUp.sets[0].weight).toBe(0);
  });

  test("exercício sem séries continua no treino", () => {
    const payload = toUpdatePayload([exercise([])], "metric");
    expect(payload).toHaveLength(1);
    expect(payload[0].sets).toEqual([]);
  });
});

describe("toEditSet", () => {
  test("carga zero vira campo vazio e volta como 0 ao salvar", () => {
    const set = saved("p", 0, 12);
    expect(set.weight).toBe("");
    const [payload] = toUpdatePayload(
      [{ ...exercise([set]), name: "Push Up" }],
      "metric",
    );
    expect(payload.sets[0].weight).toBe(0);
  });

  test("flag_reps só vai com marca e abaixo das reps (senão é a série toda)", () => {
    const flaggedSet = (reps: string, flagReps: number | null): EditSet => ({
      key: reps,
      isWarmup: false,
      weight: "60",
      reps,
      rpe: null,
      flag: "assisted",
      flagReps,
      completedAt: null,
      savedKg: null,
      initialWeight: "",
    });
    const [payload] = toUpdatePayload(
      [exercise([flaggedSet("10", 2), flaggedSet("2", 3), flaggedSet("8", null)], "")],
      "metric",
    );
    expect(payload.sets.map((set) => set.flag_reps)).toEqual([2, null, null]);
  });
});
