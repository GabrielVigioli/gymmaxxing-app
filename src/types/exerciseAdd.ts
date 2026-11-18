import type { MuscleGroup } from "@/data/muscleGroups";

// bodyweight = exercício com o peso do corpo; o peso salvo é só a carga extra
export type Equipment =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "cable"
  | "kettlebell"
  | "band"
  | "bodyweight"
  | "other";

export type ExerciseAdd = {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: Equipment;
  // Outros músculos que o exercício trabalha, de 0 a 1 (o principal vale 1)
  secondary?: Partial<Record<MuscleGroup, number>>;
  // Criado pelo usuário (tabela custom_exercises)
  custom?: boolean;
};
