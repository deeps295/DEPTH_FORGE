-- =============================================================================
-- DepthForge Migration 001: Core Schema, Indexes, RLS Policies & Private Buckets
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  email text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_name text not null,
  original_image_path text not null,
  processed_image_path text,
  model_path text not null,
  model_format text not null default 'glb',
  model_metadata jsonb not null default '{}'::jsonb,
  status text not null default 'completed' check (status in ('queued', 'processing', 'completed', 'failed')),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_user_created on public.projects (user_id, created_at desc);
create index if not exists idx_projects_status on public.projects (status);

alter table public.projects enable row level security;

create policy "projects_select_own_or_public"
  on public.projects for select
  using (auth.uid() = user_id or is_public = true);

create policy "projects_insert_own"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "projects_update_own"
  on public.projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "projects_delete_own"
  on public.projects for delete
  using (auth.uid() = user_id);

-- 3. Generation Jobs
create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  status text not null default 'queued' check (status in ('queued', 'processing', 'completed', 'failed')),
  progress_stage text not null default 'uploaded',
  error_message text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_generation_jobs_user on public.generation_jobs (user_id, created_at desc);

alter table public.generation_jobs enable row level security;

create policy "generation_jobs_select_own"
  on public.generation_jobs for select
  using (auth.uid() = user_id);

create policy "generation_jobs_insert_own"
  on public.generation_jobs for insert
  with check (auth.uid() = user_id);

create policy "generation_jobs_update_own"
  on public.generation_jobs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. Generation History
create table if not exists public.generation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  job_id uuid references public.generation_jobs (id) on delete set null,
  input_image_path text,
  status text not null check (status in ('processing', 'completed', 'failed')),
  processing_time integer not null default 0,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_generation_history_user on public.generation_history (user_id, created_at desc);

alter table public.generation_history enable row level security;

create policy "generation_history_select_own"
  on public.generation_history for select
  using (auth.uid() = user_id);

create policy "generation_history_insert_own"
  on public.generation_history for insert
  with check (auth.uid() = user_id);

-- 5. Private Storage Buckets
insert into storage.buckets (id, name, public)
values
  ('uploaded-images', 'uploaded-images', false),
  ('generated-models', 'generated-models', false)
on conflict (id) do nothing;

create policy "uploaded_images_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'uploaded-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "uploaded_images_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'uploaded-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "uploaded_images_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'uploaded-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "generated_models_insert_own"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'generated-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "generated_models_select_own"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'generated-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "generated_models_delete_own"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'generated-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 6. Auto-update updated_at and lock down anonymous table privileges
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute procedure public.set_updated_at();

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on public.profiles, public.projects, public.generation_jobs, public.generation_history to authenticated;
