import { Workout } from "@/types/workout";

export const mockWorkouts: Workout[] = [
  {
    id: "push",
    name: "Push",
    muscleGroups: ["Chest", "Shoulders", "Triceps"],
    estimatedTime: 45,

    exercises: [
      {
        id: "bench-press",
        name: "Bench Press",
        targetSets: 4,
        targetReps: 8,
      },
      {
        id: "incline-press",
        name: "Incline Dumbbell Press",
        targetSets: 3,
        targetReps: 10,
      },
      {
        id: "lateral-raise",
        name: "Lateral Raise",
        targetSets: 3,
        targetReps: 12,
      },
    ],
  },

  {
    id: "pull",
    name: "Pull",
    muscleGroups: ["Back", "Biceps"],
    estimatedTime: 45,

    exercises: [
      {
        id: "lat-pulldown",
        name: "Lat Pulldown",
        targetSets: 4,
        targetReps: 10,
      },
      {
        id: "barbell-row",
        name: "Barbell Row",
        targetSets: 3,
        targetReps: 8,
      },
    ],
  },
];