-- AI coach v2:
-- 1. Perfil de treino (objetivo, experiência, equipamento, lesões) para o coach
--    montar o plano sabendo o que a pessoa quer e pode fazer.
-- 2. ai_reviews.structured: a análise em JSON (resumo, nota, 3 ações, plano) para
--    o app mostrar em cartões e criar a rotina do plano. content segue em markdown
--    (histórico, chat e app antigo).
-- 3. ai_best_sets: melhor série por exercício numa consulta só (antes eram até 20
--    páginas de séries baixadas pela função).
-- Rollback:
--   drop function if exists public.ai_best_sets(uuid);
--   alter table public.ai_reviews drop column if exists structured;
--   alter table public.profiles drop column if exists training_goal,
--     drop column if exists experience, drop column if exists equipment,
--     drop column if exists injuries;

alter table public.profiles
  add column if not exists training_goal text
    check (training_goal in ('strength', 'hypertrophy', 'fat_loss', 'general')),
  add column if not exists experience text
    check (experience in ('beginner', 'intermediate', 'advanced')),
  add column if not exists equipment text
    check (equipment in ('full_gym', 'home_gym', 'bodyweight')),
  add column if not exists injuries text
    check (char_length(injuries) <= 300);

alter table public.ai_reviews
  add column if not exists structured jsonb;

-- Maior 1RM estimado (Epley, até 12 reps) e mais reps por exercício.
-- Só a função ai-review chama (chave de serviço); ninguém do app
create or replace function public.ai_best_sets(p_user_id uuid)
returns table (name text, weight numeric, reps integer, e1rm numeric, completed_at timestamptz, max_reps integer)
language sql
stable
set search_path = ''
as $$
  with sets as (
    select
      e.name,
      s.weight::numeric as weight,
      s.reps,
      s.completed_at,
      case
        when s.reps = 1 then s.weight::numeric
        when s.reps between 2 and 12 then s.weight::numeric * (1 + s.reps / 30.0)
        else 0
      end as e1rm
    from public.session_sets s
    join public.session_exercises e on e.id = s.session_exercise_id
    where s.user_id = p_user_id and not s.is_warmup
  )
  select distinct on (name)
    name, weight, reps, round(e1rm, 1), completed_at,
    (max(reps) over (partition by name))::integer
  from sets
  order by name, e1rm desc, completed_at desc
$$;

revoke execute on function public.ai_best_sets(uuid) from public, anon, authenticated;
grant execute on function public.ai_best_sets(uuid) to service_role;
