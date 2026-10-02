import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/currentUser";
import { todayKey } from "@/lib/bodyWeight";

export const CARDIO_KINDS = [
  "run",
  "walk",
  "bike",
  "row",
  "elliptical",
  "swim",
  "other",
] as const;

export type CardioKind = (typeof CARDIO_KINDS)[number];

export type CardioEntry = {
  id: string;
  date: string; // AAAA-MM-DD
  kind: CardioKind;
  durationSeconds: number;
  distanceM: number | null;
};

const isKind = (value: string): value is CardioKind =>
  (CARDIO_KINDS as readonly string[]).includes(value);

// Do mais novo ao mais antigo
export async function fetchCardio(): Promise<CardioEntry[] | null> {
  const { data, error } = await supabase
    .from("cardio_sessions")
    .select("id, performed_on, kind, duration_seconds, distance_m")
    .order("performed_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    console.log("Erro ao buscar cardio:", error);
    return null;
  }

  return data.map((row) => ({
    id: row.id,
    date: row.performed_on,
    kind: isKind(row.kind) ? row.kind : "other",
    durationSeconds: row.duration_seconds,
    distanceM: row.distance_m === null ? null : Number(row.distance_m),
  }));
}

// id vem do cronômetro (estável entre tentativas): reenviar não duplica
export async function logCardio(entry: {
  id?: string;
  kind: CardioKind;
  durationSeconds: number;
  distanceM: number | null;
  date?: string;
  startedAt?: number;
  gps?: boolean;
}) {
  const user = await getCurrentUser();
  if (!user) return false;

  const { error } = await supabase.from("cardio_sessions").insert({
    ...(entry.id ? { id: entry.id } : {}),
    user_id: user.id,
    performed_on: entry.date ?? todayKey(),
    started_at: entry.startedAt ? new Date(entry.startedAt).toISOString() : null,
    source:
      entry.gps ? "gps"
      : entry.startedAt ? "timer"
      : "manual",
    kind: entry.kind,
    duration_seconds: Math.round(entry.durationSeconds),
    distance_m: entry.distanceM,
  });

  // 23505: este id já foi salvo numa tentativa anterior
  if (error && error.code !== "23505") {
    console.log("Erro ao salvar cardio:", error);
    return false;
  }
  return true;
}

export async function deleteCardio(id: string) {
  const { error } = await supabase.from("cardio_sessions").delete().eq("id", id);

  if (error) {
    console.log("Erro ao apagar cardio:", error);
    return false;
  }
  return true;
}
