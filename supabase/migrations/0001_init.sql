-- Ajaia Docs initial schema
-- Run this in Supabase SQL editor or via supabase db push.

create extension if not exists "pgcrypto";

-- Profiles (mirrors auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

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
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Documents
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null default 'Untitled document',
  content_json jsonb not null default '{"type":"doc","content":[{"type":"paragraph"}]}'::jsonb,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  is_starred boolean not null default false,
  is_trashed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists documents_owner_id_idx on public.documents(owner_id);
create index if not exists documents_updated_at_idx on public.documents(updated_at desc);
create index if not exists documents_owner_trashed_idx on public.documents(owner_id, is_trashed);

alter table public.documents enable row level security;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_documents_updated_at on public.documents;
create trigger set_documents_updated_at
  before update on public.documents
  for each row execute procedure public.set_updated_at();

-- Shares
create type public.document_permission as enum ('editor', 'viewer');

create table if not exists public.document_shares (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  shared_with_user_id uuid not null references public.profiles(id) on delete cascade,
  permission public.document_permission not null default 'viewer',
  created_at timestamptz not null default now(),
  unique (document_id, shared_with_user_id)
);

create index if not exists document_shares_document_id_idx on public.document_shares(document_id);
create index if not exists document_shares_shared_with_user_id_idx on public.document_shares(shared_with_user_id);

alter table public.document_shares enable row level security;

-- Attachments (tracks uploaded source files)
create table if not exists public.document_attachments (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete cascade,
  filename text not null,
  storage_path text not null,
  file_size integer not null,
  mime_type text not null,
  created_at timestamptz not null default now()
);

create index if not exists document_attachments_document_id_idx on public.document_attachments(document_id);

alter table public.document_attachments enable row level security;

-- Helper functions for RLS (security definer to avoid recursive policy lookups)
create or replace function public.is_document_owner(doc_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = doc_id and d.owner_id = auth.uid()
  );
$$;

create or replace function public.has_document_access(doc_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = doc_id and d.owner_id = auth.uid()
  )
  or exists (
    select 1 from public.document_shares s
    where s.document_id = doc_id and s.shared_with_user_id = auth.uid()
  );
$$;

create or replace function public.can_edit_document(doc_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.documents d
    where d.id = doc_id and d.owner_id = auth.uid()
  )
  or exists (
    select 1 from public.document_shares s
    where s.document_id = doc_id
      and s.shared_with_user_id = auth.uid()
      and s.permission = 'editor'
  );
$$;

-- RLS: profiles
drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- RLS: documents
drop policy if exists "Users can view own or shared documents" on public.documents;
create policy "Users can view own or shared documents"
  on public.documents for select
  to authenticated
  using (owner_id = auth.uid() or public.has_document_access(id));

drop policy if exists "Users can create own documents" on public.documents;
create policy "Users can create own documents"
  on public.documents for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "Owners and editors can update documents" on public.documents;
create policy "Owners and editors can update documents"
  on public.documents for update
  to authenticated
  using (public.can_edit_document(id))
  with check (public.can_edit_document(id));

drop policy if exists "Owners can delete documents" on public.documents;
create policy "Owners can delete documents"
  on public.documents for delete
  to authenticated
  using (owner_id = auth.uid());

-- RLS: document_shares
drop policy if exists "Owner or recipient can view shares" on public.document_shares;
create policy "Owner or recipient can view shares"
  on public.document_shares for select
  to authenticated
  using (shared_with_user_id = auth.uid() or public.is_document_owner(document_id));

drop policy if exists "Owners can create shares" on public.document_shares;
create policy "Owners can create shares"
  on public.document_shares for insert
  to authenticated
  with check (public.is_document_owner(document_id));

drop policy if exists "Owners can update shares" on public.document_shares;
create policy "Owners can update shares"
  on public.document_shares for update
  to authenticated
  using (public.is_document_owner(document_id))
  with check (public.is_document_owner(document_id));

drop policy if exists "Owners can delete shares" on public.document_shares;
create policy "Owners can delete shares"
  on public.document_shares for delete
  to authenticated
  using (public.is_document_owner(document_id));

-- RLS: attachments
drop policy if exists "Users with access can view attachments" on public.document_attachments;
create policy "Users with access can view attachments"
  on public.document_attachments for select
  to authenticated
  using (public.has_document_access(document_id));

drop policy if exists "Owners and editors can add attachments" on public.document_attachments;
create policy "Owners and editors can add attachments"
  on public.document_attachments for insert
  to authenticated
  with check (public.can_edit_document(document_id) and uploaded_by = auth.uid());

drop policy if exists "Owners can delete attachments" on public.document_attachments;
create policy "Owners can delete attachments"
  on public.document_attachments for delete
  to authenticated
  using (public.is_document_owner(document_id));

-- Storage bucket for uploads (run in Supabase dashboard or via SQL)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'document-uploads',
  'document-uploads',
  false,
  5242880,
  array['text/plain','text/markdown','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do nothing;

-- Storage policies
drop policy if exists "Authenticated users can upload to document-uploads" on storage.objects;
create policy "Authenticated users can upload to document-uploads"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'document-uploads' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can read own uploads" on storage.objects;
create policy "Users can read own uploads"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'document-uploads' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can delete own uploads" on storage.objects;
create policy "Users can delete own uploads"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'document-uploads' and (storage.foldername(name))[1] = auth.uid()::text);
