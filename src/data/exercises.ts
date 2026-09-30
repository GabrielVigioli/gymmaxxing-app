import { ExerciseAdd } from "@/types/exerciseAdd";

export const exercises: ExerciseAdd[] = [
  // Chest
  { id: "bench-press", name: "Bench Press", muscleGroup: "Chest" },
  { id: "incline-bench-press", name: "Incline Bench Press", muscleGroup: "Chest" },
  { id: "decline-bench-press", name: "Decline Bench Press", muscleGroup: "Chest" },
  { id: "dumbbell-bench-press", name: "Dumbbell Bench Press", muscleGroup: "Chest" },
  { id: "incline-dumbbell-press", name: "Incline Dumbbell Press", muscleGroup: "Chest" },
  { id: "chest-fly", name: "Chest Fly", muscleGroup: "Chest" },
  { id: "cable-crossover", name: "Cable Crossover", muscleGroup: "Chest" },
  { id: "push-up", name: "Push Up", muscleGroup: "Chest" },
  { id: "machine-chest-press", name: "Machine Chest Press", muscleGroup: "Chest" },
  { id: "pec-deck", name: "Pec Deck", muscleGroup: "Chest" },
  { id: "chest-dip", name: "Chest Dip", muscleGroup: "Chest" },

  // Lats
  { id: "pull-up", name: "Pull Up", muscleGroup: "Lats" },
  { id: "chin-up", name: "Chin Up", muscleGroup: "Lats" },
  { id: "lat-pulldown", name: "Lat Pulldown", muscleGroup: "Lats" },
  { id: "single-arm-lat-pulldown", name: "Single-Arm Lat Pulldown", muscleGroup: "Lats" },
  { id: "straight-arm-pulldown", name: "Straight-Arm Pulldown", muscleGroup: "Lats" },
  { id: "dumbbell-pullover", name: "Dumbbell Pullover", muscleGroup: "Lats" },
  { id: "barbell-row", name: "Barbell Row", muscleGroup: "Lats" },
  { id: "dumbbell-row", name: "Dumbbell Row", muscleGroup: "Lats" },
  { id: "seated-cable-row", name: "Seated Cable Row", muscleGroup: "Lats" },
  { id: "t-bar-row", name: "T-Bar Row", muscleGroup: "Lats" },
  { id: "machine-row", name: "Machine Row", muscleGroup: "Lats" },

  // Traps
  { id: "barbell-shrug", name: "Barbell Shrug", muscleGroup: "Traps" },
  { id: "dumbbell-shrug", name: "Dumbbell Shrug", muscleGroup: "Traps" },
  { id: "farmers-walk", name: "Farmer's Walk", muscleGroup: "Traps" },
  { id: "rack-pull", name: "Rack Pull", muscleGroup: "Traps" },

  // Lower Back
  { id: "deadlift", name: "Deadlift", muscleGroup: "Lower Back" },
  { id: "back-extension", name: "Back Extension", muscleGroup: "Lower Back" },
  { id: "superman", name: "Superman", muscleGroup: "Lower Back" },
  { id: "reverse-hyperextension", name: "Reverse Hyperextension", muscleGroup: "Lower Back" },

  // Shoulders
  { id: "overhead-press", name: "Overhead Press", muscleGroup: "Shoulders" },
  { id: "dumbbell-shoulder-press", name: "Dumbbell Shoulder Press", muscleGroup: "Shoulders" },
  { id: "arnold-press", name: "Arnold Press", muscleGroup: "Shoulders" },
  { id: "machine-shoulder-press", name: "Machine Shoulder Press", muscleGroup: "Shoulders" },
  { id: "lateral-raise", name: "Lateral Raise", muscleGroup: "Shoulders" },
  { id: "cable-lateral-raise", name: "Cable Lateral Raise", muscleGroup: "Shoulders" },
  { id: "front-raise", name: "Front Raise", muscleGroup: "Shoulders" },
  { id: "reverse-fly", name: "Reverse Fly", muscleGroup: "Shoulders" },
  { id: "face-pull", name: "Face Pull", muscleGroup: "Shoulders" },
  { id: "upright-row", name: "Upright Row", muscleGroup: "Shoulders" },

  // Biceps
  { id: "barbell-curl", name: "Barbell Curl", muscleGroup: "Biceps" },
  { id: "ez-bar-curl", name: "EZ-Bar Curl", muscleGroup: "Biceps" },
  { id: "dumbbell-curl", name: "Dumbbell Curl", muscleGroup: "Biceps" },
  { id: "hammer-curl", name: "Hammer Curl", muscleGroup: "Biceps" },
  { id: "incline-dumbbell-curl", name: "Incline Dumbbell Curl", muscleGroup: "Biceps" },
  { id: "preacher-curl", name: "Preacher Curl", muscleGroup: "Biceps" },
  { id: "scott-curl", name: "Scott Curl", muscleGroup: "Biceps" },
  { id: "cable-curl", name: "Cable Curl", muscleGroup: "Biceps" },
  { id: "concentration-curl", name: "Concentration Curl", muscleGroup: "Biceps" },

  // Triceps
  { id: "tricep-pushdown", name: "Tricep Pushdown", muscleGroup: "Triceps" },
  { id: "rope-pushdown", name: "Rope Pushdown", muscleGroup: "Triceps" },
  { id: "overhead-tricep-extension", name: "Overhead Tricep Extension", muscleGroup: "Triceps" },
  { id: "skull-crusher", name: "Skull Crusher", muscleGroup: "Triceps" },
  { id: "close-grip-bench-press", name: "Close-Grip Bench Press", muscleGroup: "Triceps" },
  { id: "dumbbell-tricep-extension", name: "Dumbbell Tricep Extension", muscleGroup: "Triceps" },
  { id: "tricep-dip", name: "Tricep Dip", muscleGroup: "Triceps" },

  // Forearms
  { id: "wrist-curl", name: "Wrist Curl", muscleGroup: "Forearms" },
  { id: "reverse-wrist-curl", name: "Reverse Wrist Curl", muscleGroup: "Forearms" },
  { id: "reverse-curl", name: "Reverse Curl", muscleGroup: "Forearms" },
  { id: "wrist-roller", name: "Wrist Roller", muscleGroup: "Forearms" },
  { id: "plate-pinch", name: "Plate Pinch", muscleGroup: "Forearms" },
  { id: "dead-hang", name: "Dead Hang", muscleGroup: "Forearms" },

  // Quads
  { id: "barbell-squat", name: "Barbell Squat", muscleGroup: "Quads" },
  { id: "front-squat", name: "Front Squat", muscleGroup: "Quads" },
  { id: "goblet-squat", name: "Goblet Squat", muscleGroup: "Quads" },
  { id: "leg-press", name: "Leg Press", muscleGroup: "Quads" },
  { id: "hack-squat", name: "Hack Squat", muscleGroup: "Quads" },
  { id: "leg-extension", name: "Leg Extension", muscleGroup: "Quads" },
  { id: "walking-lunge", name: "Walking Lunge", muscleGroup: "Quads" },

  // Hamstrings
  { id: "romanian-deadlift", name: "Romanian Deadlift", muscleGroup: "Hamstrings" },
  { id: "stiff-leg-deadlift", name: "Stiff-Leg Deadlift", muscleGroup: "Hamstrings" },
  { id: "leg-curl", name: "Leg Curl", muscleGroup: "Hamstrings" },
  { id: "seated-leg-curl", name: "Seated Leg Curl", muscleGroup: "Hamstrings" },
  { id: "good-morning", name: "Good Morning", muscleGroup: "Hamstrings" },
  { id: "nordic-curl", name: "Nordic Curl", muscleGroup: "Hamstrings" },

  // Glutes
  { id: "hip-thrust", name: "Hip Thrust", muscleGroup: "Glutes" },
  { id: "glute-bridge", name: "Glute Bridge", muscleGroup: "Glutes" },
  { id: "bulgarian-split-squat", name: "Bulgarian Split Squat", muscleGroup: "Glutes" },
  { id: "cable-kickback", name: "Cable Kickback", muscleGroup: "Glutes" },
  { id: "hip-abduction", name: "Hip Abduction", muscleGroup: "Glutes" },
  { id: "cable-hip-abduction", name: "Cable Hip Abduction", muscleGroup: "Glutes" },
  { id: "banded-lateral-walk", name: "Banded Lateral Walk", muscleGroup: "Glutes" },
  { id: "side-lying-leg-raise", name: "Side-Lying Leg Raise", muscleGroup: "Glutes" },

  // Adductors
  { id: "hip-adduction", name: "Hip Adduction", muscleGroup: "Adductors" },
  { id: "cable-hip-adduction", name: "Cable Hip Adduction", muscleGroup: "Adductors" },
  { id: "sumo-squat", name: "Sumo Squat", muscleGroup: "Adductors" },
  { id: "copenhagen-plank", name: "Copenhagen Plank", muscleGroup: "Adductors" },

  // Calves
  { id: "calf-raise", name: "Calf Raise", muscleGroup: "Calves" },
  { id: "seated-calf-raise", name: "Seated Calf Raise", muscleGroup: "Calves" },
  { id: "leg-press-calf-raise", name: "Leg Press Calf Raise", muscleGroup: "Calves" },

  // Abs
  { id: "crunch", name: "Crunch", muscleGroup: "Abs" },
  { id: "cable-crunch", name: "Cable Crunch", muscleGroup: "Abs" },
  { id: "leg-raise", name: "Leg Raise", muscleGroup: "Abs" },
  { id: "hanging-leg-raise", name: "Hanging Leg Raise", muscleGroup: "Abs" },
  { id: "roman-chair-leg-raise", name: "Roman Chair Leg Raise", muscleGroup: "Abs" },
  { id: "plank", name: "Plank", muscleGroup: "Abs" },
  { id: "ab-wheel-rollout", name: "Ab Wheel Rollout", muscleGroup: "Abs" },
  { id: "russian-twist", name: "Russian Twist", muscleGroup: "Abs" },
  { id: "bicycle-crunch", name: "Bicycle Crunch", muscleGroup: "Abs" },
];
