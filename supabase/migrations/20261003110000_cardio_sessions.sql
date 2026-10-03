-- Cardio gravado no cronômetro do app (ou lançado depois à mão): tipo, tempo em
-- movimento e distância opcional. Sem calorias. started_at guarda quando o
-- cronômetro começou; source diz como o registro nasceu.
create table if not exists public.cardio_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  performed_on date not null default current_date,
  started_at timestamptz,
  source text not null default 'manual' check (source in ('manual', 'timer')),
  kind text not null
    check (kind in ('run', 'walk', 'bike', 'row', 'elliptical', 'swim', 'other')),
  duration_seconds integer not null check (duration_seconds between 60 and 86400),
  distance_m numeric check (distance_m is null or distance_m between 10 and 1000000),
  created_at timestamptz not null default now()
);

create index if not exists cardio_sessions_user_day_idx
  on public.cardio_sessions (user_id, performed_on desc);

alter table public.cardio_sessions enable row level security;

drop policy if exists "Users can view their own cardio" on public.cardio_sessions;
create policy "Users can view their own cardio"
  on public.cardio_sessions for select
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own cardio" on public.cardio_sessions;
create policy "Users can insert their own cardio"
  on public.cardio_sessions for insert
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own cardio" on public.cardio_sessions;
create policy "Users can update their own cardio"
  on public.cardio_sessions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own cardio" on public.cardio_sessions;
create policy "Users can delete their own cardio"
  on public.cardio_sessions for delete
  using ((select auth.uid()) = user_id);

-- Rollback:
--   drop table if exists public.cardio_sessions;
