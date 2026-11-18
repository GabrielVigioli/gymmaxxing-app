-- Fase 5: exercícios personalizados e salvar treino (criar ou editar) numa transação só.
-- Rollback:
--   drop function if exists public.save_workout_template(uuid, text, jsonb, text[], integer);
--   drop table if exists public.custom_exercises;

create table if not exists public.custom_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 60),
  muscle_group text not null check (muscle_group in (
    'Chest', 'Lats', 'Traps', 'Lower Back', 'Shoulders', 'Biceps', 'Triceps',
    'Forearms', 'Quads', 'Hamstrings', 'Glutes', 'Adductors', 'Calves', 'Abs'
  )),
  equipment text not null default 'other' check (equipment in (
    'barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'band', 'bodyweight', 'other'
  )),
  created_at timestamptz not null default now()
);

-- Um nome por usuário, sem diferenciar maiúsculas
create unique index if not exists custom_exercises_user_name_key
  on public.custom_exercises (user_id, lower(name));

alter table public.custom_exercises enable row level security;

drop policy if exists "Users can view their own custom exercises" on public.custom_exercises;
create policy "Users can view their own custom exercises" on public.custom_exercises
  for select using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own custom exercises" on public.custom_exercises;
create policy "Users can insert their own custom exercises" on public.custom_exercises
  for insert with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own custom exercises" on public.custom_exercises;
create policy "Users can update their own custom exercises" on public.custom_exercises
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own custom exercises" on public.custom_exercises;
create policy "Users can delete their own custom exercises" on public.custom_exercises
  for delete using ((select auth.uid()) = user_id);

-- Cria ou edita um treino com todos os exercícios numa transação. Id que ainda
-- não existe (ou null) cria o treino.
-- Exercício cujo "id" já é do treino é atualizado e mantém o id (o histórico de
-- sessões aponta para ele); os outros são inseridos; os que saíram são apagados.
-- A ordem do array vira a coluna position.
create or replace function public.save_workout_template(
  p_workout_id uuid,
  p_name text,
  p_exercises jsonb,
  p_muscle_groups text[] default '{}',
  p_estimated_time integer default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_workout_id uuid := p_workout_id;
  v_exercise jsonb;
  v_position integer := 0;
  v_id uuid;
  v_kept uuid[] := '{}';
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if jsonb_typeof(p_exercises) is distinct from 'array'
     or jsonb_array_length(p_exercises) = 0 then
    raise exception 'workout needs at least one exercise' using errcode = '22023';
  end if;

  if v_workout_id is null then
    v_workout_id := gen_random_uuid();
  end if;

  update workouts
  set name = nullif(btrim(p_name), ''),
      muscle_groups = coalesce(p_muscle_groups, '{}'),
      estimated_time = p_estimated_time
  where id = v_workout_id and user_id = v_user;

  -- Treino novo. O app manda um id fixo, assim o reenvio depois de a conexão
  -- cair atualiza em vez de duplicar. Id de outro usuário falha na chave primária
  if not found then
    insert into workouts (id, user_id, name, muscle_groups, estimated_time, position)
    values (
      v_workout_id,
      v_user,
      nullif(btrim(p_name), ''),
      coalesce(p_muscle_groups, '{}'),
      p_estimated_time,
      -- Vai para o fim da lista
      (select coalesce(max(position) + 1, 0) from workouts where user_id = v_user)
    );
  end if;

  for v_exercise in select * from jsonb_array_elements(p_exercises) loop
    -- Comparação como texto: exercício novo chega com o id do catálogo ("bench-press")
    select id into v_id
    from workout_exercises
    where workout_id = v_workout_id and id::text = v_exercise->>'id';

    if v_id is null then
      insert into workout_exercises (
        workout_id, position, name, muscle_group,
        target_sets, target_reps, target_weight, rest_seconds
      )
      values (
        v_workout_id,
        v_position,
        v_exercise->>'name',
        v_exercise->>'muscle_group',
        (v_exercise->>'target_sets')::integer,
        (v_exercise->>'target_reps')::integer,
        (v_exercise->>'target_weight')::numeric,
        (v_exercise->>'rest_seconds')::integer
      )
      returning id into v_id;
    else
      update workout_exercises
      set position = v_position,
          name = v_exercise->>'name',
          muscle_group = v_exercise->>'muscle_group',
          target_sets = (v_exercise->>'target_sets')::integer,
          target_reps = (v_exercise->>'target_reps')::integer,
          target_weight = (v_exercise->>'target_weight')::numeric,
          rest_seconds = (v_exercise->>'rest_seconds')::integer
      where id = v_id;
    end if;

    v_kept := v_kept || v_id;
    v_position := v_position + 1;
  end loop;

  delete from workout_exercises
  where workout_id = v_workout_id and not (id = any (v_kept));

  return v_workout_id;
end;
$$;

revoke execute on function public.save_workout_template(uuid, text, jsonb, text[], integer) from public, anon;
grant execute on function public.save_workout_template(uuid, text, jsonb, text[], integer) to authenticated;
