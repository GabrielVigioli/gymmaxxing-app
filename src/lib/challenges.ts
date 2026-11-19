import { supabase } from "@/lib/supabase";

export const CHALLENGE_METRICS = ["workouts", "days", "minutes", "sets", "prs", "volume"] as const;
export type ChallengeMetric = (typeof CHALLENGE_METRICS)[number];

// Visual por métrica (ícone Ionicons + cor)
export const METRIC_STYLE: Record<ChallengeMetric, { icon: string; color: string }> = {
  workouts: { icon: "flame", color: "#22c55e" },
  days: { icon: "calendar", color: "#3b82f6" },
  minutes: { icon: "timer", color: "#a855f7" },
  sets: { icon: "repeat", color: "#14b8a6" },
  prs: { icon: "ribbon", color: "#ef4444" },
  volume: { icon: "barbell", color: "#f59e0b" },
};
// discover = ainda não sou participante, mas um amigo é
// Desafio com várias métricas
export const MULTI_STYLE = { icon: "medal", color: "#f59e0b" };

export type ChallengeStatus = "joined" | "invited" | "discover";

export type Challenge = {
  id: string;
  name: string;
  metrics: ChallengeMetric[];
  startsAt: string;
  endsAt: string;
  creatorUsername: string | null;
  myStatus: ChallengeStatus;
  participants: number;
};

export type ChallengeRow = {
  userId: string;
  username: string | null;
  scores: Partial<Record<ChallengeMetric, number>>; // um valor por métrica do desafio
  isMe: boolean;
};

export type ChallengeDetail = Omit<Challenge, "participants"> & {
  isCreator: boolean;
  rows: ChallengeRow[];
};

export type ChallengeError =
  | "invalid_name"
  | "too_many_challenges"
  | "challenge_full"
  | "challenge_ended"
  | "not_friends"
  | "not_found"
  | "unknown";

export const CHALLENGE_DAYS = [7, 14, 30] as const;

// A RPC levanta o código do erro como mensagem (raise exception 'challenge_full')
const ERROR_CODES: Exclude<ChallengeError, "unknown">[] = [
  "invalid_name",
  "too_many_challenges",
  "challenge_full",
  "challenge_ended",
  "not_friends",
  "not_found",
];

const errorOf = (error: { message: string }): ChallengeError =>
  ERROR_CODES.find((code) => error.message.includes(code)) ?? "unknown";

export type ChallengeResult<T = object> =
  | ({ ok: true } & T)
  | { ok: false; error: ChallengeError };

type ChallengeJson = {
  id: string;
  name: string;
  metrics: string[];
  starts_at: string;
  ends_at: string;
  creator_username: string | null;
  my_status: string;
};

const toChallenge = (row: ChallengeJson): Omit<Challenge, "participants"> => ({
  id: row.id,
  name: row.name,
  // Ordem canônica das métricas, ignorando valores desconhecidos
  metrics: CHALLENGE_METRICS.filter((m) => row.metrics.includes(m)),
  startsAt: row.starts_at,
  endsAt: row.ends_at,
  creatorUsername: row.creator_username,
  myStatus:
    row.my_status === "joined" || row.my_status === "invited" ?
      row.my_status
    : "discover",
});

export async function listChallenges(): Promise<Challenge[]> {
  const { data, error } = await supabase.rpc("list_challenges");
  if (error) throw error;
  return (data as (ChallengeJson & { participants: number })[]).map((row) => ({
    ...toChallenge(row),
    participants: Number(row.participants),
  }));
}

export async function createChallenge(input: {
  name: string;
  metrics: ChallengeMetric[];
  days: (typeof CHALLENGE_DAYS)[number];
  invitees: string[];
}): Promise<ChallengeResult<{ id: string }>> {
  const { data, error } = await supabase.rpc("create_challenge", {
    p_name: input.name,
    p_metrics: input.metrics,
    p_days: input.days,
    p_invitees: input.invitees,
  });
  if (error) {
    console.log("Erro ao criar desafio:", error);
    return { ok: false, error: errorOf(error) };
  }
  return { ok: true, id: data };
}

export async function respondChallengeInvite(
  id: string,
  accept: boolean,
): Promise<ChallengeResult> {
  const { error } = await supabase.rpc("respond_challenge_invite", {
    p_id: id,
    p_accept: accept,
  });
  if (error) {
    console.log("Erro ao responder convite:", error);
    return { ok: false, error: errorOf(error) };
  }
  return { ok: true };
}

export async function joinChallenge(id: string): Promise<ChallengeResult> {
  const { error } = await supabase.rpc("join_challenge", { p_id: id });
  if (error) {
    console.log("Erro ao entrar no desafio:", error);
    return { ok: false, error: errorOf(error) };
  }
  return { ok: true };
}

export async function leaveChallenge(id: string): Promise<ChallengeResult> {
  const { error } = await supabase.rpc("leave_challenge", { p_id: id });
  if (error) {
    console.log("Erro ao sair do desafio:", error);
    return { ok: false, error: errorOf(error) };
  }
  return { ok: true };
}

export async function fetchChallengeScoreboard(
  id: string,
): Promise<ChallengeResult<{ challenge: ChallengeDetail }>> {
  const { data, error } = await supabase.rpc("challenge_scoreboard", {
    p_id: id,
  });
  if (error) {
    console.log("Erro ao buscar placar:", error);
    return { ok: false, error: errorOf(error) };
  }
  const json = data as ChallengeJson & {
    is_creator: boolean;
    rows: {
      user_id: string;
      username: string | null;
      scores: Record<string, number>;
      is_me: boolean;
    }[];
  };
  return {
    ok: true,
    challenge: {
      ...toChallenge(json),
      isCreator: json.is_creator === true,
      rows: json.rows.map((row) => ({
        userId: row.user_id,
        username: row.username,
        scores: Object.fromEntries(
          CHALLENGE_METRICS.filter((m) => m in row.scores).map((m) => [
            m,
            Number(row.scores[m]),
          ]),
        ),
        isMe: row.is_me,
      })),
    },
  };
}

// Criador exclui um desafio em andamento
export async function deleteChallenge(id: string): Promise<ChallengeResult> {
  const { error } = await supabase.rpc("delete_challenge", { p_id: id });
  if (error) {
    console.log("Erro ao excluir desafio:", error);
    return { ok: false, error: errorOf(error) };
  }
  return { ok: true };
}

export type ChallengeMedals = { first: number; second: number; third: number };

// Contagem de 1º, 2º e 3º lugares; null se não der para ver (perfil privado, erro)
export async function fetchChallengeMedals(
  userId: string,
): Promise<ChallengeMedals | null> {
  const { data, error } = await supabase.rpc("challenge_medals", {
    p_user: userId,
  });
  if (error) {
    console.log("Erro ao buscar medalhas:", error);
    return null;
  }
  if (!data) return null;
  const json = data as { first: number; second: number; third: number };
  return {
    first: Number(json.first),
    second: Number(json.second),
    third: Number(json.third),
  };
}

// Desafios terminados contra um amigo: em quantos fiquei na frente e ele na minha
export async function fetchDuelRecord(
  friendId: string,
): Promise<{ wins: number; losses: number } | null> {
  const { data, error } = await supabase.rpc("duel_record", { p_friend: friendId });
  if (error) {
    console.log("Erro ao buscar duelo:", error);
    return null;
  }
  if (!data) return null;
  const json = data as { wins: number; losses: number };
  return { wins: Number(json.wins), losses: Number(json.losses) };
}
