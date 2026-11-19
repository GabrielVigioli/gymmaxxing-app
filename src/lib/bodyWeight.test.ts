import {
  deleteBodyWeight,
  fetchBodyWeights,
  logBodyWeight,
  todayKey,
} from "@/lib/bodyWeight";
import { mockTable, queries, signIn } from "@/test/supabaseMock";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.spyOn(console, "log").mockImplementation(() => {});

describe("todayKey", () => {
  test("usa a data local, não UTC", () => {
    // 23h em Nova York já é o dia seguinte em UTC
    expect(todayKey(new Date(2026, 0, 5, 23, 30))).toBe("2026-01-05");
  });
});

describe("fetchBodyWeights", () => {
  test("mapeia as linhas", async () => {
    mockTable("body_weights", {
      data: [{ id: "b1", measured_on: "2026-11-01", weight_kg: 80.5 }],
    });
    expect(await fetchBodyWeights()).toEqual([
      { id: "b1", date: "2026-11-01", weightKg: 80.5 },
    ]);
  });

  test("erro devolve null", async () => {
    mockTable("body_weights", { error: { message: "boom" } });
    expect(await fetchBodyWeights()).toBeNull();
  });
});

describe("logBodyWeight", () => {
  test("sem conta não grava", async () => {
    expect(await logBodyWeight(80)).toBe(false);
    expect(queries).toHaveLength(0);
  });

  test("um valor por dia (upsert) e atualiza o peso do perfil", async () => {
    signIn("user-1");
    expect(await logBodyWeight(80, "2026-11-18")).toBe(true);

    expect(queries.map((q) => [q.table, q.calls[0]])).toEqual([
      [
        "body_weights",
        [
          "upsert",
          [
            { user_id: "user-1", weight_kg: 80, measured_on: "2026-11-18" },
            { onConflict: "user_id,measured_on" },
          ],
        ],
      ],
      [
        "profiles",
        ["upsert", [{ user_id: "user-1", weight_kg: 80 }, { onConflict: "user_id" }]],
      ],
    ]);
  });

  test("erro ao gravar não mexe no perfil", async () => {
    signIn();
    mockTable("body_weights", { error: { message: "boom" } });
    expect(await logBodyWeight(80)).toBe(false);
    expect(queries.some((q) => q.table === "profiles")).toBe(false);
  });
});

test("deleteBodyWeight apaga pelo id e indica falha", async () => {
  expect(await deleteBodyWeight("b1")).toBe(true);
  expect(queries[0].calls).toEqual([["delete", []], ["eq", ["id", "b1"]]]);
  mockTable("body_weights", { error: { message: "boom" } });
  expect(await deleteBodyWeight("b1")).toBe(false);
});
