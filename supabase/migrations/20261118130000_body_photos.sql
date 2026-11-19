-- Fase 7: fotos do shape. Bucket privado + tabela com a data da foto.
-- Arquivos ficam em progress-photos/{user_id}/{uuid}.jpg e só o dono acessa.
--
-- Apagar conta: body_photos some por ON DELETE CASCADE a partir de auth.users,
-- mas objetos do Storage não têm FK e o Supabase bloqueia DELETE direto em
-- storage.objects pelo SQL (precisa passar pela API do Storage). Por isso o app
-- apaga os arquivos da pasta do usuário (deleteAllBodyPhotos em
-- src/lib/bodyPhotos.ts) antes de chamar delete_account; se isso falhar, a conta
-- não é apagada, para não sobrar foto órfã.
--
-- Rollback:
--   drop table if exists public.body_photos;
--   drop policy if exists "Users can view their own progress photos" on storage.objects;
--   drop policy if exists "Users can upload their own progress photos" on storage.objects;
--   drop policy if exists "Users can update their own progress photos" on storage.objects;
--   drop policy if exists "Users can delete their own progress photos" on storage.objects;
--   (o bucket só sai vazio, pela API/painel do Storage)

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('progress-photos', 'progress-photos', false, 10485760, array['image/jpeg'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Primeira pasta do caminho = id do usuário
drop policy if exists "Users can view their own progress photos" on storage.objects;
create policy "Users can view their own progress photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can upload their own progress photos" on storage.objects;
create policy "Users can upload their own progress photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update their own progress photos" on storage.objects;
create policy "Users can update their own progress photos" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete their own progress photos" on storage.objects;
create policy "Users can delete their own progress photos" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'progress-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create table if not exists public.body_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  taken_at date not null,
  path text not null,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now()
);

create index if not exists body_photos_user_taken_idx
  on public.body_photos (user_id, taken_at);

alter table public.body_photos enable row level security;

drop policy if exists "Users can view their own body photos" on public.body_photos;
create policy "Users can view their own body photos" on public.body_photos
  for select using ((select auth.uid()) = user_id);

-- O caminho precisa estar na pasta do próprio usuário
drop policy if exists "Users can insert their own body photos" on public.body_photos;
create policy "Users can insert their own body photos" on public.body_photos
  for insert with check (
    (select auth.uid()) = user_id
    and path ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.jpg$')
  );

drop policy if exists "Users can update their own body photos" on public.body_photos;
create policy "Users can update their own body photos" on public.body_photos
  for update using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and path ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.jpg$')
  );

drop policy if exists "Users can delete their own body photos" on public.body_photos;
create policy "Users can delete their own body photos" on public.body_photos
  for delete using ((select auth.uid()) = user_id);
