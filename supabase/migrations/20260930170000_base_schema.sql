-- Schema base: tabelas criadas pelo painel do Supabase antes das migrations existirem.
-- Reconstruído do banco de produção no estado ANTERIOR às migrations seguintes
-- (sem workouts.position, rest_seconds, is_warmup, weekly_goal, username, is_private,
-- notes e os checks adicionados depois), para que todas rodem em sequência num banco novo.
-- Idempotente: rodar de novo num banco que já tem as tabelas não muda nada.

-- Perfil (um por usuário)
create table if not exists public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  sex text check (sex = any (array['male', 'female'])),
  birth_year integer,
  height_cm numeric,
  weight_kg numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unit_system text not null default 'metric' check (unit_system = any (array['metric', 'imperial']))
);

-- Treinos (modelos que a pessoa monta)
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  name text default '',
  muscle_groups text[] not null default '{}',
  estimated_time integer,
  created_at timestamptz not null default now(),
  user_id uuid not null
);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null default gen_random_uuid() references public.workouts (id) on delete cascade,
  name text not null,
  muscle_group text not null,
  target_sets integer not null,
  target_reps integer not null,
  target_weight numeric,
  created_at timestamptz not null default now(),
  position integer not null default 0
);

-- Sessões executadas (histórico); gravadas pela RPC save_workout_session
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id uuid references public.workouts (id) on delete set null,
  workout_name text not null,
  started_at timestamptz not null,
  finished_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists public.session_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  workout_exercise_id uuid references public.workout_exercises (id) on delete set null,
  position integer not null,
  name text not null,
  muscle_group text not null,
  target_sets integer not null,
  target_reps integer not null,
  target_weight numeric,
  created_at timestamptz not null default now()
);

create table if not exists public.session_sets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_exercise_id uuid not null references public.session_exercises (id) on delete cascade,
  set_number integer not null,
  weight numeric not null,
  reps integer not null,
  rpe integer not null check (rpe >= 1 and rpe <= 10),
  completed_at timestamptz not null
);

create index if not exists workout_sessions_user_id_started_at_idx
  on public.workout_sessions (user_id, started_at desc);
create index if not exists session_exercises_session_id_idx
  on public.session_exercises (session_id);
create index if not exists session_sets_session_exercise_id_idx
  on public.session_sets (session_exercise_id);

-- RLS: cada usuário só enxerga e altera os próprios dados
alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.session_exercises enable row level security;
alter table public.session_sets enable row level security;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile" on public.profiles
  for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile" on public.profiles
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Enable users to view their own data only" on public.workouts;
create policy "Enable users to view their own data only" on public.workouts
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert their on workouts" on public.workouts;
create policy "Users can insert their on workouts" on public.workouts
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "Users can update their own workouts" on public.workouts;
create policy "Users can update their own workouts" on public.workouts
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own workouts" on public.workouts;
create policy "Users can delete their own workouts" on public.workouts
  for delete to authenticated using (user_id = (select auth.uid()));

-- Exercícios do treino não têm user_id: a posse vem do treino pai
drop policy if exists "Users can view their own workout exercises" on public.workout_exercises;
create policy "Users can view their own workout exercises" on public.workout_exercises
  for select to authenticated using (exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id and workouts.user_id = (select auth.uid())));
drop policy if exists "Users can create their own workout exercises" on public.workout_exercises;
create policy "Users can create their own workout exercises" on public.workout_exercises
  for insert to authenticated with check (exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id and workouts.user_id = (select auth.uid())));
drop policy if exists "Users can update their own workout exercises" on public.workout_exercises;
create policy "Users can update their own workout exercises" on public.workout_exercises
  for update to authenticated
  using (exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id and workouts.user_id = (select auth.uid())))
  with check (exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id and workouts.user_id = (select auth.uid())));
drop policy if exists "Users can delete their own workout exercises" on public.workout_exercises;
create policy "Users can delete their own workout exercises" on public.workout_exercises
  for delete to authenticated using (exists (
    select 1 from public.workouts
    where workouts.id = workout_exercises.workout_id and workouts.user_id = (select auth.uid())));

-- Histórico não tem policy de update: sessões salvas não são editadas
drop policy if exists "Users can view their own sessions" on public.workout_sessions;
create policy "Users can view their own sessions" on public.workout_sessions
  for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own sessions" on public.workout_sessions;
create policy "Users can insert their own sessions" on public.workout_sessions
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own sessions" on public.workout_sessions;
create policy "Users can delete their own sessions" on public.workout_sessions
  for delete using (auth.uid() = user_id);

drop policy if exists "Users can view their own session exercises" on public.session_exercises;
create policy "Users can view their own session exercises" on public.session_exercises
  for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own session exercises" on public.session_exercises;
create policy "Users can insert their own session exercises" on public.session_exercises
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own session exercises" on public.session_exercises;
create policy "Users can delete their own session exercises" on public.session_exercises
  for delete using (auth.uid() = user_id);

drop policy if exists "Users can view their own sets" on public.session_sets;
create policy "Users can view their own sets" on public.session_sets
  for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own sets" on public.session_sets;
create policy "Users can insert their own sets" on public.session_sets
  for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own sets" on public.session_sets;
create policy "Users can delete their own sets" on public.session_sets
  for delete using (auth.uid() = user_id);
