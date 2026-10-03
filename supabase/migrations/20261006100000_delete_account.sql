-- delete_account já existia no banco, criada fora das migrations.
-- Este arquivo só registra a versão atual no repositório.
-- body_weights, body_measurements, cardio_sessions, session_exercises e
-- session_sets são apagados por ON DELETE CASCADE a partir de auth.users.
-- workouts não tem FK para auth.users, por isso é apagado aqui.
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Not authenticated';
  end if;

  delete from workout_sessions where user_id = current_user_id;
  delete from workout_exercises
    where workout_id in (select id from workouts where user_id = current_user_id);
  delete from workouts where user_id = current_user_id;
  delete from profiles where user_id = current_user_id;
  delete from auth.users where id = current_user_id;
end;
$$;

revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
