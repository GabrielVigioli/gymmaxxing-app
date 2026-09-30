export type WorkoutExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
  // Descanso escolhido; sem valor usa o padrão do exercício
  restSeconds?: number;
};
