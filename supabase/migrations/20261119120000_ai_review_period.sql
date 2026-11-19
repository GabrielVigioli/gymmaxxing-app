-- Período analisado (em dias, 0 = histórico inteiro) em cada análise por IA.
-- O chat usa o mesmo período.
-- Rollback:
--   alter table public.ai_reviews drop column if exists period_days;

alter table public.ai_reviews
  add column if not exists period_days smallint not null default 30
  check (period_days between 0 and 365);
