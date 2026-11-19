import { ExerciseHistory } from "@/lib/exerciseHistory";

export type SessionSuspicion = "short" | "duplicate";

const MIN_SECONDS = 60;
const DUPLICATE_WINDOW_MS = 4 * 60 * 60 * 1000;

type Logged = { name: string; sets: { weight: number; reps: number }[] };

// Treino de teste (menos de 1 min) ou repetido: mesmos exercícios com as mesmas
// séries do último registro, salvo há poucas horas. Só olha o histórico em
// cache (sem rede ele pode estar vazio e então só vale a duração)
export const suspiciousSession = (
  durationSeconds: number,
  exercises: Logged[],
  lastTime: ExerciseHistory["lastTime"],
  now: number,
): SessionSuspicion | null => {
  if (durationSeconds < MIN_SECONDS) return "short";

  const done = exercises.filter((item) => item.sets.length > 0);
  const duplicate =
    done.length > 0 &&
    done.every((item) => {
      const last = lastTime[item.name];
      return (
        last !== undefined &&
        now - new Date(last.date).getTime() < DUPLICATE_WINDOW_MS &&
        last.sets.length === item.sets.length &&
        last.sets.every(
          (set, index) =>
            set.weight === item.sets[index].weight &&
            set.reps === item.sets[index].reps,
        )
      );
    });

  return duplicate ? "duplicate" : null;
};
