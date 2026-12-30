-- The Bride Online Radio App — Complete PostgreSQL & Supabase Schema
-- Safe to run on a fresh Supabase project or review statement-by-statement for migration.
-- Zero automatic admin grants: assign the first trusted administrator manually after signup.

create extension if not exists pgcrypto;

-- 1. Profiles & staff roles
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  avatar_url text,
  bio text check (char_length(bio) <= 280),
  role text not null default 'member'
    check (role in ('member', 'moderator', 'prayer_team', 'editor', 'admin')),
  membership_status text not null default 'unverified'
    check (membership_status in ('unverified', 'pending', 'verified', 'declined')),
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists role text not null default 'member';
alter table public.profiles add column if not exists membership_status text not null default 'unverified';
alter table public.profiles add column if not exists notifications_enabled boolean not null default true;

alter table public.profiles enable row level security;

create or replace function public.has_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid())
      and role = any(allowed_roles)
  );
$$;

revoke all on function public.has_role(text[]) from public;
grant execute on function public.has_role(text[]) to authenticated;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

drop policy if exists "Profiles are viewable by their owner" on public.profiles;
drop policy if exists "Profiles are viewable by their owner or admins" on public.profiles;
create policy "Profiles are viewable by their owner or admins"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id or public.has_role(array['admin', 'moderator']));

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id and role = 'member' and membership_status = 'unverified');

drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Users can update own safe fields" on public.profiles;
create policy "Users can update own safe fields"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

create or replace function public.prevent_role_self_escalation()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_role(array['admin']) then
    if new.role is distinct from old.role then
      raise exception 'Only administrators may modify roles.';
    end if;
    if new.membership_status is distinct from old.membership_status
       and not (old.membership_status in ('unverified', 'declined') and new.membership_status = 'pending') then
      raise exception 'Membership verification status can only be reviewed by administrators.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_privilege on public.profiles;
create trigger guard_profile_privilege
before update on public.profiles
for each row execute procedure public.prevent_role_self_escalation();

-- 2. Broadcast settings (In His Presence live stream)
create table if not exists public.broadcast_settings (
  id boolean primary key default true check (id = true),
  display_name text not null default 'In His Presence' check (char_length(display_name) <= 80),
  stream_url text check (stream_url is null or char_length(stream_url) <= 2000),
  is_live boolean not null default false,
  current_programme text default 'Continuous Worship & Word' check (char_length(current_programme) <= 120),
  host_name text default 'The Bride Studio' check (char_length(host_name) <= 80),
  description text default 'Uninterrupted worship, Scripture encouragement, and quiet stillness.' check (char_length(description) <= 320),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.broadcast_settings add column if not exists current_programme text default 'Continuous Worship & Word';
alter table public.broadcast_settings add column if not exists host_name text default 'The Bride Studio';
alter table public.broadcast_settings add column if not exists description text default 'Uninterrupted worship, Scripture encouragement, and quiet stillness.';

insert into public.broadcast_settings (id, display_name, is_live)
values (true, 'In His Presence', false)
on conflict (id) do nothing;

alter table public.broadcast_settings enable row level security;

drop policy if exists "Broadcast settings are readable publicly" on public.broadcast_settings;
create policy "Broadcast settings are readable publicly"
  on public.broadcast_settings for select to anon, authenticated
  using (true);

drop policy if exists "Admins can update broadcast settings" on public.broadcast_settings;
create policy "Admins can update broadcast settings"
  on public.broadcast_settings for all to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

-- 3. Ministry events
create table if not exists public.ministry_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  event_date timestamptz not null,
  location text not null default 'Online Broadcast' check (char_length(location) <= 140),
  category text not null default 'Worship' check (char_length(category) <= 40),
  is_published boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ministry_events enable row level security;

drop policy if exists "Published events are viewable publicly" on public.ministry_events;
create policy "Published events are viewable publicly"
  on public.ministry_events for select to anon, authenticated
  using (is_published = true or public.has_role(array['admin', 'editor']));

drop policy if exists "Staff can manage events" on public.ministry_events;
create policy "Staff can manage events"
  on public.ministry_events for all to authenticated
  using (public.has_role(array['admin', 'editor']))
  with check (public.has_role(array['admin', 'editor']));

-- 4. Announcements & notifications
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  body text not null check (char_length(body) between 4 and 1000),
  category text not null default 'Ministry' check (category in ('Ministry', 'Broadcast', 'Community', 'Scripture')),
  is_pinned boolean not null default false,
  is_published boolean not null default true,
  published_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists "Published announcements are readable publicly" on public.announcements;
create policy "Published announcements are readable publicly"
  on public.announcements for select to anon, authenticated
  using (is_published = true or public.has_role(array['admin', 'editor']));

drop policy if exists "Staff can manage announcements" on public.announcements;
create policy "Staff can manage announcements"
  on public.announcements for all to authenticated
  using (public.has_role(array['admin', 'editor']))
  with check (public.has_role(array['admin', 'editor']));

-- 5. Prayer requests (strict prayer_team + admin access)
create table if not exists public.prayer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text check (char_length(name) <= 80),
  request text not null check (char_length(request) between 5 and 2000),
  is_private boolean not null default true,
  status text not null default 'new' check (status in ('new', 'praying', 'answered', 'archived')),
  created_at timestamptz not null default now()
);

alter table public.prayer_requests enable row level security;

drop policy if exists "Anyone may submit a prayer request" on public.prayer_requests;
create policy "Anyone may submit a prayer request"
  on public.prayer_requests for insert to anon, authenticated
  with check (status = 'new');

drop policy if exists "Prayer team and admins can read prayer requests" on public.prayer_requests;
create policy "Prayer team and admins can read prayer requests"
  on public.prayer_requests for select to authenticated
  using (
    public.has_role(array['admin', 'prayer_team'])
    or (user_id is not null and user_id = (select auth.uid()))
  );

drop policy if exists "Prayer team and admins can update prayer requests" on public.prayer_requests;
create policy "Prayer team and admins can update prayer requests"
  on public.prayer_requests for update to authenticated
  using (public.has_role(array['admin', 'prayer_team']))
  with check (public.has_role(array['admin', 'prayer_team']));

-- 6. Community groups, posts & reports
create table if not exists public.community_groups (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 400),
  cadence text not null default 'Ongoing fellowship' check (char_length(cadence) <= 60),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.community_groups (slug, name, description, cadence) values
  ('scripture-study', 'Scripture Study', 'Thoughtful chapter-by-chapter reading notes, questions, and insights across the Old and New Testaments.', 'Weekly reading rhythm'),
  ('prayer-circle', 'Intercession & Prayer', 'A respectful space to share encouragement and lift up needs together under prayer-team care.', 'Daily prayer watch'),
  ('worship-notes', 'Worship & Ministry', 'Reflections on hymns, psalms, sermons, and broadcasts heard on In His Presence.', 'Ongoing fellowship'),
  ('new-believers', 'Foundations of Faith', 'Warm, welcoming conversation for anyone exploring Christian faith or growing in early discipleship.', 'Guided discussions')
on conflict (slug) do nothing;

alter table public.community_groups enable row level security;

drop policy if exists "Active groups are readable publicly" on public.community_groups;
create policy "Active groups are readable publicly"
  on public.community_groups for select to anon, authenticated
  using (is_active = true or public.has_role(array['admin', 'moderator']));

drop policy if exists "Admins can manage community groups" on public.community_groups;
create policy "Admins can manage community groups"
  on public.community_groups for all to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users(id) on delete set null,
  author_name text not null default 'Community Member' check (char_length(author_name) <= 80),
  group_slug text not null default 'worship-notes' references public.community_groups(slug) on update cascade,
  title text not null check (char_length(title) between 3 and 140),
  body text not null check (char_length(body) between 5 and 2500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.community_posts add column if not exists author_name text not null default 'Community Member';
alter table public.community_posts add column if not exists group_slug text not null default 'worship-notes';

alter table public.community_posts enable row level security;

drop policy if exists "Approved posts are viewable publicly" on public.community_posts;
create policy "Approved posts are viewable publicly"
  on public.community_posts for select to anon, authenticated
  using (
    status = 'approved'
    or (author_id is not null and author_id = (select auth.uid()))
    or public.has_role(array['admin', 'moderator'])
  );

drop policy if exists "Authenticated users can submit posts" on public.community_posts;
create policy "Authenticated users can submit posts"
  on public.community_posts for insert to authenticated
  with check (author_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Moderators can update post status" on public.community_posts;
create policy "Moderators can update post status"
  on public.community_posts for update to authenticated
  using (public.has_role(array['admin', 'moderator']))
  with check (public.has_role(array['admin', 'moderator']));

drop policy if exists "Authors or admins can delete posts" on public.community_posts;
create policy "Authors or admins can delete posts"
  on public.community_posts for delete to authenticated
  using (author_id = (select auth.uid()) or public.has_role(array['admin', 'moderator']));

create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  reporter_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (char_length(reason) between 4 and 400),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

alter table public.post_reports enable row level security;

drop policy if exists "Authenticated users can report posts" on public.post_reports;
create policy "Authenticated users can report posts"
  on public.post_reports for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open');

drop policy if exists "Moderators can read and resolve reports" on public.post_reports;
create policy "Moderators can read and resolve reports"
  on public.post_reports for select to authenticated
  using (public.has_role(array['admin', 'moderator']) or reporter_id = (select auth.uid()));

drop policy if exists "Moderators can update reports" on public.post_reports;
create policy "Moderators can update reports"
  on public.post_reports for update to authenticated
  using (public.has_role(array['admin', 'moderator']))
  with check (public.has_role(array['admin', 'moderator']));

-- 7. Optional membership verification requests
create table if not exists public.membership_verifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  fellowship_name text not null check (char_length(fellowship_name) between 2 and 120),
  note text check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'verified', 'declined')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.membership_verifications enable row level security;

drop policy if exists "Users or admins can view verification requests" on public.membership_verifications;
create policy "Users or admins can view verification requests"
  on public.membership_verifications for select to authenticated
  using (user_id = (select auth.uid()) or public.has_role(array['admin', 'moderator']));

drop policy if exists "Users can submit verification request" on public.membership_verifications;
create policy "Users can submit verification request"
  on public.membership_verifications for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Admins can review verification requests" on public.membership_verifications;
create policy "Admins can review verification requests"
  on public.membership_verifications for update to authenticated
  using (public.has_role(array['admin']))
  with check (public.has_role(array['admin']));

-- 8. Administrative activity log
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) <= 120),
  target_type text not null check (char_length(target_type) <= 60),
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.activity_logs enable row level security;

drop policy if exists "Admins can view activity logs" on public.activity_logs;
create policy "Admins can view activity logs"
  on public.activity_logs for select to authenticated
  using (public.has_role(array['admin']));

drop policy if exists "Staff can append activity logs" on public.activity_logs;
create policy "Staff can append activity logs"
  on public.activity_logs for insert to authenticated
  with check (actor_id = (select auth.uid()) and public.has_role(array['admin', 'editor', 'moderator', 'prayer_team']));
