-- Testes do banco: rodam no CI depois que todas as migrations são aplicadas num banco novo.
-- Tudo dentro de uma transação desfeita no fim; qualquer `raise exception` derruba o job.
-- Usuários: A (dono dos dados) e B (outro usuário, não é amigo de A).

begin;

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'a@test.local'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'b@test.local');

-- Age como A
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);
set local role authenticated;

insert into public.profiles (user_id, sex, birth_year) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'male', 1995);

-- Salvar treino: a mesma chamada duas vezes (retry depois de falha de rede) não duplica
do $$
declare
  v_payload jsonb := '[{"name":"Bench Press","muscle_group":"chest","target_sets":3,"target_reps":8,
    "target_weight":60,
    "sets":[{"set_number":1,"weight":60,"reps":8,"rpe":8,"completed_at":"2026-11-19T10:00:00Z"},
            {"set_number":2,"weight":60,"reps":7,"rpe":null,"completed_at":"2026-11-19T10:03:00Z"}]}]';
begin
  perform public.save_workout_session('cccccccc-0000-0000-0000-000000000003', null, 'Push',
    now() - interval '1 hour', now(), v_payload);
  perform public.save_workout_session('cccccccc-0000-0000-0000-000000000003', null, 'Push',
    now() - interval '1 hour', now(), v_payload);

  if (select count(*) from public.workout_sessions) <> 1 then
    raise exception 'retry duplicated the session';
  end if;
  if (select count(*) from public.session_exercises) <> 1 then
    raise exception 'retry duplicated the exercises';
  end if;
  if (select count(*) from public.session_sets) <> 2 then
    raise exception 'retry duplicated the sets';
  end if;
  -- Guarda o id do exercício de A para o teste de B (B não enxerga essa linha)
  perform set_config('test.a_exercise', (select id::text from public.session_exercises), true);
end $$;

-- Payload inválido não deixa sessão pela metade (transação única)
do $$
begin
  begin
    perform public.save_workout_session(
      'dddddddd-0000-0000-0000-000000000004', null, 'Broken',
      now() - interval '1 hour', now(),
      '[{"name":"Squat","muscle_group":"legs","target_sets":3,"target_reps":5,
         "sets":[{"set_number":1,"weight":100,"reps":5,"rpe":99,"completed_at":"2026-11-19T10:00:00Z"}]}]');
    raise exception 'invalid rpe was accepted';
  exception when check_violation then null;
  end;
  if exists (select 1 from public.workout_sessions where id = 'dddddddd-0000-0000-0000-000000000004') then
    raise exception 'failed save left a half-written session';
  end if;
end $$;

-- Age como B
select set_config('request.jwt.claims',
  '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}', true);

do $$
begin
  -- RLS: B não enxerga nada de A
  if exists (select 1 from public.workout_sessions)
    or exists (select 1 from public.session_exercises)
    or exists (select 1 from public.session_sets)
    or exists (select 1 from public.profiles) then
    raise exception 'B can read rows owned by A';
  end if;

  -- RLS: B não altera nem apaga dados de A (as linhas ficam invisíveis, nada muda)
  update public.profiles set birth_year = 1900;
  delete from public.workout_sessions;

  -- RLS: B não grava em nome de A
  begin
    insert into public.workout_sessions (user_id, workout_name, started_at, finished_at)
    values ('aaaaaaaa-0000-0000-0000-000000000001', 'forged', now(), now());
    raise exception 'B inserted a session for A';
  exception when insufficient_privilege then null;
  end;

  -- RLS: B não planta exercício nem série na sessão de A (o id vaza por friend_sessions)
  begin
    insert into public.session_exercises (session_id, position, name, muscle_group, target_sets, target_reps)
    values ('cccccccc-0000-0000-0000-000000000003', 9, 'Planted', 'chest', 1, 1);
    raise exception 'B planted an exercise in the session of A';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.session_sets (session_exercise_id, set_number, weight, reps, completed_at)
    values (current_setting('test.a_exercise')::uuid, 9, 500, 1, now());
    raise exception 'B planted a set in the exercise of A';
  exception when insufficient_privilege then null;
  end;

  -- Reusar o id da sessão de A não "confirma" o save de B nem mexe na sessão de A
  begin
    perform public.save_workout_session(
      'cccccccc-0000-0000-0000-000000000003', null, 'Hijack', now(), now(), '[]');
    raise exception 'B reused the session id of A';
  exception when unique_violation then null;
  end;

  -- Funções de amigos recusam quem não é amigo
  begin
    perform public.friend_sessions('aaaaaaaa-0000-0000-0000-000000000001');
    raise exception 'friend_sessions returned data to a non-friend';
  exception when others then
    if sqlerrm <> 'not_friends' then raise; end if;
  end;
end $$;

-- De volta como A: nada do que B tentou mudou os dados
select set_config('request.jwt.claims',
  '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}', true);

do $$
begin
  if (select birth_year from public.profiles) <> 1995 then
    raise exception 'B changed the profile of A';
  end if;
  if (select count(*) from public.workout_sessions) <> 1 then
    raise exception 'B deleted the session of A';
  end if;
  if (select workout_name from public.workout_sessions) <> 'Push' then
    raise exception 'B changed the session of A';
  end if;
  if (select count(*) from public.session_exercises) <> 1 or (select count(*) from public.session_sets) <> 2 then
    raise exception 'B added rows to the session of A';
  end if;
end $$;

-- Anônimo (sem login) não lê nada
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;

do $$
begin
  if exists (select 1 from public.workout_sessions) or exists (select 1 from public.profiles) then
    raise exception 'anon can read private rows';
  end if;
-- Sem grant para anon também é seguro
exception when insufficient_privilege then null;
end $$;

rollback;
