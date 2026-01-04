-- Minimal schema for sharing visualizer runs.
-- Apply this in Supabase SQL editor.

create extension if not exists pgcrypto;

create table if not exists public.run_snapshots (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid null references auth.users (id) on delete set null,

  selected_type_id text not null,
  code text not null,
  inputs_text text not null default '',
  steps jsonb not null,

  is_public boolean not null default true
);

alter table public.run_snapshots enable row level security;

-- Anyone can read public snapshots; authenticated users can also read their own.
create policy if not exists "read public or own snapshots"
  on public.run_snapshots
  for select
  using (is_public = true or user_id = auth.uid());

-- Only authenticated users can create snapshots.
create policy if not exists "insert own snapshots"
  on public.run_snapshots
  for insert
  with check (auth.uid() is not null and user_id = auth.uid());

-- User notebook storage (Problems per algorithm type).
-- This is an optional enhancement: localStorage remains the default.
create table if not exists public.user_notebooks (
  user_id uuid primary key references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now(),
  problems jsonb not null
);

alter table public.user_notebooks enable row level security;

create policy if not exists "select own notebook"
  on public.user_notebooks
  for select
  using (auth.uid() = user_id);

create policy if not exists "insert own notebook"
  on public.user_notebooks
  for insert
  with check (auth.uid() = user_id);

create policy if not exists "update own notebook"
  on public.user_notebooks
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Owners can update/delete their snapshots.
create policy if not exists "update own snapshots"
  on public.run_snapshots
  for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy if not exists "delete own snapshots"
  on public.run_snapshots
  for delete
  using (user_id = auth.uid());
