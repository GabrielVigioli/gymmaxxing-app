-- Denúncias de respostas da IA (exigência da Play Store para apps com IA generativa).
-- O app só grava; quem lê é o dono do app, pelo painel do Supabase.
-- Rollback:
--   drop table if exists public.ai_reports;

create table if not exists public.ai_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  -- review = análise geral, chat = resposta do chat, session = coach pós-treino, live = dica no treino
  kind text not null check (kind in ('review', 'chat', 'session', 'live')),
  content text not null check (char_length(content) <= 20000)
);

alter table public.ai_reports enable row level security;

drop policy if exists "Users can report AI answers" on public.ai_reports;
create policy "Users can report AI answers" on public.ai_reports
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Sem leitura nem edição pelo cliente
revoke select, update, delete on public.ai_reports from anon, authenticated;
