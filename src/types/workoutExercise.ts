export type WorkoutExercise = {
  id: string;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
};