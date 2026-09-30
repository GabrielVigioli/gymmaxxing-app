-- Salva sessão, exercícios e séries numa transação só: ou salva tudo, ou nada
create or replace function public.save_workout_session(
  p_session_id uuid,
  p_workout_id uuid,
  p_workout_name text,
  p_started_at timestamptz,
  p_finished_at timestamptz,
  p_exercises jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_exercise jsonb;
  v_position integer := 0;
  v_session_exercise_id uuid;
begin
  -- Reenvio depois de a conexão cair com o treino já salvo: não duplica
  if exists (select 1 from workout_sessions where id = p_session_id) then
    return p_session_id;
  end if;

  insert into workout_sessions (id, workout_id, workout_name, started_at, finished_at)
  values (
    p_session_id,
    -- O treino pode ter sido apagado durante a sessão
    (select id from workouts where id = p_workout_id),
    p_workout_name,
    p_started_at,
    p_finished_at
  );

  for v_exercise in select * from jsonb_array_elements(p_exercises) loop
    insert into session_exercises (
      session_id, workout_exercise_id, position, name, muscle_group,
      target_sets, target_reps, target_weight
    )
    values (
      p_session_id,
      -- O exercício pode ter saído do treino durante a sessão
      (select id from workout_exercises
        where id = nullif(v_exercise->>'workout_exercise_id', '')::uuid),
      v_position,
      v_exercise->>'name',
      v_exercise->>'muscle_group',
      (v_exercise->>'target_sets')::integer,
      (v_exercise->>'target_reps')::integer,
      (v_exercise->>'target_weight')::numeric
    )
    returning id into v_session_exercise_id;

    insert into session_sets (
      session_exercise_id, set_number, weight, reps, rpe, completed_at
    )
    select
      v_session_exercise_id,
      (s->>'set_number')::integer,
      (s->>'weight')::numeric,
      (s->>'reps')::integer,
      (s->>'rpe')::integer,
      (s->>'completed_at')::timestamptz
    from jsonb_array_elements(coalesce(v_exercise->'sets', '[]'::jsonb)) as s;

    v_position := v_position + 1;
  end loop;

  return p_session_id;
end;
$$;

revoke execute on function public.save_workout_session(uuid, uuid, text, timestamptz, timestamptz, jsonb) from public, anon;
grant execute on function public.save_workout_session(uuid, uuid, text, timestamptz, timestamptz, jsonb) to authenticated;
