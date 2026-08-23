-- Run once in Supabase: SQL Editor > New query.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Used only to turn a username into the account email before password verification.
create or replace function public.resolve_login_email(login_username text)
returns text language sql security definer set search_path = public, auth as $$
  select email from auth.users
  where id = (select id from public.profiles where username = lower(login_username))
  limit 1;
$$;

grant execute on function public.resolve_login_email(text) to anon;

-- Public, read-only file sharing. Apply this section to enable links that do not require login.
insert into storage.buckets (id, name, public)
values ('mediabox-files', 'mediabox-files', true)
on conflict (id) do update set public = true;

drop policy if exists "Authenticated users can upload MediaBox files" on storage.objects;
drop policy if exists "Authenticated users can update their MediaBox files" on storage.objects;

create policy "Authenticated users can upload MediaBox files"
on storage.objects for insert to authenticated
with check (bucket_id = 'mediabox-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Authenticated users can update their MediaBox files"
on storage.objects for update to authenticated
using (bucket_id = 'mediabox-files' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'mediabox-files' and (storage.foldername(name))[1] = auth.uid()::text);

create table if not exists public.shared_files (
  token uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  source_file_id text not null,
  name text not null,
  type text not null,
  extension text not null default '',
  size bigint not null default 0,
  description text not null default '',
  file_url text not null,
  created_at timestamptz not null default now()
);

alter table public.shared_files enable row level security;

drop policy if exists "Users can create their own shared files" on public.shared_files;
drop policy if exists "Users can view their own shared files" on public.shared_files;

create policy "Users can create their own shared files"
on public.shared_files for insert to authenticated
with check (owner_id = auth.uid());

create policy "Users can view their own shared files"
on public.shared_files for select to authenticated
using (owner_id = auth.uid());

grant insert on public.shared_files to authenticated;
grant select on public.shared_files to authenticated;

-- Creates shares securely using the authenticated user's ID from the session.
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
  returning token into new_token;

  return new_token;
end;
$$;

revoke all on function public.create_public_share(text, text, text, text, bigint, text, text) from public;
grant execute on function public.create_public_share(text, text, text, text, bigint, text, text) to authenticated;

create or replace function public.get_public_share(share_token uuid)
returns table (token uuid, name text, type text, extension text, size bigint, description text, file_url text)
language sql security definer set search_path = public as $$
  select s.token, s.name, s.type, s.extension, s.size, s.description, s.file_url
  from public.shared_files s
  where s.token = share_token;
$$;

revoke all on function public.get_public_share(uuid) from public;
grant execute on function public.get_public_share(uuid) to anon, authenticated;
