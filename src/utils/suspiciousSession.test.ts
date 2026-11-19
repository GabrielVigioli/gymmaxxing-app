import { suspiciousSession } from "@/utils/suspiciousSession";

const NOW = Date.parse("2026-01-01T12:00:00Z");
const sets = [
  { weight: 50, reps: 8 },
  { weight: 50, reps: 8 },
];
const past = (date: string, s = sets) => ({
  Bench: { date, sets: s.map((x, i) => ({ ...x, setNumber: i + 1, rpe: null })), notes: null },
});
const ex = [{ name: "Bench", sets }];

describe("suspiciousSession", () => {
  test("menos de 1 minuto é teste", () => {
    expect(suspiciousSession(30, ex, {}, NOW)).toBe("short");
  });

  test("mesmas séries salvas há 1 h é repetido", () => {
    expect(
      suspiciousSession(1800, ex, past("2026-01-01T11:00:00Z"), NOW),
    ).toBe("duplicate");
  });

  test("antigo, séries diferentes ou sem histórico passam", () => {
    expect(suspiciousSession(1800, ex, past("2026-01-01T03:00:00Z"), NOW)).toBeNull();
    expect(
      suspiciousSession(1800, ex, past("2026-01-01T11:00:00Z", [sets[0]]), NOW),
    ).toBeNull();
    expect(suspiciousSession(1800, ex, {}, NOW)).toBeNull();
  });
});
