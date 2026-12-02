import { isBodyweight } from "@/data/exercises";
import { SetFlag } from "@/types/workoutSession";
import { UnitSystem, fromDisplayWeight, toDisplayWeight } from "@/utils/units";

// Estado da edição de um treino já feito. Carga e reps ficam como texto do
// campo, na unidade do usuário; a conversão para kg só acontece ao salvar.
export type EditSet = {
  key: string;
  isWarmup: boolean;
  weight: string;
  reps: string;
  rpe: number | null;
  flag: SetFlag | null;
  // Últimas reps com a marca; nulo = a série toda
  flagReps: number | null;
  // Nulo em série criada na edição: o banco usa o fim do treino
  completedAt: string | null;
  // kg salvo e o texto que ele gerou: se o campo não mudou, o kg original
  // volta intacto (em lbs o arredondamento mudaria a carga sem querer)
  savedKg: number | null;
  initialWeight: string;
};

export type EditExercise = {
  key: string;
  workoutExerciseId: string | null;
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight: number | null;
  notes: string;
  sets: EditSet[];
};

// Mesmo formato de p_exercises em save_workout_session / update_workout_session
export type SessionExercisePayload = {
  workout_exercise_id: string | null;
  name: string;
  muscle_group: string;
  target_sets: number;
  target_reps: number;
  target_weight: number | null;
  notes: string | null;
  sets: {
    set_number: number;
    weight: number;
    reps: number;
    rpe: number | null;
    completed_at: string | null;
    is_warmup: boolean;
    flag: SetFlag | null;
    flag_reps: number | null;
  }[];
};

// Série salva vira linha editável
export const toEditSet = (
  set: {
    id: string;
    weight: number;
    reps: number;
    rpe: number | null;
    flag?: SetFlag | null;
    flagReps?: number | null;
    completedAt: string | null;
    isWarmup: boolean;
  },
  system: UnitSystem,
): EditSet => {
  // Sem carga fica vazio: o campo mostra o placeholder ("BW" no peso do corpo)
  const weight = set.weight > 0 ? String(toDisplayWeight(set.weight, system)) : "";
  return {
    key: set.id,
    isWarmup: set.isWarmup,
    weight,
    reps: String(set.reps),
    rpe: set.isWarmup ? null : set.rpe,
    flag: set.isWarmup ? null : (set.flag ?? null),
    flagReps: set.isWarmup || !set.flag ? null : (set.flagReps ?? null),
    completedAt: set.completedAt,
    savedKg: set.weight,
    initialWeight: weight,
  };
};

const toKg = (set: EditSet, system: UnitSystem, bodyweight: boolean) => {
  if (set.savedKg !== null && set.weight === set.initialWeight) {
    return set.savedKg;
  }
  const value = Number(set.weight.replace(",", "."));
  if (Number.isFinite(value) && value > 0) return fromDisplayWeight(value, system);
  // Campo vazio vale 0 só no peso do corpo; nos outros mantém a carga salva,
  // para um campo apagado sem querer não virar 0 kg
  return bodyweight ? 0 : (set.savedKg ?? 0);
};

// Monta o p_exercises: séries sem reps somem, aquecimento e trabalho são
// renumerados (cada um a partir de 1), aquecimento vai primeiro e sem RPE,
// nota vazia vira nulo. Exercício sem nenhuma série continua (fica "Pulado").
export const toUpdatePayload = (
  exercises: EditExercise[],
  system: UnitSystem,
): SessionExercisePayload[] =>
  exercises.map((exercise) => {
    const valid = exercise.sets.filter((set) => {
      const reps = Number(set.reps);
      return Number.isInteger(reps) && reps > 0;
    });
    const toPayload = (set: EditSet, index: number) => ({
      set_number: index + 1,
      weight: toKg(set, system, isBodyweight(exercise.name)),
      reps: Number(set.reps),
      rpe: set.isWarmup ? null : set.rpe,
      completed_at: set.completedAt,
      is_warmup: set.isWarmup,
      flag: set.isWarmup ? null : set.flag,
      // Reps editadas para menos que a contagem: vira a série toda (nulo)
      flag_reps:
        set.isWarmup || !set.flag || set.flagReps === null ? null
        : set.flagReps < Number(set.reps) ? set.flagReps
        : null,
    });

    return {
      workout_exercise_id: exercise.workoutExerciseId,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      target_sets: exercise.targetSets,
      target_reps: exercise.targetReps,
      target_weight: exercise.targetWeight,
      notes: exercise.notes.trim() || null,
      sets: [
        ...valid.filter((set) => set.isWarmup).map(toPayload),
        ...valid.filter((set) => !set.isWarmup).map(toPayload),
      ],
    };
  });
