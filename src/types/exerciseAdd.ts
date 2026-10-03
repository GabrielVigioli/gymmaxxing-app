import type { MuscleGroup } from "@/data/muscleGroups";

export type ExerciseAdd = {
  id: string;
  name: string;
  muscleGroup: string;
  // Outros músculos que o exercício trabalha, de 0 a 1 (o principal vale 1)
  secondary?: Partial<Record<MuscleGroup, number>>;
};
