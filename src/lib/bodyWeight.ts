import { supabase } from "@/lib/supabase";

import { getCurrentUser } from "@/lib/currentUser";
export type BodyWeightEntry = {
  id: string;
  date: string; // AAAA-MM-DD
  weightKg: number;
};

// Data local do celular (não UTC), para o registro cair no dia certo
export const todayKey = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

// Do mais antigo ao mais novo
export async function fetchBodyWeights(): Promise<BodyWeightEntry[] | null> {
  const { data, error } = await supabase
    .from("body_weights")
    .select("id, measured_on, weight_kg")
    .order("measured_on");

  if (error) {
    console.log("Erro ao buscar peso corporal:", error);
    return null;
  }

  return data.map((row) => ({
    id: row.id,
    date: row.measured_on,
    weightKg: row.weight_kg,
  }));
}

// Um valor por dia: registrar de novo no mesmo dia substitui. O perfil
// guarda o peso mais recente, usado nos níveis de força.
export async function logBodyWeight(weightKg: number, date = todayKey()) {
  const user = await getCurrentUser();
  if (!user) return false;

  const { error } = await supabase
    .from("body_weights")
    .upsert(
      { user_id: user.id, weight_kg: weightKg, measured_on: date },
      { onConflict: "user_id,measured_on" },
    );

  if (error) {
    console.log("Erro ao salvar peso corporal:", error);
    return false;
  }

  await setProfileWeight(weightKg);
  // Import tardio: reminders importa este módulo (evita ciclo)
  import("@/lib/reminders")
    .then((m) => m.refreshBodyReminders())
    .catch(() => {});
  return true;
}

// O perfil guarda o peso mais recente (níveis de força usam ele)
export async function setProfileWeight(weightKg: number) {
  const user = await getCurrentUser();
  if (!user) return;

  const { error } = await supabase
    .from("profiles")
    .upsert(
      { user_id: user.id, weight_kg: weightKg },
      { onConflict: "user_id" },
    );

  if (error) {
    console.log("Erro ao atualizar peso do perfil:", error);
  }
}

export async function deleteBodyWeight(id: string) {
  const { error } = await supabase.from("body_weights").delete().eq("id", id);

  if (error) {
    console.log("Erro ao apagar peso corporal:", error);
    return false;
  }
  return true;
}
