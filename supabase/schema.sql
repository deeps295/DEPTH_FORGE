-- =============================================================================
-- DepthForge PostgreSQL + Supabase Schema & Row Level Security (RLS)
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. User Profiles (synced with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles are viewable by owner"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically provision profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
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

-- 2. Projects (Saved user 3D reconstructions)
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  category text default 'Product Prototype',
  status text not null default 'completed' check (status in ('queued', 'processing', 'completed', 'failed')),
  engine_used text not null,
  source_image_url text,
  preprocessed_image_url text,
  depth_map_url text,
  glb_url text,
  obj_url text,
  stl_url text,
  vertex_count integer not null default 0,
  face_count integer not null default 0,
  dimensions jsonb default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_user_id on public.projects (user_id, created_at desc);
create index if not exists idx_projects_public on public.projects (is_public, created_at desc);

alter table public.projects enable row level security;

create policy "Users can view own projects or public gallery projects"
  on public.projects for select
  using (auth.uid() = user_id or is_public = true);

create policy "Users can create own projects"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "Users can update own projects"
  on public.projects for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own projects"
  on public.projects for delete
  using (auth.uid() = user_id);

-- 3. Generation History (Audit log of every reconstruction run)
create table if not exists public.generation_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  job_id text not null,
  engine_requested text not null,
  engine_executed text not null,
  status text not null check (status in ('completed', 'failed')),
  duration_ms integer not null default 0,
  vertex_count integer not null default 0,
  face_count integer not null default 0,
  error_message text,
  created_at timestamptz not null default now()
);

create index if not exists idx_history_user_id on public.generation_history (user_id, created_at desc);

alter table public.generation_history enable row level security;

create policy "Users can view their own generation history"
  on public.generation_history for select
  using (auth.uid() = user_id);

create policy "Users can insert their own generation history"
  on public.generation_history for insert
  with check (auth.uid() = user_id);

-- 4. Supabase Storage Buckets & Policies
insert into storage.buckets (id, name, public)
values
  ('depthforge-uploads', 'depthforge-uploads', false),
  ('depthforge-models', 'depthforge-models', true)
on conflict (id) do nothing;

create policy "Authenticated users can upload source images to their folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'depthforge-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Users can read their own uploaded source images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'depthforge-uploads'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Authenticated users can upload generated 3D models to their folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'depthforge-models'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Public read access for depthforge-models"
  on storage.objects for select
  using (bucket_id = 'depthforge-models');
