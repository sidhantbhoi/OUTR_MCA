-- ==========================================================
-- PHASE 2 DATABASE. Supabase -> SQL Editor -> New query -> paste ALL -> Run.
-- Safe to run once on a fresh project.
-- RLS (Row Level Security) = the database itself decides who can read/write.
-- This is your REAL security; hiding buttons in JavaScript is not.
-- ==========================================================

-- ---------- TABLES ----------
create table public.profiles (                    -- one row per registered user
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz default now());

create table public.notices (                     -- shown on Notice Board + ticker
  id bigint generated always as identity primary key,
  title text not null check (char_length(title) between 1 and 200),
  category text not null check (category in ('Notice','Exam','Academic','Events','Placement')),
  is_new boolean default false,
  published_on date default current_date,
  created_at timestamptz default now());

create table public.messages (                    -- contact + feedback form
  id bigint generated always as identity primary key,
  name text check (char_length(name) <= 100),
  email text check (char_length(email) <= 200),
  kind text check (kind in ('Contact','Feedback')),
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz default now());

-- ---------- AUTO-CREATE A PROFILE WHEN SOMEONE REGISTERS ----------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- HELPER: is the current user an admin? ----------
create function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- TURN ON RLS ----------
alter table public.profiles enable row level security;
alter table public.notices  enable row level security;
alter table public.messages enable row level security;

-- ---------- POLICIES ----------
-- profiles: you see only your own. Nobody can change a role from the website
-- (no update policy = denied), so students cannot make themselves admin.
create policy "read own profile" on public.profiles for select using (auth.uid() = id);

-- notices: everyone reads, only admins write
create policy "public reads notices" on public.notices for select using (true);
create policy "admin inserts notices" on public.notices for insert with check (public.is_admin());
create policy "admin updates notices" on public.notices for update using (public.is_admin());
create policy "admin deletes notices" on public.notices for delete using (public.is_admin());

-- messages: anyone may send, only admins read/delete
create policy "anyone sends message" on public.messages for insert with check (true);
create policy "admin reads messages" on public.messages for select using (public.is_admin());
create policy "admin deletes messages" on public.messages for delete using (public.is_admin());

-- ---------- SAMPLE NOTICES (optional, delete if you like) ----------
insert into public.notices (title, category, is_new) values
 ('Examination schedule and academic updates for MCA students.', 'Exam', true),
 ('Important department announcements for students.', 'Notice', true);

-- ==========================================================
-- AFTER you register on your site, make YOURSELF admin (run separately):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'YOUR_EMAIL_HERE');
-- ==========================================================
