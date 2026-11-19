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

-- Limite de 1 análise por 24 h. Fica numa tabela à parte que o app não enxerga:
-- se ficasse em ai_reviews, apagar a análise liberaria outra chamada paga.
-- Rollback (junto com o de cima):
--   drop function if exists public.claim_ai_review_slot(uuid);
--   drop table if exists public.ai_review_usage;
create table if not exists public.ai_review_usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_at timestamptz not null
);

alter table public.ai_review_usage enable row level security;
revoke all on public.ai_review_usage from anon, authenticated;

-- Reserva a vaga de forma atômica (duas chamadas juntas não passam as duas).
-- Devolve null se reservou, ou quando a próxima análise fica liberada.
create or replace function public.claim_ai_review_slot(p_user_id uuid)
returns timestamptz
language plpgsql
set search_path = ''
as $$
declare
  v_claimed int;
  v_last timestamptz;
begin
  insert into public.ai_review_usage as u (user_id, last_at)
  values (p_user_id, now())
  on conflict (user_id) do update set last_at = now()
    where u.last_at < now() - interval '24 hours'
  returning 1 into v_claimed;

  if v_claimed is not null then
    return null;
  end if;

  select last_at + interval '24 hours' into v_last
  from public.ai_review_usage where user_id = p_user_id;
  return v_last;
end;
$$;

-- Só a Edge Function (chave de serviço) chama
revoke all on function public.claim_ai_review_slot(uuid) from public, anon, authenticated;
grant execute on function public.claim_ai_review_slot(uuid) to service_role;
