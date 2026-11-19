export type SetLog = {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number | null; // nulo = a pessoa pulou a pergunta de esforço
  completedAt: string;
};

export type ExerciseSession = {
  id: string;
  exerciseId: string;      // referência ao workout_exercise original ("" = adicionado no meio do treino)
  name: string;
  muscleGroup: string;
  targetSets: number;
  targetReps: number;
  targetWeight?: number;
  // Descanso escolhido no treino; treinos salvos antes não têm
  restSeconds?: number;
  sets: SetLog[];           // séries já completadas nessa sessão
  // Séries de aquecimento: ficam só no treino em andamento, não entram no
  // volume, nos recordes nem na progressão e não são enviadas ao banco
  warmups?: SetLog[];
  // Quantas séries de aquecimento o usuário abriu (feitas ou pendentes)
  warmupSlots?: number;
  // Nota livre do exercício neste treino; rascunhos antigos não têm
  notes?: string;
};

export type WorkoutSession = {
  id: string;
  workoutId: string;
  startedAt: string;
  finishedAt?: string;
  exercises: ExerciseSession[];
};
