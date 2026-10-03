-- RPE passa a ser opcional: o app pergunta o esforço uma vez por exercício e a
-- pessoa pode pular. Séries sem resposta ficam com rpe nulo.
-- save_workout_session já converte (s->>'rpe')::integer, que aceita nulo.
alter table public.session_sets
  alter column rpe drop not null;

-- Rollback (só funciona se nenhuma linha tiver rpe nulo; preencha antes):
--   update public.session_sets set rpe = 8 where rpe is null;
--   alter table public.session_sets alter column rpe set not null;
