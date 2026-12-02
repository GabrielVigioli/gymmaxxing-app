-- Como a série foi feita quando não foi limpa: com ajuda (parceiro/spotter),
-- com um pouco de roubo ou com meias reps. Nulo = série normal. A progressão
-- trata série marcada como reps não batidas.
alter table public.session_sets
  add column if not exists flag text
  check (flag in ('assisted', 'cheat', 'partial'));

-- save_workout_session e update_workout_session passam a gravar flag (cada série
-- do JSON pode trazer "flag"; ausente vira nulo). O resto continua igual.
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
set search_path to 'public'
as $function$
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
      target_sets, target_reps, target_weight, notes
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
      (v_exercise->>'target_weight')::numeric,
      left(nullif(btrim(v_exercise->>'notes'), ''), 1000)
    )
    returning id into v_session_exercise_id;

    insert into session_sets (
      session_exercise_id, set_number, weight, reps, rpe, completed_at, is_warmup, flag
    )
    select
      v_session_exercise_id,
      (s->>'set_number')::integer,
      (s->>'weight')::numeric,
      (s->>'reps')::integer,
      (s->>'rpe')::integer,
      (s->>'completed_at')::timestamptz,
      coalesce((s->>'is_warmup')::boolean, false),
      nullif(s->>'flag', '')
    from jsonb_array_elements(coalesce(v_exercise->'sets', '[]'::jsonb)) as s;

    v_position := v_position + 1;
  end loop;

  return p_session_id;
end;
$function$;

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
      session_exercise_id, set_number, weight, reps, rpe, completed_at, is_warmup, flag
    )
    select
      v_session_exercise_id,
      (s->>'set_number')::integer,
      (s->>'weight')::numeric,
      (s->>'reps')::integer,
      (s->>'rpe')::integer,
      coalesce((s->>'completed_at')::timestamptz, v_finished_at),
      coalesce((s->>'is_warmup')::boolean, false),
      nullif(s->>'flag', '')
    from jsonb_array_elements(coalesce(v_exercise->'sets', '[]'::jsonb)) as s;

    v_position := v_position + 1;
  end loop;

  return p_session_id;
end;
$function$;

-- Rollback:
--   alter table public.session_sets drop column if exists flag;
--   (e restaurar save_workout_session de 20261118100000_session_exercise_notes.sql
--    e update_workout_session de 20261118110000_update_workout_session.sql)
