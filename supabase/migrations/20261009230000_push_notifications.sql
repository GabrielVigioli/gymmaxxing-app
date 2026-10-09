-- Notificações push dos eventos sociais (pedido de amizade, reação, cutucada, desafios).
-- O banco chama a Expo Push API direto pelo pg_net (assíncrono, sai só depois do commit).
-- Toda notificação passa por notify(), que deduplica por dedupe_key: o mesmo evento
-- nunca gera duas notificações, e liga/desliga/liga não vira spam.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Um token por aparelho. PK no token: trocar de conta no mesmo celular move o token
create table public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[A-Za-z0-9_-]+\]$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  locale text not null default 'en' check (locale in ('en', 'pt-BR')),
  updated_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id);

-- Registro do que foi enviado (dedupe, limite de cutucada e limpeza de tokens mortos)
create table public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  dedupe_key text not null unique,
  data jsonb not null default '{}',
  request_id bigint,
  tokens text[],
  checked boolean not null default false,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id);
create index notifications_pending_idx on public.notifications (id) where not checked and request_id is not null;

-- RLS sem policy: só as funções abaixo leem e escrevem
alter table public.push_tokens enable row level security;
alter table public.notifications enable row level security;

-- Líderes da última checagem, para avisar quem perdeu a liderança
alter table public.challenges add column leader_ids uuid[];

-- Título e corpo no idioma do aparelho
create or replace function public.push_text(p_kind text, p_locale text, p_data jsonb)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  pt boolean := p_locale = 'pt-BR';
  v_from text := '@' || coalesce(p_data->>'from', '?');
  v_name text := '“' || coalesce(p_data->>'name', '') || '”';
  v_place int := (p_data->>'place')::int;
  v_ord text;
begin
  v_ord := case
    when v_place is null then null
    when pt then v_place || 'º'
    when v_place = 1 then '1st'
    when v_place = 2 then '2nd'
    when v_place = 3 then '3rd'
    else v_place || 'th'
  end;

  return case p_kind
    when 'friend_request' then jsonb_build_object(
      'title', case when pt then 'Novo pedido de amizade' else 'New friend request' end,
      'body', v_from || case when pt then ' quer ser seu amigo' else ' wants to be your friend' end)
    when 'friend_accepted' then jsonb_build_object(
      'title', case when pt then 'Novo amigo 🤝' else 'New friend 🤝' end,
      'body', v_from || case when pt then ' aceitou seu pedido de amizade' else ' accepted your friend request' end)
    when 'reaction' then jsonb_build_object(
      'title', coalesce(p_data->>'emoji', '🔥') || ' ' || v_from,
      'body', case
        when p_data->>'target' = 'medal' then
          case when pt then 'reagiu à sua medalha' else 'reacted to your medal' end
        else case when pt then 'reagiu ao seu treino' else 'reacted to your workout' end
      end)
    when 'nudge' then jsonb_build_object(
      'title', '👊 ' || v_from,
      'body', case when pt then 'Bora treinar? Faz uns dias que você não treina.'
        else 'Time to train! It''s been a few days since your last workout.' end)
    when 'challenge_invite' then jsonb_build_object(
      'title', case when pt then 'Novo desafio ⚔️' else 'New challenge ⚔️' end,
      'body', v_from || case when pt then ' te convidou para ' else ' invited you to ' end || v_name)
    when 'challenge_ending' then jsonb_build_object(
      'title', case when pt then 'Faltam 2 dias ⏳' else '2 days left ⏳' end,
      'body', v_name || ': ' || case
        when v_place is null then
          case when pt then 'você ainda não pontuou. Bora treinar!' else 'no points yet. Time to train!' end
        when v_place = 1 then
          case when pt then 'você está em 1º. Segura a liderança!' else 'you''re in 1st. Hold the lead!' end
        else
          case when pt then 'você está em ' || v_ord || '. Ainda dá tempo!' else 'you''re in ' || v_ord || '. There''s still time!' end
      end)
    when 'overtaken' then jsonb_build_object(
      'title', case when pt then 'Você perdeu a liderança 😤' else 'You lost the lead 😤' end,
      'body', case
        when p_data->>'by' is null then
          case when pt then 'Alguém passou você em ' else 'Someone passed you in ' end
        else '@' || (p_data->>'by') || case when pt then ' passou você em ' else ' passed you in ' end
      end || v_name)
    when 'challenge_result' then jsonb_build_object(
      'title', case
        when v_place = 1 then case when pt then 'Você ganhou 🥇' else 'You won 🥇' end
        when v_place in (2, 3) then
          (case when pt then 'Você ficou em ' else 'You placed ' end) || v_ord || (case when v_place = 2 then ' 🥈' else ' 🥉' end)
        else case when pt then 'Desafio encerrado' else 'Challenge over' end
      end,
      'body', case
        when v_place = 1 then v_name || case when pt then ' terminou. Você é o campeão!' else ' is over. You''re the champion!' end
        else case when pt then 'Veja o resultado de ' else 'See the final ranking of ' end || v_name
      end)
    else jsonb_build_object('title', 'Gymmaxxing', 'body', '')
  end;
end;
$$;

-- Uso interno: grava a notificação (uma vez por dedupe_key) e envia para os aparelhos do usuário.
-- Erro aqui nunca derruba a ação que disparou (pedido, reação, treino...)
create or replace function public.notify(p_user uuid, p_kind text, p_key text, p_data jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id bigint;
  v_tokens text[];
  v_messages jsonb;
begin
  insert into notifications (user_id, kind, dedupe_key, data)
  values (p_user, p_kind, p_key, p_data)
  on conflict (dedupe_key) do nothing
  returning id into v_id;
  if v_id is null then
    return;
  end if;

  -- Uma mensagem por aparelho; a ordem dos tokens é a mesma das respostas (tickets) da Expo
  select
    array_agg(pt.token order by pt.token),
    jsonb_agg(
      jsonb_build_object(
        'to', pt.token,
        'sound', 'default',
        'priority', 'high',
        'channelId', 'social',
        'data', jsonb_build_object('kind', p_kind, 'url', p_data->>'url')
      ) || push_text(p_kind, pt.locale, p_data)
      order by pt.token
    )
  into v_tokens, v_messages
  from push_tokens pt
  where pt.user_id = p_user;

  if v_tokens is null then
    return;
  end if;

  update notifications
  set tokens = v_tokens,
      request_id = net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := v_messages,
        headers := '{"Content-Type": "application/json", "Accept": "application/json"}'::jsonb
      )
  where id = v_id;
exception
  when others then
    raise warning 'notify % falhou: %', p_kind, sqlerrm;
end;
$$;

-- Pedido recebido e pedido aceito. Pedido repetido para a mesma pessoa avisa no máximo 1x por dia
create or replace function public.on_friendship_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    select username into v_name from profiles where user_id = new.requester_id;
    perform notify(
      new.addressee_id, 'friend_request',
      'friend_request:' || new.requester_id || ':' || new.addressee_id || ':' || current_date,
      jsonb_build_object('from', v_name, 'url', '/Friends')
    );
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    select username into v_name from profiles where user_id = new.addressee_id;
    perform notify(
      new.requester_id, 'friend_accepted', 'friend_accepted:' || new.id,
      jsonb_build_object(
        'from', v_name,
        'url', '/FriendProfile?userId=' || new.addressee_id || '&username=' || coalesce(v_name, '')
      )
    );
  end if;
  return null;
end;
$$;

create trigger friendships_notify
  after insert or update of status on public.friendships
  for each row execute function public.on_friendship_notify();

-- Reação no meu treino/medalha: uma notificação por pessoa por evento (trocar emoji não repete)
create or replace function public.on_reaction_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.user_id = new.owner_id then
    return null;
  end if;
  perform notify(
    new.owner_id, 'reaction',
    'reaction:' || new.event_type || ':' || new.event_id || ':' || new.user_id,
    jsonb_build_object(
      'from', (select username from profiles where user_id = new.user_id),
      'emoji', case new.emoji when 'fire' then '🔥' else '💪' end,
      'target', new.event_type,
      'url', case new.event_type
        when 'workout' then '/SessionDetail?sessionId=' || new.event_id
        else '/Challenge?id=' || new.event_id
      end
    )
  );
  return null;
end;
$$;

create trigger feed_reactions_notify
  after insert on public.feed_reactions
  for each row execute function public.on_reaction_notify();

-- Convite para desafio
create or replace function public.on_challenge_invite_notify()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ch challenges;
begin
  if new.status <> 'invited' then
    return null;
  end if;
  select * into v_ch from challenges where id = new.challenge_id;
  perform notify(
    new.user_id, 'challenge_invite', 'challenge_invite:' || new.challenge_id || ':' || new.user_id,
    jsonb_build_object(
      'from', (select username from profiles where user_id = v_ch.creator_id),
      'name', v_ch.name,
      'url', '/Challenge?id=' || new.challenge_id
    )
  );
  return null;
end;
$$;

create trigger challenge_participants_notify
  after insert on public.challenge_participants
  for each row execute function public.on_challenge_invite_notify();

-- Pontos e posição de cada participante (mesma regra de antes: 5/3/2/1 por métrica, empate divide)
create or replace function public.challenge_standings(p_id uuid)
returns table (user_id uuid, pts bigint, place integer)
language sql
stable
security definer
set search_path = public
as $$
  select t.user_id, t.pts, (rank() over (order by t.pts desc))::integer
  from (
    select
      s.user_id,
      sum(case when s.score <= 0 then 0 else (array[5, 3, 2, 1])[least(s.pos, 4)] end) as pts
    from (
      select q.user_id, q.score, rank() over (partition by q.metric order by q.score desc) as pos
      from (
        select
          cp.user_id,
          m as metric,
          challenge_metric_score(cp.user_id, m, ch.starts_at, ch.ends_at) as score
        from challenges ch
        join challenge_participants cp on cp.challenge_id = ch.id and cp.status = 'joined'
        cross join unnest(ch.metrics) as m
        where ch.id = p_id
      ) q
    ) s
    group by s.user_id
  ) t;
$$;

-- Mesmo pódio de antes, agora com aviso do resultado a cada participante.
-- Desafio fechado com atraso (mais de 1 dia) não avisa: o resultado já é velho
create or replace function public.finalize_challenge(p_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ch challenges;
  v_row record;
begin
  select * into v_ch from challenges where id = p_id for update;
  if not found or v_ch.finalized_at is not null or v_ch.ends_at > now() then
    return;
  end if;

  if (select count(*) from challenge_participants where challenge_id = p_id and status = 'joined') >= 2 then
    insert into challenge_results (challenge_id, user_id, place)
    select p_id, s.user_id, s.place
    from challenge_standings(p_id) s
    where s.place <= 3 and s.pts > 0;

    if v_ch.ends_at > now() - interval '1 day' then
      for v_row in
        select cp.user_id, cr.place
        from challenge_participants cp
        left join challenge_results cr on cr.challenge_id = p_id and cr.user_id = cp.user_id
        where cp.challenge_id = p_id and cp.status = 'joined'
      loop
        perform notify(
          v_row.user_id, 'challenge_result', 'challenge_result:' || p_id || ':' || v_row.user_id,
          jsonb_build_object('name', v_ch.name, 'place', v_row.place, 'url', '/Challenge?id=' || p_id)
        );
      end loop;
    end if;
  end if;

  update challenges set finalized_at = now() where id = p_id;
end;
$$;

-- Roda de hora em hora (pg_cron): fecha desafios, avisa "faltam 2 dias" e troca de líder,
-- remove tokens que a Expo diz não existirem mais e apaga o registro antigo
create or replace function public.run_social_jobs()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ch challenges;
  v_s record;
  v_n record;
  v_leaders uuid[];
  v_lost uuid;
  v_by text;
begin
  for v_ch in
    select * from challenges where ends_at <= now() and finalized_at is null order by ends_at limit 100
  loop
    perform finalize_challenge(v_ch.id);
  end loop;

  -- ponytail: recalcula o placar de todo desafio ativo a cada hora; ok até alguns milhares
  for v_ch in
    select ch.* from challenges ch
    where ch.ends_at > now()
      and (select count(*) from challenge_participants cp where cp.challenge_id = ch.id and cp.status = 'joined') >= 2
  loop
    v_leaders := '{}';
    for v_s in select * from challenge_standings(v_ch.id) loop
      if v_s.place = 1 and v_s.pts > 0 then
        v_leaders := v_leaders || v_s.user_id;
      end if;
      if v_ch.ends_at <= now() + interval '2 days' then
        perform notify(
          v_s.user_id, 'challenge_ending', 'challenge_ending:' || v_ch.id || ':' || v_s.user_id,
          jsonb_build_object(
            'name', v_ch.name,
            'place', case when v_s.pts > 0 then v_s.place end,
            'url', '/Challenge?id=' || v_ch.id
          )
        );
      end if;
    end loop;

    -- Quem era líder e não é mais. Nome de quem passou só se a pessoa pode vê-lo no placar
    if v_ch.leader_ids is not null and cardinality(v_leaders) > 0 then
      foreach v_lost in array v_ch.leader_ids loop
        continue when v_lost = any(v_leaders);
        continue when not exists (
          select 1 from challenge_participants
          where challenge_id = v_ch.id and user_id = v_lost and status = 'joined'
        );
        select pr.username into v_by
        from profiles pr
        where pr.user_id = v_leaders[1] and (not pr.is_private or are_friends(v_lost, pr.user_id));
        perform notify(
          v_lost, 'overtaken', 'overtaken:' || v_ch.id || ':' || v_lost || ':' || current_date,
          jsonb_build_object('name', v_ch.name, 'by', v_by, 'url', '/Challenge?id=' || v_ch.id)
        );
      end loop;
    end if;

    update challenges set leader_ids = v_leaders
    where id = v_ch.id and leader_ids is distinct from v_leaders;
  end loop;

  -- ponytail: só olha os tickets (resposta imediata); recibos da Expo pegariam mais tokens mortos
  for v_n in
    select n.id, n.tokens, r.status_code, r.content
    from notifications n
    join net._http_response r on r.id = n.request_id
    where not n.checked and n.request_id is not null
  loop
    begin
      if v_n.status_code = 200 then
        delete from push_tokens
        where token in (
          select v_n.tokens[i.ord::int]
          from jsonb_array_elements(v_n.content::jsonb -> 'data') with ordinality as i(ticket, ord)
          where i.ticket -> 'details' ->> 'error' = 'DeviceNotRegistered'
        );
      end if;
    exception
      when others then
        raise warning 'resposta da Expo ilegível (notificação %): %', v_n.id, sqlerrm;
    end;
    update notifications set checked = true where id = v_n.id;
  end loop;

  -- Respostas expiram no pg_net (6 h); o registro fica 30 dias por causa do dedupe diário
  update notifications set checked = true
  where not checked and created_at < now() - interval '1 day';
  delete from notifications where created_at < now() - interval '30 days';
end;
$$;

select cron.schedule('social-jobs', '7 * * * *', 'select public.run_social_jobs()');

-- Aparelho registra (ou move para esta conta) o token. Até 10 aparelhos por usuário
create or replace function public.register_push_token(p_token text, p_locale text)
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

  insert into push_tokens (token, user_id, locale)
  values (p_token, v_me, case when p_locale = 'pt-BR' then 'pt-BR' else 'en' end)
  on conflict (token) do update
    set user_id = excluded.user_id, locale = excluded.locale, updated_at = now();

  delete from push_tokens
  where user_id = v_me
    and token not in (
      select token from push_tokens where user_id = v_me order by updated_at desc limit 10
    );
end;
$$;

-- Logout: o aparelho para de receber as notificações desta conta
create or replace function public.unregister_push_token(p_token text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  delete from push_tokens where token = p_token and user_id = auth.uid();
end;
$$;

-- Cutucar amigo: uma vez por dia por amigo. Devolve false se já cutucou hoje
create or replace function public.nudge_friend(p_friend uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me uuid := auth.uid();
  v_key text;
begin
  if v_me is null then
    raise exception 'not_authenticated';
  end if;
  if not are_friends(v_me, p_friend) then
    raise exception 'not_friends';
  end if;

  v_key := 'nudge:' || v_me || ':' || p_friend || ':' || current_date;
  if exists (select 1 from notifications where dedupe_key = v_key) then
    return false;
  end if;

  perform notify(
    p_friend, 'nudge', v_key,
    jsonb_build_object('from', (select username from profiles where user_id = v_me), 'url', '/Workout')
  );
  return true;
end;
$$;

-- Histórico de desafios contra um amigo: em quantos fiquei na frente dele e ele na minha.
-- Fora do pódio conta como atrás de quem pontuou; empate não conta
create or replace function public.duel_record(p_friend uuid)
returns jsonb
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
  if not are_friends(v_me, p_friend) then
    raise exception 'not_friends';
  end if;

  return (
    select jsonb_build_object(
      'wins', count(*) filter (where coalesce(a.place, 99) < coalesce(b.place, 99)),
      'losses', count(*) filter (where coalesce(b.place, 99) < coalesce(a.place, 99))
    )
    from challenges ch
    join challenge_participants pa on pa.challenge_id = ch.id and pa.user_id = v_me and pa.status = 'joined'
    join challenge_participants pb on pb.challenge_id = ch.id and pb.user_id = p_friend and pb.status = 'joined'
    left join challenge_results a on a.challenge_id = ch.id and a.user_id = v_me
    left join challenge_results b on b.challenge_id = ch.id and b.user_id = p_friend
    where ch.finalized_at is not null
  );
end;
$$;

revoke execute on function public.push_text(text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.notify(uuid, text, text, jsonb) from public, anon, authenticated;
revoke execute on function public.on_friendship_notify() from public, anon, authenticated;
revoke execute on function public.on_reaction_notify() from public, anon, authenticated;
revoke execute on function public.on_challenge_invite_notify() from public, anon, authenticated;
revoke execute on function public.challenge_standings(uuid) from public, anon, authenticated;
revoke execute on function public.finalize_challenge(uuid) from public, anon, authenticated;
revoke execute on function public.run_social_jobs() from public, anon, authenticated;
revoke execute on function public.register_push_token(text, text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;
revoke execute on function public.nudge_friend(uuid) from public, anon;
grant execute on function public.nudge_friend(uuid) to authenticated;
revoke execute on function public.duel_record(uuid) from public, anon;
grant execute on function public.duel_record(uuid) to authenticated;
