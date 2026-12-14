-- NOOR cloud schema (Supabase / PostgreSQL). UNTESTED against a live Supabase project: review before applying.
-- Matches providers/supabase.js: rows are upserted on (user_id, client_id) with the client record in `payload`.
-- Privacy: worship data is private. RLS lets a user read and write ONLY their own rows. No table is publicly readable.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  language text not null default 'en' check (language in ('en','bn','ar')),
  settings jsonb not null default '{}'::jsonb,   -- theme, prayer method, asr, notification prefs, location (user-chosen)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy profiles_own on public.profiles for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

create table if not exists public.tasbih_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists tasbih_sessions_user_updated_idx on public.tasbih_sessions (user_id, updated_at);
alter table public.tasbih_sessions enable row level security;
create policy tasbih_sessions_select_own on public.tasbih_sessions for select to authenticated using (user_id = auth.uid());
create policy tasbih_sessions_insert_own on public.tasbih_sessions for insert to authenticated with check (user_id = auth.uid());
create policy tasbih_sessions_update_own on public.tasbih_sessions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tasbih_sessions_delete_own on public.tasbih_sessions for delete to authenticated using (user_id = auth.uid());

create table if not exists public.tasbih_daily_stats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists tasbih_daily_stats_user_updated_idx on public.tasbih_daily_stats (user_id, updated_at);
alter table public.tasbih_daily_stats enable row level security;
create policy tasbih_daily_stats_select_own on public.tasbih_daily_stats for select to authenticated using (user_id = auth.uid());
create policy tasbih_daily_stats_insert_own on public.tasbih_daily_stats for insert to authenticated with check (user_id = auth.uid());
create policy tasbih_daily_stats_update_own on public.tasbih_daily_stats for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy tasbih_daily_stats_delete_own on public.tasbih_daily_stats for delete to authenticated using (user_id = auth.uid());

create table if not exists public.custom_dhikr (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists custom_dhikr_user_updated_idx on public.custom_dhikr (user_id, updated_at);
alter table public.custom_dhikr enable row level security;
create policy custom_dhikr_select_own on public.custom_dhikr for select to authenticated using (user_id = auth.uid());
create policy custom_dhikr_insert_own on public.custom_dhikr for insert to authenticated with check (user_id = auth.uid());
create policy custom_dhikr_update_own on public.custom_dhikr for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy custom_dhikr_delete_own on public.custom_dhikr for delete to authenticated using (user_id = auth.uid());

create table if not exists public.user_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists user_favorites_user_updated_idx on public.user_favorites (user_id, updated_at);
alter table public.user_favorites enable row level security;
create policy user_favorites_select_own on public.user_favorites for select to authenticated using (user_id = auth.uid());
create policy user_favorites_insert_own on public.user_favorites for insert to authenticated with check (user_id = auth.uid());
create policy user_favorites_update_own on public.user_favorites for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy user_favorites_delete_own on public.user_favorites for delete to authenticated using (user_id = auth.uid());

create table if not exists public.quran_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists quran_bookmarks_user_updated_idx on public.quran_bookmarks (user_id, updated_at);
alter table public.quran_bookmarks enable row level security;
create policy quran_bookmarks_select_own on public.quran_bookmarks for select to authenticated using (user_id = auth.uid());
create policy quran_bookmarks_insert_own on public.quran_bookmarks for insert to authenticated with check (user_id = auth.uid());
create policy quran_bookmarks_update_own on public.quran_bookmarks for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy quran_bookmarks_delete_own on public.quran_bookmarks for delete to authenticated using (user_id = auth.uid());

create table if not exists public.quran_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists quran_progress_user_updated_idx on public.quran_progress (user_id, updated_at);
alter table public.quran_progress enable row level security;
create policy quran_progress_select_own on public.quran_progress for select to authenticated using (user_id = auth.uid());
create policy quran_progress_insert_own on public.quran_progress for insert to authenticated with check (user_id = auth.uid());
create policy quran_progress_update_own on public.quran_progress for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy quran_progress_delete_own on public.quran_progress for delete to authenticated using (user_id = auth.uid());

create table if not exists public.ibadah_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists ibadah_logs_user_updated_idx on public.ibadah_logs (user_id, updated_at);
alter table public.ibadah_logs enable row level security;
create policy ibadah_logs_select_own on public.ibadah_logs for select to authenticated using (user_id = auth.uid());
create policy ibadah_logs_insert_own on public.ibadah_logs for insert to authenticated with check (user_id = auth.uid());
create policy ibadah_logs_update_own on public.ibadah_logs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ibadah_logs_delete_own on public.ibadah_logs for delete to authenticated using (user_id = auth.uid());

create table if not exists public.ibadah_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists ibadah_goals_user_updated_idx on public.ibadah_goals (user_id, updated_at);
alter table public.ibadah_goals enable row level security;
create policy ibadah_goals_select_own on public.ibadah_goals for select to authenticated using (user_id = auth.uid());
create policy ibadah_goals_insert_own on public.ibadah_goals for insert to authenticated with check (user_id = auth.uid());
create policy ibadah_goals_update_own on public.ibadah_goals for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy ibadah_goals_delete_own on public.ibadah_goals for delete to authenticated using (user_id = auth.uid());

create table if not exists public.prayer_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id text not null,                       -- id generated on the device (offline-first)
  payload jsonb not null,                        -- the client record
  updated_at timestamptz not null default now(), -- client-supplied for last-writer-wins
  created_at timestamptz not null default now(),
  unique (user_id, client_id)
);
create index if not exists prayer_logs_user_updated_idx on public.prayer_logs (user_id, updated_at);
alter table public.prayer_logs enable row level security;
create policy prayer_logs_select_own on public.prayer_logs for select to authenticated using (user_id = auth.uid());
create policy prayer_logs_insert_own on public.prayer_logs for insert to authenticated with check (user_id = auth.uid());
create policy prayer_logs_update_own on public.prayer_logs for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy prayer_logs_delete_own on public.prayer_logs for delete to authenticated using (user_id = auth.uid());

-- Content tables (Dhikr/Dua libraries, managed by admins). Readable by everyone ONLY when reviewed.
create table if not exists public.content_items (
  id text primary key,
  kind text not null check (kind in ('dhikr','dua')),
  body jsonb not null,                -- arabic, transliteration, translations, reference
  source text,                        -- required before status = 'reviewed'
  authenticity text,                  -- null = not graded
  status text not null default 'pending' check (status in ('pending','reviewed','rejected')),
  reviewed_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);
alter table public.content_items enable row level security;
create policy content_read_reviewed on public.content_items for select to anon, authenticated using (status = 'reviewed' and source is not null);
-- Writes happen only with the service role (admin tooling, server side). No client policy grants write access.

-- Account deletion: deleting auth.users cascades to every table above.
