-- ==========================================================
-- PHASE 4 MIGRATION - run ONCE in Supabase -> SQL Editor.
-- SAFE TO RUN MORE THAN ONCE (re-running changes nothing that already exists).
-- ADDITIVE ONLY: your existing notices, messages, faculty, placements,
-- profiles and storage files are NOT changed or deleted.
--
-- Adds:
--   1) courses    -> Programme & Syllabus page (semester-wise subjects)
--   2) downloads  -> Downloads centre (syllabus, question papers, circulars)
--   3) events     -> Events page
--   4) gallery    -> Photo gallery page
--   5) Admin user management (email column on profiles, admin can list
--      users and promote / demote them safely)
-- Requires: schema.sql and phase3_migration.sql already run.
-- ==========================================================

-- ---------- 1) COURSES ----------
create table if not exists public.courses (
  id bigint generated always as identity primary key,
  semester int not null check (semester between 1 and 4),
  code text check (char_length(code) <= 20),
  title text not null check (char_length(title) between 1 and 160),
  kind text not null default 'Theory' check (kind in ('Theory','Practical','Elective','Project')),
  credits numeric(3,1) check (credits is null or credits between 0 and 30),
  sort_order int not null default 0,
  created_at timestamptz default now());

-- ---------- 2) DOWNLOADS ----------
create table if not exists public.downloads (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  category text not null default 'Other'
    check (category in ('Syllabus','Question Paper','Circular','Study Material','Form','Other')),
  semester int check (semester is null or semester between 1 and 4),
  subject text check (char_length(subject) <= 160),
  file_url text not null check (file_url ~* '^https?://'),
  created_at timestamptz default now());

-- ---------- 3) EVENTS ----------
create table if not exists public.events (
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 1000),
  event_date date not null default current_date,
  venue text check (char_length(venue) <= 160),
  image_url text check (image_url is null or image_url ~* '^https?://'),
  created_at timestamptz default now());

-- ---------- 4) GALLERY ----------
create table if not exists public.gallery (
  id bigint generated always as identity primary key,
  caption text check (char_length(caption) <= 200),
  category text not null default 'Campus'
    check (category in ('Campus','Events','Labs','Students','Other')),
  image_url text not null check (image_url ~* '^https?://'),
  created_at timestamptz default now());

-- ---------- ROW LEVEL SECURITY: everyone reads, only admins write ----------
alter table public.courses   enable row level security;
alter table public.downloads enable row level security;
alter table public.events    enable row level security;
alter table public.gallery   enable row level security;

do $$
declare t text;
begin
  foreach t in array array['courses','downloads','events','gallery'] loop
    execute format('drop policy if exists "public reads %1$s" on public.%1$s', t);
    execute format('create policy "public reads %1$s" on public.%1$s for select using (true)', t);
    execute format('drop policy if exists "admin inserts %1$s" on public.%1$s', t);
    execute format('create policy "admin inserts %1$s" on public.%1$s for insert with check (public.is_admin())', t);
    execute format('drop policy if exists "admin updates %1$s" on public.%1$s', t);
    execute format('create policy "admin updates %1$s" on public.%1$s for update using (public.is_admin())', t);
    execute format('drop policy if exists "admin deletes %1$s" on public.%1$s', t);
    execute format('create policy "admin deletes %1$s" on public.%1$s for delete using (public.is_admin())', t);
  end loop;
end $$;

-- ---------- 5) ADMIN USER MANAGEMENT ----------
-- 5a) keep each user's email on their profile so the admin page can show it
alter table public.profiles add column if not exists email text;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email);
  return new;
end $$;

-- fill in the email of users who registered before this migration
update public.profiles p set email = u.email
  from auth.users u where u.id = p.id and p.email is null;

-- 5b) admins may READ every profile (students still only see their own)
drop policy if exists "admin reads all profiles" on public.profiles;
create policy "admin reads all profiles" on public.profiles for select using (public.is_admin());

-- 5c) the ONLY way to change a role: this function. It checks that the caller
--     is an admin, accepts only 'student' / 'admin', and refuses to change
--     your own role (so the last admin can never lock themselves out).
--     No UPDATE policy is added to profiles, so students still cannot promote themselves.
create or replace function public.set_user_role(target uuid, new_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change roles.'; end if;
  if new_role not in ('student','admin') then raise exception 'Invalid role.'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role.'; end if;
  update public.profiles set role = new_role where id = target;
end $$;

revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- ---------- make Supabase notice the new tables immediately ----------
notify pgrst, 'reload schema';

-- CHECK: this should list 4 rows (courses, downloads, events, gallery):
-- select table_name from information_schema.tables
--  where table_schema='public' and table_name in ('courses','downloads','events','gallery');
