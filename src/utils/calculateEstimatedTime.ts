import { WorkoutExercise } from "@/types/workoutExercise";
import { getRestSeconds } from "@/utils/restTime";

const SECONDS_PER_REP = 3;
// Pegar a carga, ajustar o aparelho e respirar antes de cada série
const SET_SETUP_SECONDS = 15;
// Ir até o próximo aparelho e montar a carga, além do descanso
const EXERCISE_CHANGE_SECONDS = 30;

export function calculateEstimateTime(
  exercises: Pick<
    WorkoutExercise,
    "name" | "targetSets" | "targetReps" | "restSeconds"
  >[],
) {
  const planned = exercises.filter((exercise) => exercise.targetSets > 0);
  if (planned.length === 0) return 0;

  const workSeconds = planned.reduce(
    (acc, exercise) =>
      acc +
      exercise.targetSets *
        (Math.max(0, exercise.targetReps) * SECONDS_PER_REP +
          SET_SETUP_SECONDS),
    0,
  );
  // Descansa depois de toda série (o descanso de cada exercício), menos a
  // última do treino
  const restSeconds =
    planned.reduce(
      (acc, exercise) => acc + exercise.targetSets * getRestSeconds(exercise),
      0,
    ) - getRestSeconds(planned[planned.length - 1]);
  const changeSeconds = (planned.length - 1) * EXERCISE_CHANGE_SECONDS;

  return Math.ceil((workSeconds + restSeconds + changeSeconds) / 60);
}
