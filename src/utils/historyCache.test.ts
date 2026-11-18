import { mergeHistory, pickHistory } from "@/utils/historyCache";

const entry = (weight: number) => ({
  date: "2026-11-01",
  sets: [{ setNumber: 1, weight, reps: 8, rpe: null }],
  notes: null,
});
const bests = { heaviest: 100, oneRepMax: 120, volume: 800 } as never;

test("merge troca os buscados, tira os sem histórico e mantém os outros", () => {
  const saved = {
    lastTime: { Supino: entry(80), Remada: entry(60), Rosca: entry(20) },
    best: { Supino: bests, Rosca: bests },
  };
  const fresh = { lastTime: { Supino: entry(85) }, best: { Supino: bests } };
  const merged = mergeHistory(saved, fresh, ["Supino", "Remada"]);

  expect(merged.lastTime.Supino.sets[0].weight).toBe(85);
  expect(merged.lastTime.Remada).toBeUndefined();
  expect(merged.lastTime.Rosca.sets[0].weight).toBe(20);
  expect(Object.keys(merged.best).sort()).toEqual(["Rosca", "Supino"]);
});

test("pick devolve só os exercícios pedidos", () => {
  const saved = {
    lastTime: { Supino: entry(80), Rosca: entry(20) },
    best: { Supino: bests },
  };
  expect(pickHistory(saved, ["Supino", "Agachamento"])).toEqual({
    lastTime: { Supino: entry(80) },
    best: { Supino: bests },
  });
});
