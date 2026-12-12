// Série que não foi limpa: com ajuda, com um pouco de roubo ou meias reps
export type SetFlag = "assisted" | "cheat" | "partial";

export type SetLog = {
  id: string;
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number | null; // nulo = a pessoa pulou a pergunta de esforço
  completedAt: string;
  // Ausente/nulo = série normal; rascunhos antigos não têm
  flag?: SetFlag | null;
  // Quantas das últimas reps tiveram a marca; nulo = a série toda
  flagReps?: number | null;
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
  // Nulo = treino livre, começado sem um treino montado
  workoutId: string | null;
  startedAt: string;
  finishedAt?: string;
  exercises: ExerciseSession[];
  // Como a pessoa estava no dia (1 = péssimo .. 5 = ótimo) e nota geral do
  // treino; o coach pós-treino usa os dois. Rascunhos antigos não têm
  feeling?: number | null;
  notes?: string;
};
