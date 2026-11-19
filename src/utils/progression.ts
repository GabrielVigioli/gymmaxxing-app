import { PastSet } from "@/lib/exerciseHistory";
import { KG_PER_LB, UnitSystem, formatWeight } from "@/utils/units";
import { tr } from "@/i18n";

export type SuggestionKind = "increase" | "repeat" | "reps" | "deload";

export type Suggestion = {
  kind: SuggestionKind;
  weight: number; // kg
  reps: number;
  reason: string;
};

// Até RPE 8 ainda sobravam ~2 reps: dá para subir a carga
const MAX_RPE_TO_INCREASE = 8;
const INCREASE_PERCENT = 0.05;
// Duas sessões seguidas no limite (ou sem bater as reps) pedem descarga
const DELOAD_RPE = 9.5;
const DELOAD_PERCENT = 0.1;

// ~5% arredondado para um passo que existe na academia, no mínimo um passo
export const weightIncrement = (weightKg: number, unitSystem: UnitSystem) => {
  if (unitSystem === "imperial") {
    // Halteres e pares de anilhas sobem de 5 em 5 lbs
    const lbs = weightKg / KG_PER_LB;
    const step = 5;
    const increment = Math.max(
      step,
      Math.round((lbs * INCREASE_PERCENT) / step) * step,
    );
    return increment * KG_PER_LB;
  }

  const step = weightKg < 20 ? 1 : 2.5;
  return Math.max(
    step,
    Math.round((weightKg * INCREASE_PERCENT) / step) * step,
  );
};

// ~10% a menos, arredondado para um passo real e sempre abaixo da carga atual
const deloadWeight = (weightKg: number, unitSystem: UnitSystem) => {
  const step =
    unitSystem === "imperial" ? 5 * KG_PER_LB
    : weightKg < 20 ? 1
    : 2.5;
  const target = Math.round((weightKg * (1 - DELOAD_PERCENT)) / step) * step;
  return Math.max(step, Math.min(target, weightKg - step));
};

// Sessão no limite: mesma carga e esforço máximo, ou reps não batidas
const strained = (sets: PastSet[], targetReps: number) => {
  const topWeight = Math.max(...sets.map((set) => set.weight));
  const working = sets.filter((set) => set.weight === topWeight);
  const rpes = working.flatMap((set) => (set.rpe === null ? [] : [set.rpe]));
  return {
    topWeight,
    hard: rpes.length > 0 && Math.max(...rpes) >= DELOAD_RPE,
    missed: working.some((set) => set.reps < targetReps),
  };
};

const joinReps = (sets: PastSet[]) => sets.map((set) => set.reps).join(", ");

// Progressão dupla: bateu as reps em todas as séries sem ir ao limite, sobe a
// carga; senão, repete a carga até bater. Olha só as séries com a carga mais
// alta da última vez, para aquecimento não contar.
export const suggestProgression = (
  lastSets: PastSet[] | undefined,
  targetReps: number,
  unitSystem: UnitSystem,
  // Sessão anterior à última, para detectar dois treinos seguidos no limite
  priorSets?: PastSet[],
): Suggestion | null => {
  if (!lastSets || lastSets.length === 0 || targetReps <= 0) return null;

  const text = tr().stats.suggestion;

  const topWeight = Math.max(...lastSets.map((set) => set.weight));
  const working = lastSets.filter((set) => set.weight === topWeight);
  const hitAll = working.every((set) => set.reps >= targetReps);
  // Séries sem RPE (a pessoa pulou a pergunta) não entram na conta
  const rated = working.flatMap((set) => (set.rpe === null ? [] : [set.rpe]));
  const hardestRpe = rated.length > 0 ? Math.max(...rated) : null;

  if (topWeight <= 0) {
    const bestReps = Math.max(...working.map((set) => set.reps));
    return hitAll ?
        {
          kind: "reps",
          weight: 0,
          reps: bestReps + 1,
          reason: text.bodyweightMore(bestReps),
        }
      : {
          kind: "reps",
          weight: 0,
          reps: targetReps,
          reason: text.bodyweightTarget(joinReps(working), targetReps),
        };
  }

  const last = formatWeight(topWeight, unitSystem);

  if (priorSets && priorSets.length > 0) {
    const now = strained(lastSets, targetReps);
    const before = strained(priorSets, targetReps);
    if (
      now.topWeight === before.topWeight &&
      ((now.hard && before.hard) || (now.missed && before.missed))
    ) {
      const lighter = deloadWeight(topWeight, unitSystem);
      return {
        kind: "deload",
        weight: lighter,
        reps: targetReps,
        reason: text.deload(last, formatWeight(lighter, unitSystem)),
      };
    }
  }

  if (!hitAll) {
    return {
      kind: "reps",
      weight: topWeight,
      reps: targetReps,
      reason: text.stayUntil(joinReps(working), last, targetReps),
    };
  }

  if (hardestRpe !== null && hardestRpe > MAX_RPE_TO_INCREASE) {
    return {
      kind: "repeat",
      weight: topWeight,
      reps: targetReps,
      reason: text.repeatHard(last, hardestRpe),
    };
  }

  const increment = weightIncrement(topWeight, unitSystem);
  return {
    kind: "increase",
    weight: topWeight + increment,
    reps: targetReps,
    reason:
      hardestRpe === null ?
        text.increaseNoRpe(targetReps, last, formatWeight(increment, unitSystem))
      : text.increase(
          targetReps,
          last,
          hardestRpe,
          formatWeight(increment, unitSystem),
        ),
  };
};
