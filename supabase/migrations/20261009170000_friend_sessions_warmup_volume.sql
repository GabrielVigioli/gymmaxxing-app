-- Soma o volume de aquecimento por exercício, para o resumo do amigo bater com o do dono.
-- Mesmo controle de acesso da versão anterior.
create or replace function public.friend_sessions(p_friend uuid, p_limit integer default 200)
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

  select coalesce(jsonb_agg(s order by s.started_at desc), '[]'::jsonb)
  into v_result
  from (
    select
      ws.id,
      ws.workout_name,
      ws.started_at,
      ws.finished_at,
      (
        select coalesce(jsonb_agg(
          jsonb_build_object(
            'name', se.name,
            'muscle_group', se.muscle_group,
            -- Aquecimento fica fora de 'sets', mas entra no volume do resumo (como no treino original)
            'warmup_volume', (
              select coalesce(sum(ss.weight * ss.reps), 0)
              from session_sets ss
              where ss.session_exercise_id = se.id and ss.is_warmup
            ),
            'sets', (
              select coalesce(jsonb_agg(
                jsonb_build_object('weight', ss.weight, 'reps', ss.reps)
                order by ss.set_number
              ), '[]'::jsonb)
              from session_sets ss
              where ss.session_exercise_id = se.id and not ss.is_warmup
            )
          ) order by se.position
        ), '[]'::jsonb)
        from session_exercises se
        where se.session_id = ws.id
      ) as exercises
    from workout_sessions ws
    where ws.user_id = p_friend
    order by ws.started_at desc
    limit least(greatest(p_limit, 1), 200)
  ) s;

  return v_result;
end;
$$;

revoke execute on function public.friend_sessions(uuid, integer) from public, anon;
grant execute on function public.friend_sessions(uuid, integer) to authenticated;
