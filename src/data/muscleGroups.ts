import type { Slug } from "react-native-body-highlighter";

export type MuscleGroup =
  | "Chest"
  | "Lats"
  | "Traps"
  | "Lower Back"
  | "Shoulders"
  | "Biceps"
  | "Triceps"
  | "Forearms"
  | "Quads"
  | "Hamstrings"
  | "Glutes"
  | "Adductors"
  | "Calves"
  | "Abs";

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "Chest",
  "Lats",
  "Traps",
  "Lower Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Forearms",
  "Quads",
  "Hamstrings",
  "Glutes",
  "Adductors",
  "Calves",
  "Abs",
];

export const groupToSlugs: Record<string, Slug[]> = {
  Chest: ["chest"],
  Lats: ["upper-back"],
  Traps: ["trapezius"],
  "Lower Back": ["lower-back"],
  Shoulders: ["deltoids"],
  Biceps: ["biceps"],
  Triceps: ["triceps"],
  Forearms: ["forearm"],
  Quads: ["quadriceps"],
  Hamstrings: ["hamstring"],
  Glutes: ["gluteal"],
  Adductors: ["adductors"],
  Calves: ["calves", "tibialis"],
  Abs: ["abs", "obliques"],
  Back: ["upper-back", "trapezius", "lower-back"],
  Legs: ["quadriceps", "hamstring", "gluteal", "calves", "adductors"],
};

export const slugToGroup = (slug: Slug) =>
  MUSCLE_GROUPS.find((group) => groupToSlugs[group].includes(slug));
