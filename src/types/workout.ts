import { WorkoutExercise } from "./workoutExercise";

export type Workout = {
  id: string;
  name: string;
  // Derivado dos exercícios (exibição)
  muscleGroups: string[];
  // Foco escolhido pelo usuário (coluna muscle_groups)
  focusMuscles: string[];
  estimatedTime: number;
  exercises: WorkoutExercise[];
};