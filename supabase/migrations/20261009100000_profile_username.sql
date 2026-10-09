-- citext compara sem diferenciar maiúsculas: "Ana" e "ana" são o mesmo username
create extension if not exists citext;

alter table public.profiles
  add column username citext unique,
  add column is_private boolean not null default false;

-- A regra também vale no banco: nenhum cliente consegue gravar um username fora do padrão.
-- Cast para text porque regex em citext ignora maiúsculas e aceitaria "ABC"
alter table public.profiles
  add constraint profiles_username_format check (username::text ~ '^[a-z0-9_]{3,20}$');

-- Define o username do próprio usuário
create or replace function public.set_username(p_username text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text := lower(trim(p_username));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if v_username is null or v_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'invalid_username';
  end if;

  update profiles set username = v_username where user_id = auth.uid();

  if not found then
    raise exception 'no_profile';
  end if;
exception
  when unique_violation then
    raise exception 'username_taken';
end;
$$;

-- Busca por prefixo de username (mínimo 3 caracteres), sem o próprio usuário
create or replace function public.search_profiles(p_query text)
returns table (user_id uuid, username text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_query text := lower(trim(coalesce(p_query, '')));
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  if length(v_query) < 3 then
    return;
  end if;

  return query
    select p.user_id, p.username::text
    from profiles p
    where p.username is not null
      and p.user_id <> auth.uid()
      -- escapa % _ \ para o usuário não montar o próprio padrão do like
      and p.username::text like replace(replace(replace(v_query, '\', '\\'), '%', '\%'), '_', '\_') || '%'
    order by p.username
    limit 10;
end;
$$;

revoke execute on function public.set_username(text) from public, anon;
grant execute on function public.set_username(text) to authenticated;
revoke execute on function public.search_profiles(text) from public, anon;
grant execute on function public.search_profiles(text) to authenticated;
