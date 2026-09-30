-- Descanso escolhido para o exercício; null = usar o padrão do tipo de exercício
alter table public.workout_exercises
  add column if not exists rest_seconds integer
  check (rest_seconds is null or rest_seconds between 15 and 600);
