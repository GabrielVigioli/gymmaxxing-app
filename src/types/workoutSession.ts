export type SetLog = {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number;
  completedAt: string;
};

export type ExerciseSession = {
  id: string;
  exerciseId: string;      // referência ao workout_exercise original
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
  sets: SetLog[];           // séries já completadas nessa sessão
};

export type WorkoutSession = {
  id: string;
  workoutId: string;
  startedAt: string;
  finishedAt?: string;
  exercises: ExerciseSession[];
};
