-- Novas métricas de desafio para todos os perfis: dias treinados, minutos e séries
-- (não dependem só de força). Recria create_challenge e challenge_scoreboard.
alter table public.challenges drop constraint challenges_metric_check;
alter table public.challenges add constraint challenges_metric_check
  check (metric in ('workouts', 'volume', 'days', 'minutes', 'sets'));

create or replace function public.create_challenge(
  p_name text,
  p_metric text,
  p_days integer,
  p_invitees uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_invitees uuid[];
  v_invitee uuid;
  v_id uuid;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'invalid_name';
  end if;
  if p_metric not in ('workouts', 'volume', 'days', 'minutes', 'sets') or p_days not in (7, 14, 30) then
    raise exception 'invalid_challenge';
  end if;

  if cardinality(coalesce(p_invitees, '{}')) > 100 then
    raise exception 'challenge_full';
  end if;

  select coalesce(array_agg(distinct i), '{}') into v_invitees
  from unnest(coalesce(p_invitees, '{}')) as i
  where i <> v_me;

  if coalesce(array_length(v_invitees, 1), 0) > 19 then
    raise exception 'challenge_full';
  end if;

  foreach v_invitee in array v_invitees loop
    if not are_friends(v_me, v_invitee) then
      raise exception 'not_friends';
    end if;
  end loop;

  -- Serializa criações do mesmo usuário para o limite de 5 não estourar
  perform pg_advisory_xact_lock(hashtextextended(v_me::text, 0));
  if (select count(*) from challenges where creator_id = v_me and ends_at > now()) >= 5 then
    raise exception 'too_many_challenges';
  end if;

  insert into challenges (creator_id, name, metric, ends_at)
  values (v_me, v_name, p_metric, now() + make_interval(days => p_days))
  returning id into v_id;

  insert into challenge_participants (challenge_id, user_id, status)
  values (v_id, v_me, 'joined');

  insert into challenge_participants (challenge_id, user_id, status)
  select v_id, i, 'invited' from unnest(v_invitees) as i;

  return v_id;
end;
$$;

create or replace function public.challenge_scoreboard(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_me uuid := auth.uid();
  v_ch challenges;
  v_status text;
  v_creator text;
  v_rows jsonb;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_ch from challenges where id = p_id;
  if not found then
    raise exception 'not_found';
  end if;

  select status into v_status
  from challenge_participants where challenge_id = p_id and user_id = v_me;

  if v_status is null and not challenge_discoverable(p_id, v_me) then
    raise exception 'not_found';
  end if;

  select pr.username into v_creator from profiles pr where pr.user_id = v_ch.creator_id;

  select coalesce(jsonb_agg(r order by r.score desc, r.username), '[]'::jsonb)
  into v_rows
  from (
    select
      cp.user_id,
      pr.username,
      (
        case v_ch.metric
          -- treinos feitos
          when 'workouts' then (
            select count(*) from workout_sessions ws
            where ws.user_id = cp.user_id
              and ws.started_at >= v_ch.starts_at and ws.started_at < v_ch.ends_at
          )
          -- dias diferentes treinados (vários treinos no mesmo dia contam 1)
          when 'days' then (
            select count(distinct (ws.started_at at time zone 'UTC')::date) from workout_sessions ws
            where ws.user_id = cp.user_id
              and ws.started_at >= v_ch.starts_at and ws.started_at < v_ch.ends_at
          )
          -- minutos treinados (cada treino conta no máximo 3 horas, contra treino esquecido aberto)
          when 'minutes' then (
            select coalesce(sum(least(extract(epoch from ws.finished_at - ws.started_at) / 60, 180)), 0)
            from workout_sessions ws
            where ws.user_id = cp.user_id
              and ws.started_at >= v_ch.starts_at and ws.started_at < v_ch.ends_at
          )
          -- séries de trabalho (sem aquecimento), independe da carga
          when 'sets' then (
            select count(*) from workout_sessions ws
            join session_exercises se on se.session_id = ws.id
            join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
            where ws.user_id = cp.user_id
              and ws.started_at >= v_ch.starts_at and ws.started_at < v_ch.ends_at
          )
          -- volume (kg), sem aquecimento
          else (
            select coalesce(sum(ss.weight * ss.reps), 0) from workout_sessions ws
            join session_exercises se on se.session_id = ws.id
            join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
            where ws.user_id = cp.user_id
              and ws.started_at >= v_ch.starts_at and ws.started_at < v_ch.ends_at
          )
        end
      )::numeric as score,
      cp.user_id = v_me as is_me
    from challenge_participants cp
    join profiles pr on pr.user_id = cp.user_id
    where cp.challenge_id = p_id and cp.status = 'joined'
      and (cp.user_id = v_me or not pr.is_private or are_friends(v_me, cp.user_id))
  ) r;

  return jsonb_build_object(
    'id', v_ch.id,
    'name', v_ch.name,
    'metric', v_ch.metric,
    'starts_at', v_ch.starts_at,
    'ends_at', v_ch.ends_at,
    'creator_username', v_creator,
    'my_status', coalesce(v_status, 'discover'),
    'rows', v_rows
  );
end;
$$;
