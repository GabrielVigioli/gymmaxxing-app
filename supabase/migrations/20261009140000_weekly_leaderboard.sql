-- Ranking da semana entre você e seus amigos aceitos. Conta treinos e volume
-- (sem aquecimento) de p_week_start até 7 dias depois. Amigo privado não entra;
-- você aparece mesmo se for privado.
create or replace function public.weekly_leaderboard(p_week_start timestamptz)
returns table (user_id uuid, username text, workouts integer, volume numeric, is_me boolean)
language sql
stable
security definer
set search_path = public
as $$
  with me as (select auth.uid() as id),
  participants as (
    select (select id from me) as uid
    where (select id from me) is not null
    union
    select case when f.requester_id = (select id from me) then f.addressee_id else f.requester_id end
    from friendships f
    where f.status = 'accepted'
      and (select id from me) in (f.requester_id, f.addressee_id)
  ),
  visible as (
    select p.uid
    from participants p
    join profiles pr on pr.user_id = p.uid
    where p.uid = (select id from me) or not pr.is_private
  )
  select
    v.uid,
    pr.username::text,
    coalesce(count(distinct ws.id), 0)::integer,
    coalesce(sum(ss.weight * ss.reps), 0)::numeric,
    v.uid = (select id from me)
  from visible v
  join profiles pr on pr.user_id = v.uid
  left join workout_sessions ws
    on ws.user_id = v.uid
   and ws.started_at >= p_week_start
   and ws.started_at < p_week_start + interval '7 days'
  left join session_exercises se on se.session_id = ws.id
  left join session_sets ss on ss.session_exercise_id = se.id and not ss.is_warmup
  group by v.uid, pr.username
  order by 3 desc, 4 desc, 2;
$$;

revoke execute on function public.weekly_leaderboard(timestamptz) from public, anon;
grant execute on function public.weekly_leaderboard(timestamptz) to authenticated;
