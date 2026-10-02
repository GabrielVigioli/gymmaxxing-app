-- O banco recebeu a primeira versão de cardio_sessions (sem started_at/source).
-- Esta migração completa a tabela e aceita a origem 'gps'. Pode rodar de novo.
alter table public.cardio_sessions
  add column if not exists started_at timestamptz;

alter table public.cardio_sessions
  add column if not exists source text not null default 'manual';

alter table public.cardio_sessions
  drop constraint if exists cardio_sessions_source_check;

alter table public.cardio_sessions
  add constraint cardio_sessions_source_check
  check (source in ('manual', 'timer', 'gps'));

-- Rollback:
--   alter table public.cardio_sessions drop constraint if exists cardio_sessions_source_check;
--   alter table public.cardio_sessions drop column if exists source;
--   alter table public.cardio_sessions drop column if exists started_at;
