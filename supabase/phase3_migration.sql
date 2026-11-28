-- ==========================================================
-- PHASE 3 MIGRATION - run ONCE in Supabase -> SQL Editor.
-- SAFE TO RUN MORE THAN ONCE (re-running changes nothing that already exists).
-- ADDITIVE ONLY: your existing notices, messages and profiles
-- data is NOT changed or deleted.
-- Adds: notice attachments, faculty table, placements table,
--       and a "media" storage bucket for PDFs / photos.
-- ==========================================================

-- 1) Notices: optional attachment link (http/https only, blocks "javascript:" links)
alter table public.notices add column if not exists attachment_url text
  check (attachment_url is null or attachment_url ~* '^https?://');

-- 2) Faculty (shown on faculty page; if EMPTY the static cards in the HTML stay)
create table if not exists public.faculty (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 120),
  designation text check (char_length(designation) <= 160),
  note text check (char_length(note) <= 200),
  photo_url text check (photo_url is null or photo_url ~* '^https?://'),
  sort_order int not null default 0,
  created_at timestamptz default now());

-- 3) Placements (shown in placement slider; if EMPTY the static cards stay)
create table if not exists public.placements (
  id bigint generated always as identity primary key,
  company text not null check (char_length(company) between 1 and 120),
  sector text check (char_length(sector) <= 160),
  tagline text check (char_length(tagline) <= 160),
  sort_order int not null default 0,
  created_at timestamptz default now());

alter table public.faculty    enable row level security;
alter table public.placements enable row level security;

-- everyone reads, only admins write (is_admin() was created by schema.sql)
drop policy if exists "public reads faculty" on public.faculty;
create policy "public reads faculty"     on public.faculty    for select using (true);
drop policy if exists "admin inserts faculty" on public.faculty;
create policy "admin inserts faculty"    on public.faculty    for insert with check (public.is_admin());
drop policy if exists "admin updates faculty" on public.faculty;
create policy "admin updates faculty"    on public.faculty    for update using (public.is_admin());
drop policy if exists "admin deletes faculty" on public.faculty;
create policy "admin deletes faculty"    on public.faculty    for delete using (public.is_admin());
drop policy if exists "public reads placements" on public.placements;
create policy "public reads placements"  on public.placements for select using (true);
drop policy if exists "admin inserts placements" on public.placements;
create policy "admin inserts placements" on public.placements for insert with check (public.is_admin());
drop policy if exists "admin updates placements" on public.placements;
create policy "admin updates placements" on public.placements for update using (public.is_admin());
drop policy if exists "admin deletes placements" on public.placements;
create policy "admin deletes placements" on public.placements for delete using (public.is_admin());

-- 4) Storage bucket "media": public to READ, only admins can upload/change/delete.
--    Limited to 5 MB and PDF/JPG/PNG/WEBP only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media','media', true, 5242880,
        array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "admin uploads media" on storage.objects;
create policy "admin uploads media" on storage.objects for insert
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admin updates media" on storage.objects;
create policy "admin updates media" on storage.objects for update
  using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admin deletes media" on storage.objects;
create policy "admin deletes media" on storage.objects for delete
  using (bucket_id = 'media' and public.is_admin());

-- 5) Make Supabase notice the new tables immediately (fixes "not found in schema cache")
notify pgrst, 'reload schema';

-- CHECK: this should list 3 rows (faculty, placements, notices):
-- select table_name from information_schema.tables
--  where table_schema='public' and table_name in ('faculty','placements','notices');
