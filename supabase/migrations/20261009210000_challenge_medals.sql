-- Excluir desafio (criador) e medalhas de desafios (1º, 2º e 3º lugar) para o perfil.
-- O resultado é gravado uma vez, de forma preguiçosa, na primeira consulta depois do fim do desafio.
alter table public.challenges add column finalized_at timestamptz;

create table public.challenge_results (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  place integer not null check (place between 1 and 3),
  primary key (challenge_id, user_id)
);

create index challenge_results_user_idx on public.challenge_results (user_id);

alter table public.challenge_results enable row level security;

-- Uso interno: grava o pódio de um desafio terminado (idempotente).
-- Pontos por posição em cada métrica: 1º = 5, 2º = 3, 3º = 2, 4º em diante = 1 (score 0 = 0 pontos).
-- Empate divide a posição. Precisa de pelo menos 2 participantes e de pontos > 0
create or replace function public.finalize_challenge(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ch challenges;
begin
  select * into v_ch from challenges where id = p_id for update;
  if not found or v_ch.finalized_at is not null or v_ch.ends_at > now() then
    return;
  end if;

  if (select count(*) from challenge_participants where challenge_id = p_id and status = 'joined') >= 2 then
    insert into challenge_results (challenge_id, user_id, place)
    select p_id, r.user_id, r.place
    from (
      select
        t.user_id,
        t.pts,
        rank() over (order by t.pts desc)::integer as place
      from (
        select
          s.user_id,
          sum(
            case when s.score <= 0 then 0
              else (array[5, 3, 2, 1])[least(s.pos, 4)]
            end
          ) as pts
        from (
          select
            q.user_id,
            q.score,
            rank() over (partition by q.metric order by q.score desc) as pos
          from (
            select
              cp.user_id,
              m as metric,
              challenge_metric_score(cp.user_id, m, v_ch.starts_at, v_ch.ends_at) as score
            from challenge_participants cp
            cross join unnest(v_ch.metrics) as m
            where cp.challenge_id = p_id and cp.status = 'joined'
          ) q
        ) s
        group by s.user_id
      ) t
    ) r
    where r.place <= 3 and r.pts > 0;
  end if;

  update challenges set finalized_at = now() where id = p_id;
end;
$$;

-- Contagem de 1º, 2º e 3º lugares de um usuário (eu, ou amigo com perfil não privado)
create or replace function public.challenge_medals(p_user uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_id uuid;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;
  if p_user is distinct from v_me and (
    not are_friends(v_me, p_user)
    or exists (select 1 from profiles where user_id = p_user and is_private)
  ) then
    raise exception 'not_found';
  end if;

  -- Fecha até 20 desafios pendentes por chamada (as próximas chamadas fecham o resto)
  for v_id in
    select ch.id
    from challenges ch
    join challenge_participants cp on cp.challenge_id = ch.id and cp.user_id = p_user and cp.status = 'joined'
    where ch.ends_at <= now() and ch.finalized_at is null
    order by ch.ends_at
    limit 20
  loop
    perform finalize_challenge(v_id);
  end loop;

  return (
    select jsonb_build_object(
      'first', count(*) filter (where place = 1),
      'second', count(*) filter (where place = 2),
      'third', count(*) filter (where place = 3)
    )
    from challenge_results
    where user_id = p_user
  );
end;
$$;

-- Criador exclui um desafio em andamento (desafio encerrado fica para manter as medalhas)
create or replace function public.delete_challenge(p_id uuid)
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

  select ends_at into v_ends from challenges where id = p_id and creator_id = v_me for update;
  if v_ends is null then
    raise exception 'not_found';
  end if;
  if v_ends <= now() then
    raise exception 'challenge_ended';
  end if;

  delete from challenges where id = p_id;
end;
$$;

-- Placar passa a informar se eu sou o criador (mostra o botão de excluir)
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
    'is_creator', v_ch.creator_id = v_me,
    'my_status', coalesce(v_status, 'discover'),
    'rows', v_rows
  );
end;
$$;

revoke execute on function public.finalize_challenge(uuid) from public, anon, authenticated;
revoke execute on function public.challenge_medals(uuid) from public, anon;
grant execute on function public.challenge_medals(uuid) to authenticated;
revoke execute on function public.delete_challenge(uuid) from public, anon;
grant execute on function public.delete_challenge(uuid) to authenticated;
