-- Fase 8: análises por IA. Quem grava é a Edge Function `ai-review` com a
-- chave de serviço; o app só lê e apaga as próprias análises.
-- Rollback:
--   drop table if exists public.ai_reviews;

create table if not exists public.ai_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  language text,
  included_photos boolean not null default false,
  content text not null,
  model text
);

-- Histórico e limite de 1 por 24 h olham as análises mais recentes do usuário
create index if not exists ai_reviews_user_created_idx
  on public.ai_reviews (user_id, created_at desc);

alter table public.ai_reviews enable row level security;

drop policy if exists "Users can view their own ai reviews" on public.ai_reviews;
create policy "Users can view their own ai reviews" on public.ai_reviews
  for select using ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own ai reviews" on public.ai_reviews;
create policy "Users can delete their own ai reviews" on public.ai_reviews
  for delete using ((select auth.uid()) = user_id);

-- Sem política de insert/update: o cliente não grava (a função usa a chave de
-- serviço, que ignora RLS). Revogar também tira o acesso mesmo se alguém criar
-- uma política por engano.
revoke insert, update on public.ai_reviews from anon, authenticated;
