import { WorkoutHistory } from "@/types/workoutHistory";

export const mockWorkoutHistory: WorkoutHistory[] = [
  {
    id: "workout-001",
    workoutId: "push",
    date: "2026-09-15",
    duration: 58,
    exercises: [
      {
        exerciseId: "bench-press",
        sets: [
  { reps: 8, weight: 60, rpe: 8, rest: 120, executionTime: 32 },
  { reps: 8, weight: 60, rpe: 8.5, rest: 150, executionTime: 35 },
  { reps: 7, weight: 60, rpe: 9, rest: 180, executionTime: 38 },
  { reps: 6, weight: 60, rpe: 9.5, rest: 180, executionTime: 41 },
  ],
      },
      {
        exerciseId: "peck-deck",
        sets: [
  { reps: 8, weight: 60, rpe: 8, rest: 120, executionTime: 32 },
  { reps: 8, weight: 60, rpe: 8.5, rest: 150, executionTime: 35 },
  { reps: 7, weight: 60, rpe: 9, rest: 180, executionTime: 38 },
  { reps: 6, weight: 60, rpe: 9.5, rest: 180, executionTime: 41 },
  ],
      },
    ],
  },
];