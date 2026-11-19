-- Objetivo de treino vira lista: dá para querer força e músculo ao mesmo tempo.
-- training_goal (texto) passa a training_goals (text[]); o valor antigo vira lista de um item.
-- Rollback:
--   alter table public.profiles drop constraint if exists profiles_training_goals_check;
--   alter table public.profiles alter column training_goals type text using training_goals[1];
--   alter table public.profiles rename column training_goals to training_goal;
--   alter table public.profiles add constraint profiles_training_goal_check
--     check (training_goal in ('strength', 'hypertrophy', 'fat_loss', 'general'));

alter table public.profiles drop constraint if exists profiles_training_goal_check;
alter table public.profiles rename column training_goal to training_goals;
alter table public.profiles alter column training_goals type text[]
  using case when training_goals is null then null else array[training_goals] end;
alter table public.profiles add constraint profiles_training_goals_check
  check (training_goals <@ array['strength', 'hypertrophy', 'fat_loss', 'general']::text[]);
