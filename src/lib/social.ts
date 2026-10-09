import { supabase } from "@/lib/supabase";
import { getCurrentUser } from "@/lib/currentUser";
import { createWorkout, fetchWorkouts } from "@/lib/workouts";

// Mesmo formato que a RPC set_username valida no servidor (minúsculas, 3 a 20)
export const isValidUsername = (value: string) =>
  /^[a-z0-9_]{3,20}$/.test(value.trim().toLowerCase());

export type SetUsernameError = "invalid_username" | "username_taken" | "unknown";

// Username do próprio usuário (null se ainda não escolheu)
export async function getMyUsername(): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("username")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;
  return data?.username ?? null;
}

export type Friendship = {
  id: string;
  userId: string;
  username: string;
  status: "pending" | "accepted";
  direction: "incoming" | "outgoing";
  lastWorkoutAt: string | null;
};

export type SearchResult = { userId: string; username: string };

export type RequestError = "not_found" | "unknown";

export async function searchProfiles(query: string): Promise<SearchResult[]> {
  const { data, error } = await supabase.rpc("search_profiles", {
    p_query: query,
  });
  if (error) throw error;
  return data.map((row) => ({ userId: row.user_id, username: row.username }));
}

export async function listFriendships(): Promise<Friendship[]> {
  const { data, error } = await supabase.rpc("list_friendships");
  if (error) throw error;
  return data.map((row) => ({
    id: row.friendship_id,
    userId: row.user_id,
    username: row.username,
    status: row.status === "accepted" ? "accepted" : "pending",
    direction: row.direction === "incoming" ? "incoming" : "outgoing",
    lastWorkoutAt: row.last_workout_at,
  }));
}

export async function sendFriendRequest(
  username: string,
): Promise<{ ok: true } | { ok: false; error: RequestError }> {
  const { error } = await supabase.rpc("send_friend_request", {
    p_username: username,
  });
  if (!error) return { ok: true };
  if (error.message.includes("not_found")) {
    return { ok: false, error: "not_found" };
  }
  console.log("Erro ao enviar pedido:", error);
  return { ok: false, error: "unknown" };
}

export async function respondFriendRequest(
  id: string,
  accept: boolean,
): Promise<boolean> {
  const { error } = await supabase.rpc("respond_friend_request", {
    p_id: id,
    p_accept: accept,
  });
  if (error) console.log("Erro ao responder pedido:", error);
  return !error;
}

// Desfaz a amizade ou cancela um pedido enviado
export async function removeFriendship(otherUserId: string): Promise<boolean> {
  const { error } = await supabase.rpc("remove_friendship", {
    p_other: otherUserId,
  });
  if (error) console.log("Erro ao remover amizade:", error);
  return !error;
}

export async function setUsername(
  name: string,
): Promise<{ ok: true } | { ok: false; error: SetUsernameError }> {
  const { error } = await supabase.rpc("set_username", { p_username: name });
  if (!error) return { ok: true };

  // A RPC levanta o código do erro como mensagem (raise exception 'username_taken')
  if (error.message.includes("invalid_username")) {
    return { ok: false, error: "invalid_username" };
  }
  if (error.message.includes("username_taken")) {
    return { ok: false, error: "username_taken" };
  }
  console.log("Erro ao salvar username:", error);
  return { ok: false, error: "unknown" };
}

export type FriendSession = {
  id: string;
  workoutName: string;
  startedAt: string;
  finishedAt: string;
  exercises: {
    name: string;
    muscleGroup: string;
    warmupVolume: number;
    sets: { weight: number; reps: number }[];
  }[];
};

export type FriendSessionsResult =
  | { ok: true; sessions: FriendSession[] }
  | { ok: false; error: "private_profile" | "not_friends" | "unknown" };

// Treinos do amigo (sem aquecimento). A RPC recusa quem não é amigo ou é privado
export async function fetchFriendSessions(
  friendId: string,
): Promise<FriendSessionsResult> {
  const { data, error } = await supabase.rpc("friend_sessions", {
    p_friend: friendId,
  });
  if (error) {
    if (error.message.includes("private_profile")) {
      return { ok: false, error: "private_profile" };
    }
    if (error.message.includes("not_friends")) {
      return { ok: false, error: "not_friends" };
    }
    console.log("Erro ao buscar treinos do amigo:", error);
    return { ok: false, error: "unknown" };
  }

  const rows = data as {
    id: string;
    workout_name: string;
    started_at: string;
    finished_at: string;
    exercises: {
      name: string;
      muscle_group: string | null;
      warmup_volume?: number;
      sets: { weight: number; reps: number }[];
    }[];
  }[];
  return {
    ok: true,
    sessions: rows.map((row) => ({
      id: row.id,
      workoutName: row.workout_name,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      exercises: row.exercises.map((e) => ({
        name: e.name,
        muscleGroup: e.muscle_group ?? "",
        warmupVolume: Number(e.warmup_volume ?? 0),
        sets: e.sets,
      })),
    })),
  };
}

export async function getMyPrivacy(): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const { data, error } = await supabase
    .from("profiles")
    .select("is_private")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw error;
  return data?.is_private ?? false;
}

export async function setMyPrivacy(isPrivate: boolean): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const { error } = await supabase
    .from("profiles")
    .update({ is_private: isPrivate })
    .eq("user_id", user.id);
  if (error) console.log("Erro ao salvar privacidade:", error);
  return !error;
}

export type FriendWorkout = {
  id: string;
  name: string;
  muscleGroups: string[];
  exercises: {
    name: string;
    muscleGroup: string;
    targetSets: number;
    targetReps: number;
    restSeconds?: number;
  }[];
};

export type FriendWorkoutsResult =
  | { ok: true; workouts: FriendWorkout[] }
  | { ok: false; error: "private_profile" | "not_friends" | "unknown" };

// Treinos (planos) do amigo, sem carga. A RPC recusa quem não é amigo ou é privado
export async function fetchFriendWorkouts(
  friendId: string,
): Promise<FriendWorkoutsResult> {
  const { data, error } = await supabase.rpc("friend_workouts", {
    p_friend: friendId,
  });
  if (error) {
    if (error.message.includes("private_profile")) {
      return { ok: false, error: "private_profile" };
    }
    if (error.message.includes("not_friends")) {
      return { ok: false, error: "not_friends" };
    }
    console.log("Erro ao buscar treinos do amigo:", error);
    return { ok: false, error: "unknown" };
  }

  const rows = data as {
    id: string;
    name: string | null;
    muscle_groups: string[];
    exercises: {
      name: string;
      muscle_group: string;
      target_sets: number;
      target_reps: number;
      rest_seconds: number | null;
    }[];
  }[];
  return {
    ok: true,
    workouts: rows.map((row) => ({
      id: row.id,
      name: row.name ?? "Workout",
      muscleGroups: row.muscle_groups,
      exercises: row.exercises.map((e) => ({
        name: e.name,
        muscleGroup: e.muscle_group,
        targetSets: e.target_sets,
        targetReps: e.target_reps,
        restSeconds: e.rest_seconds ?? undefined,
      })),
    })),
  };
}

// Copia o treino do amigo para o próprio usuário, sem a carga dele
export async function copyFriendWorkout(workout: FriendWorkout): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;

  const mine = await fetchWorkouts(user.id);
  if (!mine) return false;

  const id = await createWorkout(
    user.id,
    {
      name: workout.name,
      muscleGroups: workout.muscleGroups,
      exercises: workout.exercises.map((e, index) => ({
        id: String(index),
        name: e.name,
        muscleGroup: e.muscleGroup,
        // Mesmos limites das constraints do banco
        targetSets: Math.min(Math.max(e.targetSets, 1), 99),
        targetReps: Math.min(Math.max(e.targetReps, 1), 999),
        restSeconds: e.restSeconds,
      })),
    },
    mine.length,
  );
  return id !== null;
}

export type LeaderboardEntry = {
  userId: string;
  username: string | null;
  workouts: number;
  volume: number;
  isMe: boolean;
};

// Ranking da semana (você + amigos não privados). A semana vem do cliente
export async function fetchWeeklyLeaderboard(
  weekStart: Date,
): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase.rpc("weekly_leaderboard", {
    p_week_start: weekStart.toISOString(),
  });
  if (error) throw error;
  return data.map((row) => ({
    userId: row.user_id,
    username: row.username,
    workouts: row.workouts,
    volume: Number(row.volume),
    isMe: row.is_me,
  }));
}
