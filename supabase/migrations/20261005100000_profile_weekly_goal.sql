-- Meta semanal (treinos por semana) no perfil, para a sequência de semanas
-- sobreviver à troca de aparelho. 0 = sem meta. O lembrete continua só no aparelho.
-- Rollback: alter table public.profiles drop column if exists weekly_goal;
alter table public.profiles
  add column if not exists weekly_goal smallint not null default 0
  check (weekly_goal between 0 and 7);
