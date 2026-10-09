-- Desafios entre amigos: criador define métrica (treinos ou volume) e duração; convidados aceitam;
-- amigos de um participante veem o desafio em andamento e podem entrar. Só treinos feitos depois
-- do início contam. Tabelas com RLS e sem policy: todo acesso passa pelas RPCs abaixo.
create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  metric text not null check (metric in ('workouts', 'volume')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);

create table public.challenge_participants (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('invited', 'joined')),
  created_at timestamptz not null default now(),
  primary key (challenge_id, user_id)
);

create index challenge_participants_user_idx on public.challenge_participants (user_id);
create index challenges_creator_idx on public.challenges (creator_id);

alter table public.challenges enable row level security;
alter table public.challenge_participants enable row level security;

-- Uso interno: desafio em andamento com algum participante (entrado, não privado) amigo de p_user
create or replace function public.challenge_discoverable(p_challenge uuid, p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from challenges ch
    join challenge_participants cp on cp.challenge_id = ch.id and cp.status = 'joined'
    join profiles pr on pr.user_id = cp.user_id
    where ch.id = p_challenge
      and ch.ends_at > now()
      and not pr.is_private
      and are_friends(p_user, cp.user_id)
  );
$$;

-- Cria o desafio, entra nele e convida os amigos escolhidos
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
  if p_metric not in ('workouts', 'volume') or p_days not in (7, 14, 30) then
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

-- Meus desafios (entrados: em andamento e terminados há até 7 dias; convites em andamento)
-- mais os que posso descobrir pelos amigos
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
      ch.metric,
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

-- Aceita ou recusa um convite. Recusar apaga a linha
create or replace function public.respond_challenge_invite(p_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_ends timestamptz;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  -- Trava o desafio para o limite de participantes não estourar com aceites simultâneos
  select ends_at into v_ends from challenges where id = p_id for update;
  if v_ends is null then
    raise exception 'not_found';
  end if;

  if not exists (
    select 1 from challenge_participants
    where challenge_id = p_id and user_id = v_me and status = 'invited'
  ) then
    raise exception 'not_found';
  end if;

  if not p_accept then
    delete from challenge_participants where challenge_id = p_id and user_id = v_me;
    return;
  end if;

  if v_ends <= now() then
    raise exception 'challenge_ended';
  end if;
  if (select count(*) from challenge_participants where challenge_id = p_id and status = 'joined') >= 20 then
    raise exception 'challenge_full';
  end if;

  update challenge_participants set status = 'joined'
  where challenge_id = p_id and user_id = v_me;
end;
$$;

-- Entra num desafio em andamento visto pelos amigos (ou convidado direto)
create or replace function public.join_challenge(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_ends timestamptz;
  v_status text;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  select ends_at into v_ends from challenges where id = p_id for update;
  if v_ends is null then
    raise exception 'not_found';
  end if;

  select status into v_status
  from challenge_participants where challenge_id = p_id and user_id = v_me;

  if v_status = 'joined' then
    return;
  end if;
  if v_status is null and not challenge_discoverable(p_id, v_me) then
    raise exception 'not_found';
  end if;
  if v_ends <= now() then
    raise exception 'challenge_ended';
  end if;
  if (select count(*) from challenge_participants where challenge_id = p_id and status = 'joined') >= 20 then
    raise exception 'challenge_full';
  end if;

  insert into challenge_participants (challenge_id, user_id, status)
  values (p_id, v_me, 'joined')
  on conflict (challenge_id, user_id) do update set status = 'joined';
end;
$$;

-- Sai do desafio; sem ninguém entrado o desafio é apagado
create or replace function public.leave_challenge(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_ends timestamptz;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  select ends_at into v_ends from challenges where id = p_id for update;
  -- Desafio encerrado: mantém o placar final intacto (some sozinho após 7 dias)
  if v_ends is null or v_ends <= now() then
    return;
  end if;
  delete from challenge_participants where challenge_id = p_id and user_id = v_me;

  if not exists (
    select 1 from challenge_participants where challenge_id = p_id and status = 'joined'
  ) then
    delete from challenges where id = p_id;
  end if;
end;
$$;

-- Placar: desafio + participantes entrados, com a pontuação na janela do desafio.
-- Visível para participantes, convidados e amigos de um participante (descoberta)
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
      case when v_ch.metric = 'workouts'
        then count(distinct ws.id)::numeric
        else coalesce(sum(ss.weight * ss.reps), 0)::numeric
      end as score,
      cp.user_id = v_me as is_me
    from challenge_participants cp
    join profiles pr on pr.user_id = cp.user_id
    left join workout_sessions ws
      on ws.user_id = cp.user_id
     and ws.started_at >= v_ch.starts_at
     and ws.started_at < v_ch.ends_at
    left join session_exercises se on se.session_id = ws.id
    left join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
    where cp.challenge_id = p_id and cp.status = 'joined'
      and (cp.user_id = v_me or not pr.is_private or are_friends(v_me, cp.user_id))
    group by cp.user_id, pr.username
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

revoke execute on function public.challenge_discoverable(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.create_challenge(text, text, integer, uuid[]) from public, anon;
grant execute on function public.create_challenge(text, text, integer, uuid[]) to authenticated;
revoke execute on function public.list_challenges() from public, anon;
grant execute on function public.list_challenges() to authenticated;
revoke execute on function public.respond_challenge_invite(uuid, boolean) from public, anon;
grant execute on function public.respond_challenge_invite(uuid, boolean) to authenticated;
revoke execute on function public.join_challenge(uuid) from public, anon;
grant execute on function public.join_challenge(uuid) to authenticated;
revoke execute on function public.leave_challenge(uuid) from public, anon;
grant execute on function public.leave_challenge(uuid) to authenticated;
revoke execute on function public.challenge_scoreboard(uuid) from public, anon;
grant execute on function public.challenge_scoreboard(uuid) to authenticated;
