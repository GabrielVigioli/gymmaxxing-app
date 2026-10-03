import { exercises as catalog } from "@/data/exercises";
import { WorkoutExercise } from "@/types/workoutExercise";
import { tr } from "@/i18n";

export type PlanGoal = "muscle" | "strength" | "general";
export type PlanExperience = "beginner" | "intermediate" | "advanced";
export type PlanEquipment = "gym" | "dumbbells" | "bodyweight";

export type PlanAnswers = {
  goal: PlanGoal;
  experience: PlanExperience;
  daysPerWeek: number;
  minutesPerSession: number;
  equipment: PlanEquipment;
};

export type PlannedWorkout = {
  name: string;
  muscleGroups: string[];
  exercises: WorkoutExercise[];
};

export const DAYS_RANGE = { min: 2, max: 6 };

// Programas prontos: respostas fixas do questionário, para quem prefere escolher
// um nome a responder perguntas. Nome e descrição ficam em i18n (plan.programs)
export const PROGRAMS = [
  { id: "starter", icon: "🌱", answers: { goal: "general", experience: "beginner", daysPerWeek: 2, minutesPerSession: 45, equipment: "gym" } },
  { id: "fullBody", icon: "💪", answers: { goal: "muscle", experience: "beginner", daysPerWeek: 3, minutesPerSession: 60, equipment: "gym" } },
  { id: "strength", icon: "🏋️", answers: { goal: "strength", experience: "intermediate", daysPerWeek: 3, minutesPerSession: 75, equipment: "gym" } },
  { id: "upperLower", icon: "⚖️", answers: { goal: "muscle", experience: "intermediate", daysPerWeek: 4, minutesPerSession: 60, equipment: "gym" } },
  { id: "ppl", icon: "🔥", answers: { goal: "muscle", experience: "advanced", daysPerWeek: 6, minutesPerSession: 60, equipment: "gym" } },
  { id: "dumbbells", icon: "🏠", answers: { goal: "muscle", experience: "beginner", daysPerWeek: 3, minutesPerSession: 45, equipment: "dumbbells" } },
  { id: "bodyweight", icon: "🤸", answers: { goal: "general", experience: "beginner", daysPerWeek: 3, minutesPerSession: 30, equipment: "bodyweight" } },
] as const satisfies readonly { id: string; icon: string; answers: PlanAnswers }[];

export type ProgramId = (typeof PROGRAMS)[number]["id"];
export const SESSION_MINUTES = [30, 45, 60, 75] as const;

// Movimentos que um dia de treino pode pedir. Cada um tem opções por
// equipamento; a variante escolhe qual opção usar
type Slot =
  | "squat"
  | "hinge"
  | "lunge"
  | "horizontalPush"
  | "verticalPush"
  | "horizontalPull"
  | "verticalPull"
  | "glutes"
  | "hamstringCurl"
  | "quadIsolation"
  | "chestIsolation"
  | "lateralRaise"
  | "rearDelt"
  | "biceps"
  | "triceps"
  | "calves"
  | "abs";

const compoundSlots = new Set<Slot>([
  "squat",
  "hinge",
  "lunge",
  "horizontalPush",
  "verticalPush",
  "horizontalPull",
  "verticalPull",
  "glutes",
]);

// Só nomes do catálogo, assim guias, recuperação e PRs funcionam
const options: Record<Slot, Record<PlanEquipment, string[]>> = {
  squat: {
    gym: ["Barbell Squat", "Leg Press", "Hack Squat"],
    dumbbells: ["Goblet Squat"],
    bodyweight: ["Split Squat", "Walking Lunge"],
  },
  hinge: {
    gym: ["Romanian Deadlift", "Deadlift"],
    dumbbells: ["Dumbbell Romanian Deadlift"],
    bodyweight: ["Single-Leg Romanian Deadlift", "Glute Bridge"],
  },
  lunge: {
    gym: ["Bulgarian Split Squat", "Walking Lunge"],
    dumbbells: ["Bulgarian Split Squat", "Reverse Lunge"],
    bodyweight: ["Bulgarian Split Squat", "Reverse Lunge"],
  },
  horizontalPush: {
    gym: ["Bench Press", "Incline Dumbbell Press", "Machine Chest Press"],
    dumbbells: ["Dumbbell Bench Press", "Incline Dumbbell Press"],
    bodyweight: ["Push Up", "Chest Dip", "Diamond Push Up"],
  },
  verticalPush: {
    gym: ["Overhead Press", "Dumbbell Shoulder Press"],
    dumbbells: ["Dumbbell Shoulder Press", "Arnold Press"],
    bodyweight: [],
  },
  horizontalPull: {
    gym: ["Barbell Row", "Seated Cable Row", "Chest-Supported Row"],
    dumbbells: ["Dumbbell Row"],
    bodyweight: ["Inverted Row"],
  },
  verticalPull: {
    gym: ["Lat Pulldown", "Pull Up"],
    dumbbells: ["Dumbbell Pullover"],
    bodyweight: ["Pull Up", "Chin Up"],
  },
  glutes: {
    gym: ["Hip Thrust", "Hip Thrust Machine"],
    dumbbells: ["Glute Bridge"],
    bodyweight: ["Glute Bridge"],
  },
  hamstringCurl: {
    gym: ["Leg Curl", "Seated Leg Curl"],
    dumbbells: [],
    bodyweight: ["Nordic Curl"],
  },
  quadIsolation: {
    gym: ["Leg Extension"],
    dumbbells: [],
    bodyweight: [],
  },
  chestIsolation: {
    gym: ["Cable Crossover", "Pec Deck"],
    dumbbells: ["Chest Fly"],
    bodyweight: [],
  },
  lateralRaise: {
    gym: ["Lateral Raise", "Cable Lateral Raise"],
    dumbbells: ["Lateral Raise"],
    bodyweight: [],
  },
  rearDelt: {
    gym: ["Face Pull", "Reverse Pec Deck"],
    dumbbells: ["Reverse Fly"],
    bodyweight: [],
  },
  biceps: {
    gym: ["Cable Curl", "Barbell Curl", "Hammer Curl"],
    dumbbells: ["Dumbbell Curl", "Hammer Curl"],
    // Chin up já entra como puxada vertical
    bodyweight: [],
  },
  triceps: {
    gym: ["Tricep Pushdown", "Cable Overhead Tricep Extension"],
    dumbbells: ["Dumbbell Tricep Extension", "Tricep Kickback"],
    bodyweight: ["Tricep Dip", "Bench Dip"],
  },
  calves: {
    gym: ["Calf Raise", "Seated Calf Raise"],
    dumbbells: ["Single-Leg Calf Raise"],
    bodyweight: ["Single-Leg Calf Raise"],
  },
  abs: {
    gym: ["Cable Crunch", "Hanging Leg Raise"],
    dumbbells: ["Crunch", "Leg Raise"],
    bodyweight: ["Plank", "Leg Raise"],
  },
};

// Cada item: [movimento, variante]. A ordem é a prioridade: treinos curtos
// ficam só com os primeiros
type DayTemplate = { name: string; slots: [Slot, number][] };

const fullBodyA: DayTemplate = {
  name: "Full Body A",
  slots: [
    ["squat", 0],
    ["horizontalPush", 0],
    ["horizontalPull", 0],
    ["hinge", 0],
    ["lateralRaise", 0],
    ["biceps", 0],
    ["triceps", 0],
  ],
};
const fullBodyB: DayTemplate = {
  name: "Full Body B",
  slots: [
    ["hinge", 1],
    ["verticalPush", 0],
    ["verticalPull", 0],
    ["lunge", 0],
    ["chestIsolation", 0],
    ["rearDelt", 0],
    ["abs", 0],
  ],
};
const fullBodyC: DayTemplate = {
  name: "Full Body C",
  slots: [
    ["squat", 1],
    ["horizontalPush", 1],
    ["verticalPull", 1],
    ["glutes", 0],
    ["lateralRaise", 1],
    ["triceps", 1],
    ["calves", 0],
  ],
};
const upper = (name: string, variant: number): DayTemplate => ({
  name,
  slots: [
    ["horizontalPush", variant],
    ["horizontalPull", variant],
    ["verticalPush", variant],
    ["verticalPull", variant],
    ["lateralRaise", variant],
    ["biceps", variant],
    ["triceps", variant],
  ],
});
const lower = (name: string, variant: number): DayTemplate => ({
  name,
  slots: [
    ["squat", variant],
    ["hinge", variant],
    ["lunge", variant],
    ["hamstringCurl", variant],
    ["quadIsolation", variant],
    ["calves", variant],
    ["abs", variant],
  ],
});
const push = (name: string, variant: number): DayTemplate => ({
  name,
  slots: [
    ["horizontalPush", variant],
    ["verticalPush", variant],
    ["horizontalPush", variant + 1],
    ["lateralRaise", variant],
    ["chestIsolation", variant],
    ["triceps", variant],
    ["triceps", variant + 1],
  ],
});
const pull = (name: string, variant: number): DayTemplate => ({
  name,
  slots: [
    ["verticalPull", variant],
    ["horizontalPull", variant],
    ["horizontalPull", variant + 1],
    ["rearDelt", variant],
    ["biceps", variant],
    ["biceps", variant + 1],
    ["abs", variant],
  ],
});
const legs = (name: string, variant: number): DayTemplate => ({
  name,
  slots: [
    ["squat", variant],
    ["hinge", variant],
    ["squat", variant + 1],
    ["hamstringCurl", variant],
    ["glutes", variant],
    ["quadIsolation", variant],
    ["calves", variant],
  ],
});

// Divisão por dias na semana: full body até 3, upper/lower com 4,
// push/pull/legs com 5 e 6. Só com peso do corpo há poucos exercícios por
// grupo, então 5 e 6 dias somam full body ao upper/lower
const splitFor = (days: number, equipment: PlanEquipment): DayTemplate[] => {
  if (equipment === "bodyweight" && days >= 5) {
    return [
      upper("Upper A", 0),
      lower("Lower A", 0),
      fullBodyA,
      upper("Upper B", 1),
      lower("Lower B", 1),
      fullBodyB,
    ].slice(0, days);
  }
  if (days <= 2) return [fullBodyA, fullBodyB];
  if (days === 3) return [fullBodyA, fullBodyB, fullBodyC];
  if (days === 4)
    return [upper("Upper A", 0), lower("Lower A", 0), upper("Upper B", 1), lower("Lower B", 1)];
  if (days === 5)
    return [push("Push", 0), pull("Pull", 0), legs("Legs", 0), upper("Upper", 1), lower("Lower", 1)];
  return [
    push("Push A", 0),
    pull("Pull A", 0),
    legs("Legs A", 0),
    push("Push B", 1),
    pull("Pull B", 1),
    legs("Legs B", 1),
  ];
};

const exercisesPerSession = (minutes: number) =>
  minutes <= 30 ? 4
  : minutes <= 45 ? 5
  : minutes <= 60 ? 6
  : 7;

const repsFor = (goal: PlanGoal, compound: boolean) => {
  if (goal === "strength") return compound ? 5 : 10;
  if (goal === "muscle") return compound ? 8 : 12;
  return compound ? 10 : 12;
};

const setsFor = (answers: PlanAnswers, compound: boolean) => {
  if (!compound || answers.experience === "beginner") return 3;
  if (answers.experience === "advanced" || answers.goal === "strength") return 4;
  return 3;
};

const muscleGroupOf = (name: string) =>
  catalog.find((exercise) => exercise.name === name)?.muscleGroup ?? "Other";

// "Upper A" vira "Superior A" em português; o sufixo A/B/C fica igual
const translateDayName = (name: string) => {
  const match = name.match(/^(.*?)( [A-C])?$/);
  const base = match?.[1] ?? name;
  return (tr().plan.days[base] ?? base) + (match?.[2] ?? "");
};

export const generatePlan = (answers: PlanAnswers): PlannedWorkout[] => {
  const limit = exercisesPerSession(answers.minutesPerSession);

  return splitFor(answers.daysPerWeek, answers.equipment).map((day, dayIndex) => {
    const chosen: WorkoutExercise[] = [];

    for (const [slot, variant] of day.slots) {
      if (chosen.length >= limit) break;

      const choices = options[slot][answers.equipment];
      // Pula a opção que já está no dia e tenta a próxima
      const name = choices
        .map((_, offset) => choices[(variant + offset) % choices.length])
        .find((option) => !chosen.some((item) => item.name === option));
      if (!name) continue;

      const compound = compoundSlots.has(slot);
      chosen.push({
        id: `plan-${dayIndex}-${chosen.length}`,
        name,
        muscleGroup: muscleGroupOf(name),
        targetSets: setsFor(answers, compound),
        targetReps: repsFor(answers.goal, compound),
      });
    }

    return {
      name: translateDayName(day.name),
      muscleGroups: [...new Set(chosen.map((exercise) => exercise.muscleGroup))],
      exercises: chosen,
    };
  });
};

// Para conferir em teste que nenhuma opção saiu do catálogo
export const allPlanExerciseNames = () =>
  [...new Set(Object.values(options).flatMap((byEquipment) => Object.values(byEquipment).flat()))];
