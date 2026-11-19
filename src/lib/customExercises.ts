import { useCallback, useEffect, useState } from "react";
import { registerBodyweight } from "@/data/exercises";
import { cached } from "@/lib/cache";
import { supabase } from "@/lib/supabase";
import { Tables } from "@/types/database.types";
import { Equipment, ExerciseAdd } from "@/types/exerciseAdd";

const toExercise = (row: Tables<"custom_exercises">): ExerciseAdd => ({
  id: row.id,
  name: row.name,
  muscleGroup: row.muscle_group,
  equipment: row.equipment as Equipment,
  custom: true,
});

// Os de peso do corpo passam a contar em isBodyweight no app inteiro
const remember = (list: ExerciseAdd[]) => {
  registerBodyweight(
    list.filter((e) => e.equipment === "bodyweight").map((e) => e.name),
  );
  return list;
};

// RLS devolve só os do usuário. Erro (ex.: sem rede) vira lista vazia: o catálogo continua
export async function fetchCustomExercises(): Promise<ExerciseAdd[]> {
  const { data, error } = await supabase
    .from("custom_exercises")
    .select("*")
    .order("name");

  if (error) {
    console.log("Erro ao buscar exercícios personalizados:", error);
    return [];
  }
  return remember(data.map(toExercise));
}

// Na abertura do app (Home): registra os de peso do corpo para o resto do app
// (detalhe, progresso, exportar) mostrar "BW". Com cache, vale sem internet
export async function preloadCustomExercises(userId: string) {
  try {
    const { data } = await cached(userId, "custom-exercises", async () => {
      const { data, error } = await supabase.from("custom_exercises").select("*");
      if (error) throw error;
      return data.map(toExercise);
    });
    remember(data);
  } catch {
    // Sem rede e sem cache: só o catálogo conta
  }
}

export type CreateCustomResult =
  | { exercise: ExerciseAdd }
  | { error: "duplicate" | "failed" };

export async function createCustomExercise(input: {
  name: string;
  muscleGroup: string;
  equipment: Equipment;
}): Promise<CreateCustomResult> {
  const { data, error } = await supabase
    .from("custom_exercises")
    .insert({
      name: input.name.trim(),
      muscle_group: input.muscleGroup,
      equipment: input.equipment,
    })
    .select()
    .single();

  if (error) {
    console.log("Erro ao criar exercício personalizado:", error);
    // 23505: já existe um com esse nome (índice único sem maiúsculas)
    return { error: error.code === "23505" ? "duplicate" : "failed" };
  }
  return { exercise: remember([toExercise(data)])[0] };
}

// Carrega uma vez por tela
export function useCustomExercises() {
  const [list, setList] = useState<ExerciseAdd[]>([]);

  useEffect(() => {
    let active = true;
    fetchCustomExercises().then((loaded) => {
      if (active) setList(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const add = useCallback(
    (exercise: ExerciseAdd) => setList((prev) => [...prev, exercise]),
    [],
  );

  return [list, add] as const;
}
