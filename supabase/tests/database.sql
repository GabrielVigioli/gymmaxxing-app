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

-- Sentimento e nota do treino: gravados quando válidos, nulos quando não.
-- Desfeito no fim (o resto do arquivo conta uma sessão só)
do $$
begin
  begin
    perform public.save_workout_session('dddddddd-0000-0000-0000-000000000004', null, 'Livre',
      now() - interval '1 hour', now(), '[]', 2::smallint, '  dormi 4h  ');
    if (select feeling from public.workout_sessions where id = 'dddddddd-0000-0000-0000-000000000004') <> 2
      or (select notes from public.workout_sessions where id = 'dddddddd-0000-0000-0000-000000000004') <> 'dormi 4h' then
      raise exception 'feeling/notes not saved';
    end if;
    perform public.save_workout_session('eeeeeeee-0000-0000-0000-000000000005', null, 'Livre',
      now() - interval '1 hour', now(), '[]', 9::smallint, '   ');
    if exists (select 1 from public.workout_sessions where id = 'eeeeeeee-0000-0000-0000-000000000005'
      and (feeling is not null or notes is not null)) then
      raise exception 'invalid feeling or blank notes were saved';
    end if;
    raise exception 'feeling_test_done';
  exception when raise_exception then
    if sqlerrm <> 'feeling_test_done' then raise; end if;
  end;
end $$;

-- Meta de carga acompanha a pessoa: sobe para a maior carga com todas as reps
-- limpas; reps a menos, série com ajuda ou meia rep não contam; nunca desce.
-- Desfeito no fim (o resto do arquivo conta uma sessão só)
do $$
declare
  v_payload jsonb;
begin
  begin
    insert into public.workouts (id, name, user_id)
    values ('ffffffff-0000-0000-0000-000000000006', 'Peito', 'aaaaaaaa-0000-0000-0000-000000000001');
    insert into public.workout_exercises (id, workout_id, name, muscle_group, target_sets, target_reps, target_weight)
    values ('ffffffff-0000-0000-0000-000000000007', 'ffffffff-0000-0000-0000-000000000006',
      'Bench Press', 'Chest', 3, 10, 20);

    v_payload := '[{"workout_exercise_id":"ffffffff-0000-0000-0000-000000000007","name":"Bench Press",
      "muscle_group":"Chest","target_sets":3,"target_reps":10,"target_weight":20,
      "sets":[{"completed_at":"2026-11-19T10:00:00Z","set_number":1,"weight":50,"reps":10,"is_warmup":true},
              {"completed_at":"2026-11-19T10:00:00Z","set_number":1,"weight":30,"reps":10},
              {"completed_at":"2026-11-19T10:00:00Z","set_number":2,"weight":35,"reps":8},
              {"completed_at":"2026-11-19T10:00:00Z","set_number":3,"weight":40,"reps":10,"flag":"assisted"},
              {"completed_at":"2026-11-19T10:00:00Z","set_number":4,"weight":37.5,"reps":10,"flag":"partial","flag_reps":2}]}]';
    perform public.save_workout_session('ffffffff-0000-0000-0000-000000000008', 'ffffffff-0000-0000-0000-000000000006',
      'Peito', now() - interval '1 hour', now(), v_payload);
    if (select target_weight from public.workout_exercises where id = 'ffffffff-0000-0000-0000-000000000007') <> 30 then
      raise exception 'target weight did not follow the clean working sets';
    end if;

    v_payload := '[{"workout_exercise_id":"ffffffff-0000-0000-0000-000000000007","name":"Bench Press",
      "muscle_group":"Chest","target_sets":3,"target_reps":10,"target_weight":30,
      "sets":[{"completed_at":"2026-11-19T10:00:00Z","set_number":1,"weight":25,"reps":10}]}]';
    perform public.save_workout_session('ffffffff-0000-0000-0000-000000000009', 'ffffffff-0000-0000-0000-000000000006',
      'Peito', now() - interval '30 minutes', now(), v_payload);
    if (select target_weight from public.workout_exercises where id = 'ffffffff-0000-0000-0000-000000000007') <> 30 then
      raise exception 'a lighter day lowered the target weight';
    end if;
    raise exception 'target_test_done';
  exception when raise_exception then
    if sqlerrm <> 'target_test_done' then raise; end if;
  end;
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
