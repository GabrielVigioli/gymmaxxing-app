import { supabase } from "@/lib/supabase";

export type ChallengeMetric = "workouts" | "volume";
// discover = ainda não sou participante, mas um amigo é
export type ChallengeStatus = "joined" | "invited" | "discover";

export type Challenge = {
  id: string;
  name: string;
  metric: ChallengeMetric;
  startsAt: string;
  endsAt: string;
  creatorUsername: string | null;
  myStatus: ChallengeStatus;
  participants: number;
};

export type ChallengeRow = {
  userId: string;
  username: string | null;
  score: number; // treinos ou volume (kg), conforme a métrica
  isMe: boolean;
};

export type ChallengeDetail = Omit<Challenge, "participants"> & {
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
  metric: string;
  starts_at: string;
  ends_at: string;
  creator_username: string | null;
  my_status: string;
};

const toChallenge = (row: ChallengeJson): Omit<Challenge, "participants"> => ({
  id: row.id,
  name: row.name,
  metric: row.metric === "volume" ? "volume" : "workouts",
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
  metric: ChallengeMetric;
  days: (typeof CHALLENGE_DAYS)[number];
  invitees: string[];
}): Promise<ChallengeResult<{ id: string }>> {
  const { data, error } = await supabase.rpc("create_challenge", {
    p_name: input.name,
    p_metric: input.metric,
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
    rows: {
      user_id: string;
      username: string | null;
      score: number;
      is_me: boolean;
    }[];
  };
  return {
    ok: true,
    challenge: {
      ...toChallenge(json),
      rows: json.rows.map((row) => ({
        userId: row.user_id,
        username: row.username,
        score: Number(row.score),
        isMe: row.is_me,
      })),
    },
  };
}
