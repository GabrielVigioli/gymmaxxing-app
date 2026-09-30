-- Decimal target weights (22.5 kg, and any weight converted from lbs)
alter table public.workout_exercises
  alter column target_weight type numeric using target_weight::numeric;

-- Let users order their workouts
alter table public.workouts
  add column if not exists position integer not null default 0;

update public.workouts w
set position = ranked.rn - 1
from (
  select id, row_number() over (partition by user_id order by created_at, id) as rn
  from public.workouts
) ranked
where ranked.id = w.id;

-- Exercises saved before reordering existed all have position 0; make their order stable
update public.workout_exercises e
set position = ranked.rn - 1
from (
  select id, row_number() over (partition by workout_id order by position, created_at, id) as rn
  from public.workout_exercises
) ranked
where ranked.id = e.id;
