import { WorkoutExercise } from "./workoutExercise";

export type Workout = {
  id: string;
  name: string;
  muscleGroups: string[];
  estimatedTime: number;
  exercises: WorkoutExercise[];
};