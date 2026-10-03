// Teste rápido da sequência de semanas: node scripts/check-streak.mjs
import assert from "node:assert/strict";
import { computeStreak } from "../src/utils/streak.ts";

// Quarta-feira, 15/10/2025 ao meio-dia (hora local)
const now = new Date(2025, 9, 15, 12);
// Treino N semanas atrás, num dia da semana (0 = segunda)
const at = (weeksAgo, weekday = 0) =>
  new Date(2025, 9, 13 - weeksAgo * 7 + weekday, 18).toISOString();

// Sem treinos
assert.deepEqual(computeStreak([], 3, now), { current: 0, best: 0 });

// Sem meta: 1 treino por semana basta; semana atual vazia não quebra
assert.deepEqual(computeStreak([at(1), at(2), at(3)], 0, now), { current: 3, best: 3 });

// Semana atual já conta quando bateu a meta
assert.deepEqual(
  computeStreak([at(0), at(0, 1), at(1), at(1, 2)], 2, now),
  { current: 2, best: 2 },
);

// Semana que não bateu a meta quebra; o recorde fica
const history = [
  at(1), at(1, 2),             // bateu
  at(2),                       // não bateu (1 de 2)
  at(3), at(3, 1), at(4), at(4, 1), at(5), at(5, 3), // 3 seguidas
];
assert.deepEqual(computeStreak(history, 2, now), { current: 1, best: 3 });

// Domingo à noite ainda é a mesma semana
const sunday = new Date(2025, 9, 19, 23).toISOString();
assert.deepEqual(computeStreak([sunday], 1, now), { current: 1, best: 1 });

console.log("streak ok");
