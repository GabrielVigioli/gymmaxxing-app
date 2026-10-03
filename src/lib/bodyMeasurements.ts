import { todayKey } from "@/lib/bodyWeight";
import { supabase } from "@/lib/supabase";

import { getCurrentUser } from "@/lib/currentUser";
export const MEASUREMENT_KEYS = [
  "waist",
  "chest",
  "hips",
  "neck",
  "arm",
  "thigh",
  "calf",
] as const;

export type MeasurementKey = (typeof MEASUREMENT_KEYS)[number];
export type MeasurementValues = Partial<Record<MeasurementKey, number>>;

export type BodyMeasurementEntry = {
  id: string;
  date: string; // AAAA-MM-DD
  values: MeasurementValues; // sempre em cm
};

// Do mais antigo ao mais novo
export async function fetchBodyMeasurements(): Promise<
  BodyMeasurementEntry[] | null
> {
  const { data, error } = await supabase
    .from("body_measurements")
    .select(
      "id, measured_on, waist_cm, chest_cm, hips_cm, neck_cm, arm_cm, thigh_cm, calf_cm",
    )
    .order("measured_on");

  if (error) {
    console.log("Erro ao buscar medidas corporais:", error);
    return null;
  }

  return data.map((row) => {
    const values: MeasurementValues = {};
    for (const key of MEASUREMENT_KEYS) {
      const v = row[`${key}_cm`];
      if (v !== null) values[key] = Number(v);
    }
    return { id: row.id, date: row.measured_on, values };
  });
}

// Um registro por dia: no upsert só vão as colunas enviadas, então registrar
// de novo no mesmo dia atualiza apenas esses campos e mantém os outros.
export async function logBodyMeasurements(
  values: MeasurementValues,
  date = todayKey(),
) {
  const payload: Record<string, number | string> = { measured_on: date };
  let count = 0;
  for (const key of MEASUREMENT_KEYS) {
    const v = values[key];
    if (typeof v === "number" && Number.isFinite(v)) {
      payload[`${key}_cm`] = v;
      count++;
    }
  }
  if (count === 0) return false;

  const user = await getCurrentUser();
  if (!user) return false;

  const { error } = await supabase
    .from("body_measurements")
    .upsert({ ...payload, user_id: user.id }, { onConflict: "user_id,measured_on" });

  if (error) {
    console.log("Erro ao salvar medidas corporais:", error);
    return false;
  }
  return true;
}

export async function deleteBodyMeasurement(id: string) {
  const { error } = await supabase
    .from("body_measurements")
    .delete()
    .eq("id", id);

  if (error) {
    console.log("Erro ao apagar medidas corporais:", error);
    return false;
  }
  return true;
}
