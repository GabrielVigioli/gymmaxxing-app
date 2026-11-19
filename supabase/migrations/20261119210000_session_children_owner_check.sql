-- Exercícios e séries só entram em sessão que é sua.
-- Antes a policy só conferia user_id da linha nova; como FK ignora RLS, alguém que sabia
-- o id da sessão de um amigo (friend_sessions devolve) podia plantar exercícios/séries
-- nela e mexer no volume e nos PRs dele em ranking e desafios, sem ele ver as linhas.
-- save_workout_session e update_workout_session criam a sessão antes na mesma transação,
-- então continuam passando.

drop policy if exists "Users can insert their own session exercises" on public.session_exercises;
create policy "Users can insert their own session exercises" on public.session_exercises
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.workout_sessions s
      where s.id = session_id and s.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert their own sets" on public.session_sets;
create policy "Users can insert their own sets" on public.session_sets
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.session_exercises e
      where e.id = session_exercise_id and e.user_id = auth.uid()
    )
  );

-- Peso negativo ou reps absurdas distorcem volume e PRs
alter table public.session_sets
  drop constraint if exists session_sets_values_sane;
alter table public.session_sets
  add constraint session_sets_values_sane check (weight >= 0 and reps between 0 and 999);

-- Rollback:
--   alter table public.session_sets drop constraint session_sets_values_sane;
--   recriar as duas policies só com (auth.uid() = user_id), como em 20260930170000_base_schema.sql
