-- O treino se adapta à carga que a pessoa já levanta. Antes a meta de carga
-- (workout_exercises.target_weight) ficava no valor de quando o treino foi
-- montado: quem montou supino com 20 kg e já faz 30 kg seguia com meta 20 kg na
-- execução, nos detalhes do treino e na avaliação do coach.
--
-- Regra: ao salvar um treino, a maior carga de uma série de trabalho que bateu
-- todas as reps da meta limpas vira a nova meta do exercício. Só sobe.
-- session_exercises.target_weight continua guardando a meta daquele dia.

create or replace function public.save_workout_session(
  p_session_id uuid,
  p_workout_id uuid,
  p_workout_name text,
  p_started_at timestamptz,
  p_finished_at timestamptz,
  p_exercises jsonb,
  p_feeling smallint default null,
  p_notes text default null
)
returns uuid
language plpgsql
set search_path to 'public'
as $function$
declare
  v_exercise jsonb;
  v_position integer := 0;
  v_session_exercise_id uuid;
  v_template_exercise_id uuid;
  v_best numeric;
begin
  -- Reenvio depois de a conexão cair com o treino já salvo: não duplica
  if exists (select 1 from workout_sessions where id = p_session_id) then
    return p_session_id;
  end if;

  insert into workout_sessions (id, workout_id, workout_name, started_at, finished_at, feeling, notes)
  values (
    p_session_id,
    -- O treino pode ter sido apagado durante a sessão
    (select id from workouts where id = p_workout_id),
    p_workout_name,
    p_started_at,
    p_finished_at,
    -- Fora de 1..5 vira nulo: um valor estranho não barra o save
    case when p_feeling between 1 and 5 then p_feeling end,
    left(nullif(btrim(p_notes), ''), 1000)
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
    returning id, workout_exercise_id into v_session_exercise_id, v_template_exercise_id;

    insert into session_sets (
      session_exercise_id, set_number, weight, reps, rpe, completed_at, is_warmup, flag, flag_reps
    )
    select
      v_session_exercise_id,
      (s->>'set_number')::integer,
      (s->>'weight')::numeric,
      (s->>'reps')::integer,
      (s->>'rpe')::integer,
      (s->>'completed_at')::timestamptz,
      coalesce((s->>'is_warmup')::boolean, false),
      nullif(s->>'flag', ''),
      -- Só guarda contagem de parte da série; sem marca, ausente ou fora de
      -- 1..reps-1 fica nulo (série toda), para um valor estranho não barrar o save
      case
        when nullif(s->>'flag', '') is not null
          and (s->>'flag_reps')::integer between 1 and (s->>'reps')::integer - 1
        then (s->>'flag_reps')::integer
      end
    from jsonb_array_elements(coalesce(v_exercise->'sets', '[]'::jsonb)) as s;

    -- O treino acompanha a pessoa: a maior carga de uma série de trabalho com
    -- todas as reps da meta do treino limpas (sem ajuda, roubo ou meia rep)
    -- vira a meta do exercício. Só sobe: um dia ruim não derruba a meta
    if v_template_exercise_id is not null then
      select max(ss.weight) into v_best
      from session_sets ss
      join workout_exercises we on we.id = v_template_exercise_id
      where ss.session_exercise_id = v_session_exercise_id
        and not ss.is_warmup
        and ss.reps - case when ss.flag is null then 0 else coalesce(ss.flag_reps, ss.reps) end
          >= we.target_reps;

      update workout_exercises
      set target_weight = v_best
      where id = v_template_exercise_id
        and v_best > coalesce(target_weight, 0);
    end if;

    v_position := v_position + 1;
  end loop;

  return p_session_id;
end;
$function$;

-- Metas que já ficaram para trás: corrige com a mesma regra, olhando só as
-- últimas 8 semanas (carga de meses atrás pode não valer mais)
update public.workout_exercises we
set target_weight = best.weight
from (
  select se.workout_exercise_id, max(ss.weight) as weight
  from public.session_exercises se
  join public.workout_sessions ws on ws.id = se.session_id
  join public.workout_exercises t on t.id = se.workout_exercise_id
  join public.session_sets ss on ss.session_exercise_id = se.id
  where ws.started_at > now() - interval '8 weeks'
    and not ss.is_warmup
    and ss.reps - case when ss.flag is null then 0 else coalesce(ss.flag_reps, ss.reps) end
      >= t.target_reps
  group by se.workout_exercise_id
) best
where we.id = best.workout_exercise_id
  and best.weight > coalesce(we.target_weight, 0);

-- Rollback: recriar save_workout_session de 20261211100000_session_feeling_notes.sql
-- (as metas corrigidas ficam; não há como saber o valor antigo)
