import { Sex } from "@/lib/preferences";
import { tr } from "@/i18n";

export const STRENGTH_LEVELS = [
  { name: "Beginner", color: "#a3a3a3" },
  { name: "Novice", color: "#3b82f6" },
  { name: "Intermediate", color: "#22c55e" },
  { name: "Advanced", color: "#a855f7" },
  { name: "Elite", color: "#f97316" },
  { name: "World Class", color: "#ef4444" },
];

export const strengthLevelName = (index: number) =>
  tr().stats.strengthLevels[index] ?? STRENGTH_LEVELS[index]?.name ?? "";

type Thresholds = [number, number, number, number, number];

const standards: Record<string, Record<Sex, Thresholds>> = {
  "Bench Press": {
    male: [0.75, 1.0, 1.5, 2.0, 2.5],
    female: [0.4, 0.6, 0.9, 1.2, 1.5],
  },
  "Barbell Squat": {
    male: [1.0, 1.5, 2.0, 2.5, 3.0],
    female: [0.75, 1.1, 1.5, 1.9, 2.3],
  },
  Deadlift: {
    male: [1.25, 1.75, 2.25, 2.75, 3.25],
    female: [0.9, 1.3, 1.7, 2.1, 2.5],
  },
  "Overhead Press": {
    male: [0.5, 0.75, 1.0, 1.25, 1.5],
    female: [0.3, 0.45, 0.65, 0.85, 1.0],
  },
  "Barbell Row": {
    male: [0.6, 0.9, 1.2, 1.5, 1.8],
    female: [0.4, 0.6, 0.85, 1.1, 1.35],
  },
};

export const STRENGTH_LIFTS = Object.keys(standards);

const MAX_REPS_FOR_ESTIMATE = 12;

export const estimateOneRepMax = (weight: number, reps: number) => {
  if (reps <= 0 || reps > MAX_REPS_FOR_ESTIMATE) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
};

export type StrengthResult = {
  levelIndex: number;
  oneRepMax: number;
  bodyweightRatio: number;
  progressInLevel: number;
  nextLevelWeight: number | null;
};

export const getStrengthLevel = (
  lift: string,
  oneRepMax: number,
  bodyweightKg: number,
  sex: Sex,
): StrengthResult | null => {
  const thresholds = standards[lift]?.[sex];
  if (!thresholds || bodyweightKg <= 0) return null;

  const ratio = oneRepMax / bodyweightKg;
  const reached = thresholds.filter((threshold) => ratio >= threshold).length;
  const nextThreshold = thresholds[reached];
  const levelStart = reached === 0 ? 0 : thresholds[reached - 1];

  return {
    levelIndex: reached,
    oneRepMax,
    bodyweightRatio: ratio,
    progressInLevel:
      nextThreshold !== undefined ?
        Math.min(1, (ratio - levelStart) / (nextThreshold - levelStart))
      : 1,
    nextLevelWeight:
      nextThreshold !== undefined ? nextThreshold * bodyweightKg : null,
  };
};
