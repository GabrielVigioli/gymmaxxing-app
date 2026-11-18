import type { ExerciseHistory } from "@/lib/exerciseHistory";

// Só os exercícios pedidos, do histórico guardado no aparelho
export function pickHistory(
  saved: ExerciseHistory,
  names: string[],
): ExerciseHistory {
  const picked: ExerciseHistory = { lastTime: {}, best: {} };
  names.forEach((name) => {
    if (saved.lastTime[name]) picked.lastTime[name] = saved.lastTime[name];
    if (saved.best[name]) picked.best[name] = saved.best[name];
  });
  return picked;
}

// Troca no guardado os exercícios que acabaram de vir do banco; buscado e sem
// histórico sai do cache. Os outros exercícios ficam como estavam
export function mergeHistory(
  saved: ExerciseHistory,
  fresh: ExerciseHistory,
  names: string[],
): ExerciseHistory {
  const lastTime = { ...saved.lastTime };
  const best = { ...saved.best };
  names.forEach((name) => {
    delete lastTime[name];
    delete best[name];
  });
  return {
    lastTime: { ...lastTime, ...fresh.lastTime },
    best: { ...best, ...fresh.best },
  };
}
