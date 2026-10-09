-- Treinos (planos) de um amigo, para ver e copiar. Só amigos aceitos; privado é recusado.
-- Não devolve target_weight: a carga do outro não vale para quem copia.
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
  ) w;

  return v_result;
end;
$$;

revoke execute on function public.friend_workouts(uuid) from public, anon;
grant execute on function public.friend_workouts(uuid) to authenticated;
