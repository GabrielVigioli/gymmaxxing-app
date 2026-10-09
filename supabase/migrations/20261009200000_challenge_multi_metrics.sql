-- Desafios com várias métricas e nova métrica 'prs' (recordes batidos).
-- challenges.metric (texto) vira challenges.metrics (lista); as RPCs passam a usar a lista.
alter table public.challenges add column metrics text[];
update public.challenges set metrics = array[metric];
alter table public.challenges drop constraint challenges_metric_check;
alter table public.challenges drop column metric;
alter table public.challenges alter column metrics set not null;
alter table public.challenges add constraint challenges_metrics_check
  check (cardinality(metrics) between 1 and 6 and metrics <@ array['workouts', 'days', 'minutes', 'sets', 'volume', 'prs']);

-- Pontuação de um usuário numa métrica dentro da janela do desafio. Uso interno
create or replace function public.challenge_metric_score(
  p_user uuid,
  p_metric text,
  p_from timestamptz,
  p_to timestamptz
)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select case p_metric
    -- treinos feitos
    when 'workouts' then (
      select count(*) from workout_sessions ws
      where ws.user_id = p_user and ws.started_at >= p_from and ws.started_at < p_to
    )
    -- dias diferentes treinados (vários treinos no mesmo dia contam 1)
    when 'days' then (
      select count(distinct (ws.started_at at time zone 'UTC')::date) from workout_sessions ws
      where ws.user_id = p_user and ws.started_at >= p_from and ws.started_at < p_to
    )
    -- minutos treinados (cada treino conta no máximo 3 horas, contra treino esquecido aberto)
    when 'minutes' then (
      select coalesce(sum(least(extract(epoch from ws.finished_at - ws.started_at) / 60, 180)), 0)
      from workout_sessions ws
      where ws.user_id = p_user and ws.started_at >= p_from and ws.started_at < p_to
    )
    -- séries de trabalho (sem aquecimento), independe da carga
    when 'sets' then (
      select count(*) from workout_sessions ws
      join session_exercises se on se.session_id = ws.id
      join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
      where ws.user_id = p_user and ws.started_at >= p_from and ws.started_at < p_to
    )
    -- recordes batidos (carga, 1RM estimado, volume) contra o histórico do exercício.
    -- A primeira vez de um exercício é só a base: não conta como recorde
    when 'prs' then (
      select count(*) from (
        select x.started_at, k.cur, k.prev
        from (
          select
            e.started_at, e.w, e.o, e.v,
            max(e.w) over p as pw, max(e.o) over p as po, max(e.v) over p as pv
          from (
            select
              ws.id as sid, ws.started_at, se.name,
              max(ss.weight) as w,
              max(case when ss.reps between 1 and 12
                    then case when ss.reps = 1 then ss.weight else ss.weight * (1 + ss.reps / 30.0) end
                    else 0 end) as o,
              sum(ss.weight * ss.reps) as v
            from workout_sessions ws
            join session_exercises se on se.session_id = ws.id
            join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
            where ws.user_id = p_user and ws.started_at < p_to
            group by ws.id, ws.started_at, se.id, se.name
          ) e
          window p as (
            partition by e.name order by e.started_at, e.sid
            rows between unbounded preceding and 1 preceding
          )
        ) x
        cross join lateral (values (x.w, x.pw), (x.o, x.po), (x.v, x.pv)) as k(cur, prev)
        where x.started_at >= p_from and k.prev is not null and k.cur > 0 and k.cur > k.prev + 0.01
      ) beaten
    )
    -- volume (kg), sem aquecimento
    else (
      select coalesce(sum(ss.weight * ss.reps), 0) from workout_sessions ws
      join session_exercises se on se.session_id = ws.id
      join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
      where ws.user_id = p_user and ws.started_at >= p_from and ws.started_at < p_to
    )
  end::numeric;
$$;

revoke execute on function public.challenge_metric_score(uuid, text, timestamptz, timestamptz) from public, anon, authenticated;

drop function public.create_challenge(text, text, integer, uuid[]);

create or replace function public.create_challenge(
  p_name text,
  p_metrics text[],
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
  v_metrics text[];
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;
  if char_length(v_name) < 1 or char_length(v_name) > 40 then
    raise exception 'invalid_name';
  end if;
  select coalesce(array_agg(distinct m), '{}') into v_metrics from unnest(coalesce(p_metrics, '{}')) as m where m is not null;
  if cardinality(v_metrics) not between 1 and 6
     or not v_metrics <@ array['workouts', 'days', 'minutes', 'sets', 'volume', 'prs']
     or p_days not in (7, 14, 30) then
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

  insert into challenges (creator_id, name, metrics, ends_at)
  values (v_me, v_name, v_metrics, now() + make_interval(days => p_days))
  returning id into v_id;

  insert into challenge_participants (challenge_id, user_id, status)
  values (v_id, v_me, 'joined');

  insert into challenge_participants (challenge_id, user_id, status)
  select v_id, i, 'invited' from unnest(v_invitees) as i;

  return v_id;
end;
$$;

create or replace function public.list_challenges()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_result jsonb;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  select coalesce(jsonb_agg(c order by c.ends_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      ch.id,
      ch.name,
      ch.metrics,
      ch.starts_at,
      ch.ends_at,
      (select pr.username from profiles pr where pr.user_id = ch.creator_id) as creator_username,
      coalesce(mp.status, 'discover') as my_status,
      (
        select count(*) from challenge_participants cp
        where cp.challenge_id = ch.id and cp.status = 'joined'
      ) as participants
    from challenges ch
    left join challenge_participants mp
      on mp.challenge_id = ch.id and mp.user_id = v_me
    where (
        mp.status = 'joined' and ch.ends_at > now() - interval '7 days'
      )
      or (
        mp.status = 'invited' and ch.ends_at > now()
      )
      or (
        mp.user_id is null and challenge_discoverable(ch.id, v_me)
      )
    order by ch.ends_at desc
    limit 50
  ) c;

  return v_result;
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

  select coalesce(jsonb_agg(r order by r.username), '[]'::jsonb)
  into v_rows
  from (
    select
      cp.user_id,
      pr.username,
      cp.user_id = v_me as is_me,
      (
        select jsonb_object_agg(m, challenge_metric_score(cp.user_id, m, v_ch.starts_at, v_ch.ends_at))
        from unnest(v_ch.metrics) as m
      ) as scores
    from challenge_participants cp
    join profiles pr on pr.user_id = cp.user_id
    where cp.challenge_id = p_id and cp.status = 'joined'
      and (cp.user_id = v_me or not pr.is_private or are_friends(v_me, cp.user_id))
  ) r;

  return jsonb_build_object(
    'id', v_ch.id,
    'name', v_ch.name,
    'metrics', to_jsonb(v_ch.metrics),
    'starts_at', v_ch.starts_at,
    'ends_at', v_ch.ends_at,
    'creator_username', v_creator,
    'my_status', coalesce(v_status, 'discover'),
    'rows', v_rows
  );
end;
$$;

revoke execute on function public.create_challenge(text, text[], integer, uuid[]) from public, anon;
grant execute on function public.create_challenge(text, text[], integer, uuid[]) to authenticated;
