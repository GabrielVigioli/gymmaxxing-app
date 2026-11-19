-- Chat sobre uma análise por IA: perguntas e respostas ficam em ai_messages.
-- Quem grava é a Edge Function `ai-review` com a chave de serviço; o app só lê
-- (e as mensagens somem junto com a análise).
-- Rollback:
--   drop function if exists public.release_ai_chat_slot(uuid, text);
--   drop function if exists public.claim_ai_chat_slot(uuid, text, int);
--   drop table if exists public.ai_chat_usage;
--   drop table if exists public.ai_messages;

create table if not exists public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.ai_reviews (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  model text,
  created_at timestamptz not null default now()
);

create index if not exists ai_messages_review_created_idx
  on public.ai_messages (review_id, created_at);
create index if not exists ai_messages_user_idx on public.ai_messages (user_id);

alter table public.ai_messages enable row level security;

drop policy if exists "Users can view their own ai messages" on public.ai_messages;
create policy "Users can view their own ai messages" on public.ai_messages
  for select using ((select auth.uid()) = user_id);

-- Sem política de escrita: só a função (chave de serviço) grava
revoke insert, update, delete on public.ai_messages from anon, authenticated;

-- Perguntas por dia (UTC) e por modelo. Os limites ficam na função ai-review.
-- O app lê só as próprias linhas para mostrar quantas restam; não grava.
create table if not exists public.ai_chat_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  model text not null,
  count int not null default 0,
  primary key (user_id, day, model)
);

alter table public.ai_chat_usage enable row level security;

drop policy if exists "Users can view their own ai chat usage" on public.ai_chat_usage;
create policy "Users can view their own ai chat usage" on public.ai_chat_usage
  for select using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.ai_chat_usage from anon, authenticated;

-- Reserva uma pergunta de forma atômica. true = reservou; false = limite do dia
create or replace function public.claim_ai_chat_slot(p_user_id uuid, p_model text, p_limit int)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_claimed int;
begin
  insert into public.ai_chat_usage as u (user_id, day, model, count)
  values (p_user_id, (now() at time zone 'utc')::date, p_model, 1)
  on conflict (user_id, day, model) do update set count = u.count + 1
    where u.count < p_limit
  returning 1 into v_claimed;
  return v_claimed is not null;
end;
$$;

-- Devolve a pergunta se a chamada ao Claude falhou antes de ser paga
create or replace function public.release_ai_chat_slot(p_user_id uuid, p_model text)
returns void
language sql
set search_path = ''
as $$
  update public.ai_chat_usage set count = greatest(count - 1, 0)
  where user_id = p_user_id and day = (now() at time zone 'utc')::date and model = p_model;
$$;

-- Só a Edge Function (chave de serviço) chama
revoke all on function public.claim_ai_chat_slot(uuid, text, int) from public, anon, authenticated;
revoke all on function public.release_ai_chat_slot(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_ai_chat_slot(uuid, text, int) to service_role;
grant execute on function public.release_ai_chat_slot(uuid, text) to service_role;
