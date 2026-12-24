-- Prompt Studio initial Supabase schema
-- Includes user-owned saved_prompts and user_settings tables, indexes,
-- updated_at trigger, and strict Row Level Security (RLS) policies.

-- Enable pgcrypto if not already enabled for gen_random_uuid()
create extension if not exists pgcrypto;

-- Shared trigger function to maintain updated_at timestamps
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =============================================================================
-- saved_prompts
-- =============================================================================
create table if not exists public.saved_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0 and char_length(title) <= 200),
  original_input text not null check (char_length(trim(original_input)) > 0 and char_length(original_input) <= 20000),
  generated_prompt text not null check (char_length(trim(generated_prompt)) > 0 and char_length(generated_prompt) <= 40000),
  clarifications jsonb,
  is_favorite boolean not null default false,
  client_import_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saved_prompts_clarifications_is_array
    check (clarifications is null or jsonb_typeof(clarifications) = 'array')
);

-- Indexes for listing recent prompts, filtering favorites, and idempotent imports
create index if not exists idx_saved_prompts_user_created
  on public.saved_prompts (user_id, created_at desc);

create index if not exists idx_saved_prompts_user_favorite
  on public.saved_prompts (user_id, created_at desc)
  where is_favorite = true;

create unique index if not exists idx_saved_prompts_user_client_import
  on public.saved_prompts (user_id, client_import_id)
  where client_import_id is not null;

drop trigger if exists trg_saved_prompts_updated_at on public.saved_prompts;
create trigger trg_saved_prompts_updated_at
  before update on public.saved_prompts
  for each row execute function public.set_updated_at();

alter table public.saved_prompts enable row level security;

drop policy if exists "saved_prompts_select_own" on public.saved_prompts;
create policy "saved_prompts_select_own"
  on public.saved_prompts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "saved_prompts_insert_own" on public.saved_prompts;
create policy "saved_prompts_insert_own"
  on public.saved_prompts
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_prompts_update_own" on public.saved_prompts;
create policy "saved_prompts_update_own"
  on public.saved_prompts
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_prompts_delete_own" on public.saved_prompts;
create policy "saved_prompts_delete_own"
  on public.saved_prompts
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- user_settings
-- =============================================================================
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  theme text not null default 'light' check (theme in ('light', 'dark', 'system')),
  demo_mode boolean not null default false,
  display_name text not null default '' check (char_length(display_name) <= 100),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_user_settings_updated_at on public.user_settings;
create trigger trg_user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

drop policy if exists "user_settings_select_own" on public.user_settings;
create policy "user_settings_select_own"
  on public.user_settings
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_settings_insert_own" on public.user_settings;
create policy "user_settings_insert_own"
  on public.user_settings
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_settings_update_own" on public.user_settings;
create policy "user_settings_update_own"
  on public.user_settings
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_settings_delete_own" on public.user_settings;
create policy "user_settings_delete_own"
  on public.user_settings
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
