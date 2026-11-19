import { exercises as catalog } from "@/data/exercises";
import {
  COMPOUND_REST_SECONDS,
  HEAVY_REST_SECONDS,
  ISOLATION_REST_SECONDS,
  UNKNOWN_REST_SECONDS,
  formatRest,
  getDefaultRestSeconds,
  getRestSeconds,
} from "@/utils/restTime";

describe("getDefaultRestSeconds", () => {
  test("fora do catálogo: padrão desconhecido", () => {
    expect(getDefaultRestSeconds("My Custom Move")).toBe(UNKNOWN_REST_SECONDS);
  });

  test("levantamento pesado com barra", () => {
    expect(getDefaultRestSeconds("Deadlift")).toBe(HEAVY_REST_SECONDS);
    expect(getDefaultRestSeconds("bench press")).toBe(HEAVY_REST_SECONDS);
  });

  test("exceções forçadas a composto ou isolado", () => {
    expect(getDefaultRestSeconds("Hip Thrust")).toBe(COMPOUND_REST_SECONDS);
    expect(getDefaultRestSeconds("Face Pull")).toBe(ISOLATION_REST_SECONDS);
  });

  test("composto quando trabalha bastante outro músculo", () => {
    expect(getDefaultRestSeconds("Seated Cable Row")).toBe(COMPOUND_REST_SECONDS);
  });

  test("antebraço não torna a rosca composta", () => {
    expect(getDefaultRestSeconds("Barbell Curl")).toBe(ISOLATION_REST_SECONDS);
  });

  test("todo exercício do catálogo tem descanso conhecido", () => {
    for (const exercise of catalog) {
      expect([
        HEAVY_REST_SECONDS,
        COMPOUND_REST_SECONDS,
        ISOLATION_REST_SECONDS,
      ]).toContain(getDefaultRestSeconds(exercise.name));
    }
  });
});

describe("getRestSeconds", () => {
  test("descanso escolhido vale mais que o padrão, inclusive 0", () => {
    expect(getRestSeconds({ name: "Deadlift", restSeconds: 60 })).toBe(60);
    expect(getRestSeconds({ name: "Deadlift", restSeconds: 0 })).toBe(0);
  });

  test("sem descanso escolhido usa o padrão", () => {
    expect(getRestSeconds({ name: "Deadlift" })).toBe(HEAVY_REST_SECONDS);
  });
});

describe("formatRest", () => {
  test("minutos e segundos com dois dígitos", () => {
    expect(formatRest(0)).toBe("0:00");
    expect(formatRest(75)).toBe("1:15");
    expect(formatRest(300)).toBe("5:00");
  });
});
