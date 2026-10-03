-- Medidas corporais (cm): um registro por dia; registrar de novo no mesmo dia atualiza só os campos enviados.
-- Rollback: drop table if exists public.body_measurements;
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  measured_on date not null default current_date,
  waist_cm numeric check (waist_cm between 5 and 300),
  chest_cm numeric check (chest_cm between 5 and 300),
  hips_cm numeric check (hips_cm between 5 and 300),
  neck_cm numeric check (neck_cm between 5 and 300),
  arm_cm numeric check (arm_cm between 5 and 300),
  thigh_cm numeric check (thigh_cm between 5 and 300),
  calf_cm numeric check (calf_cm between 5 and 300),
  created_at timestamptz not null default now(),
  unique (user_id, measured_on),
  -- pelo menos uma medida preenchida
  check (num_nonnulls(waist_cm, chest_cm, hips_cm, neck_cm, arm_cm, thigh_cm, calf_cm) >= 1)
);

alter table public.body_measurements enable row level security;

drop policy if exists "Users can view their own body measurements" on public.body_measurements;
create policy "Users can view their own body measurements" on public.body_measurements
  for select using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert their own body measurements" on public.body_measurements;
create policy "Users can insert their own body measurements" on public.body_measurements
  for insert with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own body measurements" on public.body_measurements;
create policy "Users can update their own body measurements" on public.body_measurements
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own body measurements" on public.body_measurements;
create policy "Users can delete their own body measurements" on public.body_measurements
  for delete using ((select auth.uid()) = user_id);
