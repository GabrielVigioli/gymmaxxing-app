-- Histórico de peso corporal: um valor por dia (registrar de novo no mesmo dia substitui)
create table if not exists public.body_weights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weight_kg numeric not null check (weight_kg > 0 and weight_kg < 700),
  measured_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (user_id, measured_on)
);

alter table public.body_weights enable row level security;

create policy "Users can view their own body weights" on public.body_weights
  for select using ((select auth.uid()) = user_id);
create policy "Users can insert their own body weights" on public.body_weights
  for insert with check ((select auth.uid()) = user_id);
create policy "Users can update their own body weights" on public.body_weights
  for update using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Users can delete their own body weights" on public.body_weights
  for delete using ((select auth.uid()) = user_id);

-- O peso que já está no perfil vira o primeiro registro
insert into public.body_weights (user_id, weight_kg, measured_on)
select user_id, weight_kg, updated_at::date
from public.profiles
where weight_kg is not null
on conflict (user_id, measured_on) do nothing;
