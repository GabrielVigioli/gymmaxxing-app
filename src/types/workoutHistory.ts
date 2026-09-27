export type WorkoutSet = {
  reps: number;
  weight: number;
  rpe: number;
  rest: number;          
  executionTime: number;  
};

export type WorkoutHistoryExercise = {
  exerciseId: string;
  sets: WorkoutSet[];
};

export type WorkoutHistory = {
  id: string;
  workoutId: string;
  date: string;
  duration: number;
  exercises: WorkoutHistoryExercise[];
};