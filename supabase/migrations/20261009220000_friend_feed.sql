-- Feed de atividade dos amigos (treinos com PRs e medalhas de desafios) e reações 🔥/💪.
-- Os eventos vêm das tabelas que já existem; só as reações ganham tabela nova.
create table public.feed_reactions (
  owner_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in ('workout', 'medal')),
  event_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('fire', 'muscle')),
  created_at timestamptz not null default now(),
  primary key (owner_id, event_type, event_id, user_id, emoji)
);

create index feed_reactions_user_idx on public.feed_reactions (user_id);

alter table public.feed_reactions enable row level security;

-- Últimos 30 dias, meu e dos amigos não privados, 20 por página (p_before = 'at' do último item).
-- Medalha usa event_id = id do desafio; o par (owner, event) identifica o evento
create or replace function public.friend_feed(p_before timestamptz default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_before timestamptz := coalesce(p_before, now() + interval '1 minute');
  v_since timestamptz := now() - interval '30 days';
  v_people uuid[];
  v_id uuid;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  v_people := array(
    select v_me
    union
    select p.user_id
    from friendships f
    join profiles p
      on p.user_id = case when f.requester_id = v_me then f.addressee_id else f.requester_id end
    where f.status = 'accepted'
      and v_me in (f.requester_id, f.addressee_id)
      and not p.is_private
  );

  -- Fecha até 20 desafios pendentes, para as medalhas aparecerem no feed
  for v_id in
    select distinct ch.id
    from challenges ch
    join challenge_participants cp on cp.challenge_id = ch.id and cp.status = 'joined'
    where cp.user_id = any(v_people) and ch.ends_at <= now() and ch.finalized_at is null
    limit 20
  loop
    perform finalize_challenge(v_id);
  end loop;

  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'type', e.type,
        'id', e.id,
        'owner_id', e.owner_id,
        'username', (select username from profiles where user_id = e.owner_id),
        'at', e.at,
        'data', e.data,
        'reactions', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'emoji', r.emoji,
            'username', (select username from profiles where user_id = r.user_id),
            'mine', r.user_id = v_me
          ) order by r.created_at), '[]'::jsonb)
          from feed_reactions r
          where r.owner_id = e.owner_id and r.event_type = e.type and r.event_id = e.id
        )
      ) order by e.at desc, e.id
    ), '[]'::jsonb)
    from (
      select * from (
        -- treino concluído (sem aquecimento no volume) com os recordes de carga batidos nele
        select
          'workout' as type, ws.id, ws.user_id as owner_id, ws.started_at as at,
          jsonb_build_object(
            'name', ws.workout_name,
            'minutes', round(least(extract(epoch from ws.finished_at - ws.started_at) / 60, 180)),
            'volume', (
              select coalesce(sum(ss.weight * ss.reps), 0)
              from session_exercises se
              join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
              where se.session_id = ws.id
            ),
            -- ponytail: só PR de carga (sem 1RM/volume) e subconsulta por exercício; ok para 20 itens
            'prs', (
              select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'weight', c.w) order by c.w desc), '[]'::jsonb)
              from (
                select se.name, max(ss.weight) as w
                from session_exercises se
                join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
                where se.session_id = ws.id
                group by se.name
              ) c
              -- primeira vez do exercício é só a base (max anterior nulo = não conta)
              where c.w > 0 and c.w > (
                select max(ss2.weight)
                from workout_sessions ws2
                join session_exercises se2 on se2.session_id = ws2.id
                join session_sets ss2 on ss2.session_exercise_id = se2.id and not ss2.is_warmup
                where ws2.user_id = ws.user_id and se2.name = c.name and ws2.started_at < ws.started_at
              ) + 0.01
            )
          ) as data
        from workout_sessions ws
        where ws.user_id = any(v_people) and ws.started_at >= v_since and ws.started_at < v_before

        union all

        -- medalha de desafio (pódio gravado por finalize_challenge)
        select
          'medal', cr.challenge_id, cr.user_id, ch.ends_at,
          jsonb_build_object('place', cr.place, 'name', ch.name)
        from challenge_results cr
        join challenges ch on ch.id = cr.challenge_id
        where cr.user_id = any(v_people) and ch.ends_at >= v_since and ch.ends_at < v_before
      ) all_events
      order by at desc, id
      limit 20
    ) e
  );
end;
$$;

-- Liga/desliga uma reação. Devolve true se ficou ligada.
-- Só no próprio evento ou no de amigo não privado; o evento precisa existir
create or replace function public.toggle_reaction(
  p_owner uuid,
  p_type text,
  p_event uuid,
  p_emoji text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;
  if p_owner is distinct from v_me and (
    not are_friends(v_me, p_owner)
    or exists (select 1 from profiles where user_id = p_owner and is_private)
  ) then
    raise exception 'not_found';
  end if;
  if not (
    (p_type = 'workout' and exists (
      select 1 from workout_sessions where id = p_event and user_id = p_owner
    ))
    or (p_type = 'medal' and exists (
      select 1 from challenge_results where challenge_id = p_event and user_id = p_owner
    ))
  ) then
    raise exception 'not_found';
  end if;

  delete from feed_reactions
  where owner_id = p_owner and event_type = p_type and event_id = p_event
    and user_id = v_me and emoji = p_emoji;
  if found then
    return false;
  end if;

  insert into feed_reactions (owner_id, event_type, event_id, user_id, emoji)
  values (p_owner, p_type, p_event, v_me, p_emoji)
  on conflict do nothing;
  return true;
end;
$$;

revoke execute on function public.friend_feed(timestamptz) from public, anon;
grant execute on function public.friend_feed(timestamptz) to authenticated;
revoke execute on function public.toggle_reaction(uuid, text, uuid, text) from public, anon;
grant execute on function public.toggle_reaction(uuid, text, uuid, text) to authenticated;
