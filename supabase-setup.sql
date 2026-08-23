-- ============================================================
-- MEDIABOX SUPABASE SETUP
-- ============================================================

create extension if not exists pgcrypto;


-- ============================================================
-- 1. PROFILES
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key
    references auth.users(id)
    on delete cascade,

  username text not null unique
    check (username ~ '^[a-z0-9_]{3,24}$'),

  created_at timestamptz not null default now()
);

alter table public.profiles
enable row level security;


create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin

  insert into public.profiles (
    id,
    username
  )
  values (
    new.id,
    lower(
      coalesce(
        new.raw_user_meta_data ->> 'username',
        split_part(coalesce(new.email, 'user'), '@', 1)
      )
    )
  );

  return new;

exception
  when unique_violation then
    return new;
end;
$$;


drop trigger if exists on_auth_user_created
on auth.users;


create trigger on_auth_user_created
after insert on auth.users
for each row
execute procedure public.handle_new_user();


-- ============================================================
-- 2. RESOLVE LOGIN EMAIL
-- ============================================================

create or replace function public.resolve_login_email(
  login_username text
)
returns text
language sql
security definer
set search_path = public, auth
as $$
  select email
  from auth.users
  where id = (
    select id
    from public.profiles
    where username = lower(login_username)
  )
  limit 1;
$$;


revoke all
on function public.resolve_login_email(text)
from public;


grant execute
on function public.resolve_login_email(text)
to anon, authenticated;


-- ============================================================
-- 3. MEDIABOX STORAGE BUCKET
-- ============================================================

insert into storage.buckets (
  id,
  name,
  public
)
values (
  'mediabox-files',
  'mediabox-files',
  true
)
on conflict (id)
do update
set public = true;


-- ============================================================
-- 4. STORAGE POLICIES
-- ============================================================

drop policy if exists
"Authenticated users can upload MediaBox files"
on storage.objects;

drop policy if exists
"Authenticated users can read MediaBox files"
on storage.objects;

drop policy if exists
"Authenticated users can update their MediaBox files"
on storage.objects;

drop policy if exists
"Authenticated users can delete their MediaBox files"
on storage.objects;


-- ------------------------------------------------------------
-- INSERT
-- ------------------------------------------------------------

create policy
"Authenticated users can upload MediaBox files"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'mediabox-files'
  and (storage.foldername(name))[1] =
      (select auth.uid()::text)
);


-- ------------------------------------------------------------
-- SELECT
--
-- Needed for authenticated Storage operations and object
-- metadata returned by uploads.
-- ------------------------------------------------------------

create policy
"Authenticated users can read MediaBox files"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'mediabox-files'
  and owner_id =
      (select auth.uid()::text)
);


-- ------------------------------------------------------------
-- UPDATE
-- ------------------------------------------------------------

create policy
"Authenticated users can update their MediaBox files"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'mediabox-files'
  and owner_id =
      (select auth.uid()::text)
)
with check (
  bucket_id = 'mediabox-files'
  and (storage.foldername(name))[1] =
      (select auth.uid()::text)
);


-- ------------------------------------------------------------
-- DELETE
-- ------------------------------------------------------------

create policy
"Authenticated users can delete their MediaBox files"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'mediabox-files'
  and owner_id =
      (select auth.uid()::text)
);


-- ============================================================
-- 5. USER FILE METADATA
--
-- Actual file bytes live in Supabase Storage.
-- This table stores the MediaBox library information.
-- ============================================================

create table if not exists public.user_files (

  id text primary key,

  owner_id uuid not null
    references auth.users(id)
    on delete cascade,

  name text not null,

  original_name text not null,

  type text not null,

  extension text not null default '',

  size bigint not null default 0,

  storage_path text not null,

  folder_id text,

  category text not null default 'Others',

  tags text[] not null default '{}',

  description text not null default '',

  created_at timestamptz not null default now(),

  updated_at timestamptz not null default now(),

  is_favorite boolean not null default false,

  is_deleted boolean not null default false
);


create index if not exists
user_files_owner_id_idx
on public.user_files(owner_id);


create index if not exists
user_files_owner_updated_idx
on public.user_files(
  owner_id,
  updated_at desc
);


create index if not exists
user_files_owner_deleted_idx
on public.user_files(
  owner_id,
  is_deleted
);


alter table public.user_files
enable row level security;


-- ============================================================
-- 6. USER FILE POLICIES
-- ============================================================

drop policy if exists
"Users can view their own MediaBox files"
on public.user_files;

drop policy if exists
"Users can create their own MediaBox files"
on public.user_files;

drop policy if exists
"Users can update their own MediaBox files"
on public.user_files;

drop policy if exists
"Users can delete their own MediaBox files"
on public.user_files;


-- SELECT

create policy
"Users can view their own MediaBox files"
on public.user_files
for select
to authenticated
using (
  owner_id =
    (select auth.uid())
);


-- INSERT

create policy
"Users can create their own MediaBox files"
on public.user_files
for insert
to authenticated
with check (
  owner_id =
    (select auth.uid())
);


-- UPDATE

create policy
"Users can update their own MediaBox files"
on public.user_files
for update
to authenticated
using (
  owner_id =
    (select auth.uid())
)
with check (
  owner_id =
    (select auth.uid())
);


-- DELETE

create policy
"Users can delete their own MediaBox files"
on public.user_files
for delete
to authenticated
using (
  owner_id =
    (select auth.uid())
);


grant select, insert, update, delete
on public.user_files
to authenticated;


-- ============================================================
-- 7. PUBLIC SHARED FILES
-- ============================================================

create table if not exists public.shared_files (

  token uuid primary key
    default gen_random_uuid(),

  owner_id uuid not null
    references auth.users(id)
    on delete cascade,

  source_file_id text not null,

  name text not null,

  type text not null,

  extension text not null default '',

  size bigint not null default 0,

  description text not null default '',

  file_url text not null,

  created_at timestamptz not null default now()
);


alter table public.shared_files
enable row level security;


drop policy if exists
"Users can create their own shared files"
on public.shared_files;

drop policy if exists
"Users can view their own shared files"
on public.shared_files;


create policy
"Users can create their own shared files"
on public.shared_files
for insert
to authenticated
with check (
  owner_id =
    (select auth.uid())
);


create policy
"Users can view their own shared files"
on public.shared_files
for select
to authenticated
using (
  owner_id =
    (select auth.uid())
);


grant insert, select
on public.shared_files
to authenticated;


-- ============================================================
-- 8. CREATE PUBLIC SHARE
-- ============================================================

create or replace function public.create_public_share(
  source_file_id text,
  share_name text,
  share_type text,
  share_extension text,
  share_size bigint,
  share_description text,
  share_file_url text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_token uuid;
begin

  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  insert into public.shared_files (
    owner_id,
    source_file_id,
    name,
    type,
    extension,
    size,
    description,
    file_url
  )
  values (
    auth.uid(),
    source_file_id,
    share_name,
    share_type,
    share_extension,
    share_size,
    share_description,
    share_file_url
  )
  returning token
  into new_token;

  return new_token;

end;
$$;


revoke all
on function public.create_public_share(
  text,
  text,
  text,
  text,
  bigint,
  text,
  text
)
from public;


grant execute
on function public.create_public_share(
  text,
  text,
  text,
  text,
  bigint,
  text,
  text
)
to authenticated;


-- ============================================================
-- 9. PUBLIC SHARE RETRIEVAL
-- ============================================================

create or replace function public.get_public_share(
  share_token uuid
)
returns table (
  token uuid,
  name text,
  type text,
  extension text,
  size bigint,
  description text,
  file_url text
)
language sql
security definer
set search_path = public
as $$
  select
    s.token,
    s.name,
    s.type,
    s.extension,
    s.size,
    s.description,
    s.file_url
  from public.shared_files s
  where s.token = share_token;
$$;


revoke all
on function public.get_public_share(uuid)
from public;


grant execute
on function public.get_public_share(uuid)
to anon, authenticated;


-- ============================================================
-- END MEDIABOX SUPABASE SETUP
-- ============================================================