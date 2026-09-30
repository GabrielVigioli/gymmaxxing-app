import { PastSet } from "@/lib/exerciseHistory";
import { KG_PER_LB, UnitSystem, formatWeight } from "@/utils/units";

export type SuggestionKind = "increase" | "repeat" | "reps";

export type Suggestion = {
  kind: SuggestionKind;
  weight: number; // kg
  reps: number;
  reason: string;
};

// Até RPE 8 ainda sobravam ~2 reps: dá para subir a carga
const MAX_RPE_TO_INCREASE = 8;
const INCREASE_PERCENT = 0.05;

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

const joinReps = (sets: PastSet[]) => sets.map((set) => set.reps).join(", ");

// Progressão dupla: bateu as reps em todas as séries sem ir ao limite, sobe a
// carga; senão, repete a carga até bater. Olha só as séries com a carga mais
// alta da última vez, para aquecimento não contar.
export const suggestProgression = (
  lastSets: PastSet[] | undefined,
  targetReps: number,
  unitSystem: UnitSystem,
): Suggestion | null => {
  if (!lastSets || lastSets.length === 0 || targetReps <= 0) return null;

  const topWeight = Math.max(...lastSets.map((set) => set.weight));
  const working = lastSets.filter((set) => set.weight === topWeight);
  const hitAll = working.every((set) => set.reps >= targetReps);
  const hardestRpe = Math.max(...working.map((set) => set.rpe));

  if (topWeight <= 0) {
    const bestReps = Math.max(...working.map((set) => set.reps));
    return hitAll ?
        {
          kind: "reps",
          weight: 0,
          reps: bestReps + 1,
          reason: `Best set last time was ${bestReps} reps. Go for one more.`,
        }
      : {
          kind: "reps",
          weight: 0,
          reps: targetReps,
          reason: `Last time: ${joinReps(working)} reps. Aim for ${targetReps} on every set.`,
        };
  }

  const last = formatWeight(topWeight, unitSystem);

  if (!hitAll) {
    return {
      kind: "reps",
      weight: topWeight,
      reps: targetReps,
      reason: `Last time: ${joinReps(working)} reps at ${last}. Stay here until every set hits ${targetReps}.`,
    };
  }

  if (hardestRpe > MAX_RPE_TO_INCREASE) {
    return {
      kind: "repeat",
      weight: topWeight,
      reps: targetReps,
      reason: `You hit every set at ${last}, but it was hard (RPE ${hardestRpe}). Repeat it and make it feel easier.`,
    };
  }

  const increment = weightIncrement(topWeight, unitSystem);
  return {
    kind: "increase",
    weight: topWeight + increment,
    reps: targetReps,
    reason: `You hit ${targetReps}+ reps on every set at ${last} (RPE ${hardestRpe} or less). Add ${formatWeight(increment, unitSystem)}.`,
  };
};
