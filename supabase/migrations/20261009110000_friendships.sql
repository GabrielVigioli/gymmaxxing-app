-- Uma linha por par de pessoas. Toda escrita passa por RPC (sem policy de insert/update/delete),
-- assim ninguém consegue forjar status = 'accepted'
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references auth.users(id) on delete cascade,
  addressee_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester_id <> addressee_id)
);

-- Um par só pode ter uma linha, não importa quem pediu primeiro
create unique index friendships_pair_key
  on public.friendships (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id);

alter table public.friendships enable row level security;

drop policy if exists "Users can view their own friendships" on public.friendships;
create policy "Users can view their own friendships" on public.friendships
  for select using (auth.uid() in (requester_id, addressee_id));

-- Uso interno das outras RPCs (security definer roda como dono, então ainda alcança)
create or replace function public.are_friends(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from friendships
    where status = 'accepted'
      and least(requester_id, addressee_id) = least(a, b)
      and greatest(requester_id, addressee_id) = greatest(a, b)
  );
$$;

-- Envia o pedido. Se o alvo já tinha pedido para você, aceita. Devolve o status final
create or replace function public.send_friend_request(p_username text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_target uuid;
  v_row friendships;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  select user_id into v_target
  from profiles
  where username = lower(trim(coalesce(p_username, '')));

  if v_target is null or v_target = v_me then
    raise exception 'not_found';
  end if;

  select * into v_row
  from friendships
  where least(requester_id, addressee_id) = least(v_me, v_target)
    and greatest(requester_id, addressee_id) = greatest(v_me, v_target);

  if found then
    -- Pedido cruzado: o alvo já tinha pedido para mim, então vira amizade
    if v_row.status = 'pending' and v_row.requester_id = v_target then
      update friendships set status = 'accepted' where id = v_row.id;
      return 'accepted';
    end if;
    return v_row.status;
  end if;

  begin
    insert into friendships (requester_id, addressee_id) values (v_me, v_target);
  exception
    when unique_violation then
      -- Corrida com um pedido simultâneo do alvo: o estado final é decidido por quem chegou antes
      null;
  end;

  return (
    select status from friendships
    where least(requester_id, addressee_id) = least(v_me, v_target)
      and greatest(requester_id, addressee_id) = greatest(v_me, v_target)
  );
end;
$$;

-- Só quem recebeu o pedido responde. Recusar apaga a linha
create or replace function public.respond_friend_request(p_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_count int;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  if p_accept then
    update friendships set status = 'accepted'
    where id = p_id and addressee_id = v_me and status = 'pending';
  else
    delete from friendships
    where id = p_id and addressee_id = v_me and status = 'pending';
  end if;

  get diagnostics v_count = row_count;
  if v_count = 0 then
    raise exception 'not_found';
  end if;
end;
$$;

-- Desfaz a amizade ou cancela o pedido enviado. Vale para as duas pessoas do par
create or replace function public.remove_friendship(p_other uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  delete from friendships
  where least(requester_id, addressee_id) = least(v_me, p_other)
    and greatest(requester_id, addressee_id) = greatest(v_me, p_other);
end;
$$;

-- Pedidos e amigos do usuário. last_workout_at só aparece para amigo aceito e não privado
create or replace function public.list_friendships()
returns table (
  friendship_id uuid,
  user_id uuid,
  username text,
  status text,
  direction text,
  last_workout_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;

  return query
    select
      f.id,
      p.user_id,
      p.username::text,
      f.status,
      case when f.requester_id = v_me then 'outgoing' else 'incoming' end,
      case
        when f.status = 'accepted' and not p.is_private then
          (select max(s.started_at) from workout_sessions s where s.user_id = p.user_id)
      end
    from friendships f
    join profiles p
      on p.user_id = case when f.requester_id = v_me then f.addressee_id else f.requester_id end
    where v_me in (f.requester_id, f.addressee_id)
    order by f.created_at desc;
end;
$$;

revoke execute on function public.are_friends(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.send_friend_request(text) from public, anon;
grant execute on function public.send_friend_request(text) to authenticated;
revoke execute on function public.respond_friend_request(uuid, boolean) from public, anon;
grant execute on function public.respond_friend_request(uuid, boolean) to authenticated;
revoke execute on function public.remove_friendship(uuid) from public, anon;
grant execute on function public.remove_friendship(uuid) to authenticated;
revoke execute on function public.list_friendships() from public, anon;
grant execute on function public.list_friendships() to authenticated;
