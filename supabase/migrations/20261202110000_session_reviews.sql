-- Coach pós-treino: uma avaliação curta por treino. Quem grava é a Edge Function
-- `ai-review` (action "session") com a chave de serviço; o app só lê.
-- review nulo = avaliação em andamento: a linha reserva o treino, para dois
-- toques não pagarem duas chamadas.
-- Rollback:
--   drop table if exists public.session_reviews;

create table if not exists public.session_reviews (
  session_id uuid primary key references public.workout_sessions (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  language text,
  review jsonb,
  model text
);

-- Limite por dia olha as avaliações recentes do usuário
create index if not exists session_reviews_user_created_idx
  on public.session_reviews (user_id, created_at desc);

alter table public.session_reviews enable row level security;

drop policy if exists "Users can view their own session reviews" on public.session_reviews;
create policy "Users can view their own session reviews" on public.session_reviews
  for select using ((select auth.uid()) = user_id);

-- Sem política de escrita: o cliente não grava (a função usa a chave de serviço)
revoke insert, update, delete on public.session_reviews from anon, authenticated;
