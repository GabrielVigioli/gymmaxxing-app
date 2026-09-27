import { WorkoutExercise } from "@/types/workoutExercise";

export function calculateEstimateTime(exercisesAdded: WorkoutExercise[]){
   const totalReps = exercisesAdded.reduce((acc, exercise) => {
        return acc + exercise.targetReps;
      }, 0);
  
      const totalSets = exercisesAdded.reduce((acc, exercise) => {
        return acc + exercise.targetSets;
      }, 0);
  
      const timeEstimate = Math.ceil((totalReps * 2.5 + totalSets * 90) / 60);

      return timeEstimate
}