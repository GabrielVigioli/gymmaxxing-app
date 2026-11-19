-- Editar um treino já feito: troca exercícios e séries da sessão numa transação.
-- A linha de workout_sessions fica como está (datas, nome, vínculo com o treino),
-- então feed, ranking e desafios, que calculam tudo na hora a partir destas
-- tabelas, passam a ver os números novos sem nada a recalcular.
-- p_exercises tem o mesmo formato de save_workout_session (com notes e is_warmup);
-- séries sem completed_at (adicionadas na edição) recebem o finished_at da sessão.
create or replace function public.update_workout_session(
  p_session_id uuid,
  p_exercises jsonb
)
returns uuid
language plpgsql
security invoker
set search_path to 'public'
as $function$
declare
  v_finished_at timestamptz;
  v_exercise jsonb;
  v_position integer := 0;
  v_session_exercise_id uuid;
begin
  -- Só o dono edita. Sem "for update": com RLS ele exige política de UPDATE em
  -- workout_sessions, que não existe, e a sessão sempre pareceria não encontrada
  select finished_at into v_finished_at
  from workout_sessions
  where id = p_session_id and user_id = auth.uid();

  if not found then
    raise exception 'Session not found' using errcode = 'P0002';
  end if;

  if jsonb_typeof(p_exercises) is distinct from 'array' then
    raise exception 'p_exercises must be an array' using errcode = '22023';
  end if;

  -- Séries primeiro, sem depender do ON DELETE CASCADE
  delete from session_sets
  where session_exercise_id in (
    select id from session_exercises where session_id = p_session_id
  );
  delete from session_exercises where session_id = p_session_id;

  for v_exercise in select * from jsonb_array_elements(p_exercises) loop
    insert into session_exercises (
      session_id, workout_exercise_id, position, name, muscle_group,
      target_sets, target_reps, target_weight, notes
    )
    values (
      p_session_id,
      -- O exercício pode ter saído do treino desde então
      (select id from workout_exercises
        where id = nullif(v_exercise->>'workout_exercise_id', '')::uuid),
      v_position,
      v_exercise->>'name',
      v_exercise->>'muscle_group',
      (v_exercise->>'target_sets')::integer,
      (v_exercise->>'target_reps')::integer,
      (v_exercise->>'target_weight')::numeric,
      left(nullif(btrim(v_exercise->>'notes'), ''), 1000)
    )
    returning id into v_session_exercise_id;

    insert into session_sets (
      session_exercise_id, set_number, weight, reps, rpe, completed_at, is_warmup
    )
    select
      v_session_exercise_id,
      (s->>'set_number')::integer,
      (s->>'weight')::numeric,
      (s->>'reps')::integer,
      (s->>'rpe')::integer,
      coalesce((s->>'completed_at')::timestamptz, v_finished_at),
      coalesce((s->>'is_warmup')::boolean, false)
    from jsonb_array_elements(coalesce(v_exercise->'sets', '[]'::jsonb)) as s;

    v_position := v_position + 1;
  end loop;

  return p_session_id;
end;
$function$;

revoke execute on function public.update_workout_session(uuid, jsonb) from public, anon;
grant execute on function public.update_workout_session(uuid, jsonb) to authenticated;

-- Rollback:
--   drop function if exists public.update_workout_session(uuid, jsonb);
