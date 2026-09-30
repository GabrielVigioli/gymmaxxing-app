import { WorkoutExercise } from "@/types/workoutExercise";

const SECONDS_PER_REP = 3;
const REST_SECONDS = 90;

export function calculateEstimateTime(exercisesAdded: WorkoutExercise[]) {
  // Cada série = tempo das reps + descanso depois dela
  const totalSeconds = exercisesAdded.reduce(
    (acc, exercise) =>
      acc +
      exercise.targetSets * (exercise.targetReps * SECONDS_PER_REP + REST_SECONDS),
    0,
  );

  return Math.ceil(totalSeconds / 60);
}
