-- Pose opcional da foto do shape (o guia de poses do app). Ajuda a comparar
-- fotos iguais e a legenda das fotos enviadas ao Claude.
-- Rollback: alter table public.body_photos drop column if exists pose;

alter table public.body_photos
  add column if not exists pose text
  check (pose in (
    'front', 'side', 'back', 'doubleBiceps', 'latSpread', 'sideChest',
    'backDoubleBiceps', 'absThigh', 'legs'
  ));
