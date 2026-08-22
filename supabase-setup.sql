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
