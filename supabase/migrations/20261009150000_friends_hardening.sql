-- Limites de séries/repetições: valores gigantes travavam a tela de execução
-- (inclusive de quem copia o treino de um amigo). Batem com o maxLength dos inputs.
alter table public.workout_exercises
  add constraint workout_exercises_target_sets_range check (target_sets between 1 and 99),
  add constraint workout_exercises_target_reps_range check (target_reps between 1 and 999);

-- Mesmo payload de antes, mas limitado aos primeiros 50 treinos
create or replace function public.friend_workouts(p_friend uuid)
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
  if not are_friends(v_me, p_friend) then
    raise exception 'not_friends';
  end if;
  if exists (select 1 from profiles where user_id = p_friend and is_private) then
    raise exception 'private_profile';
  end if;

  select coalesce(jsonb_agg(w order by w.position, w.created_at), '[]'::jsonb)
  into v_result
  from (
    select
      wo.id,
      wo.name,
      wo.position,
      wo.created_at,
      wo.muscle_groups,
      (
        select coalesce(jsonb_agg(
          jsonb_build_object(
            'name', we.name,
            'muscle_group', we.muscle_group,
            'target_sets', we.target_sets,
            'target_reps', we.target_reps,
            'rest_seconds', we.rest_seconds
          ) order by we.position
        ), '[]'::jsonb)
        from workout_exercises we
        where we.workout_id = wo.id
      ) as exercises
    from workouts wo
    where wo.user_id = p_friend
    order by wo.position, wo.created_at
    limit 50
  ) w;

  return v_result;
end;
$$;

revoke execute on function public.friend_workouts(uuid) from public, anon;
grant execute on function public.friend_workouts(uuid) to authenticated;

-- Pedido cruzado simultâneo: quem perde a corrida aceita o pedido do outro,
-- em vez de deixar os dois esperando um pedido que já é mútuo
create or replace function public.send_friend_request(p_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_target uuid;
  v_row friendships;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  select user_id into v_target
  from profiles
  where username = lower(trim(coalesce(p_username, '')));

  if v_target is null or v_target = v_me then
    raise exception 'not_found';
  end if;

  select * into v_row
  from friendships
  where least(requester_id, addressee_id) = least(v_me, v_target)
    and greatest(requester_id, addressee_id) = greatest(v_me, v_target);

  if found then
    -- Pedido cruzado: o alvo já tinha pedido para mim, então vira amizade
    if v_row.status = 'pending' and v_row.requester_id = v_target then
      update friendships set status = 'accepted' where id = v_row.id;
      return 'accepted';
    end if;
    return v_row.status;
  end if;

  begin
    insert into friendships (requester_id, addressee_id) values (v_me, v_target);
  exception
    when unique_violation then
      update friendships set status = 'accepted'
      where requester_id = v_target and addressee_id = v_me and status = 'pending';
  end;

  return (
    select status from friendships
    where least(requester_id, addressee_id) = least(v_me, v_target)
      and greatest(requester_id, addressee_id) = greatest(v_me, v_target)
  );
end;
$$;
