-- Plantilla de CMS.
-- Pégala en el SQL Editor de Supabase (o aplícala con la CLI) una sola vez por proyecto.
-- El primer usuario que ya exista en Authentication queda como administrador.
-- Los siguientes entran como lectores hasta que un administrador les cambie el rol.

create extension if not exists pgcrypto;

do $$ begin
  create type public.cms_role as enum ('viewer', 'editor', 'admin');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.cms_status as enum ('draft', 'published', 'archived');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.cms_lead_status as enum ('new', 'contacted', 'closed');
exception when duplicate_object then null;
end $$;

create table if not exists public.cms_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role public.cms_role not null default 'viewer',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cms_media (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  url text not null,
  alt text not null default '',
  mime text not null,
  created_by uuid references public.cms_profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.cms_entries (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  slug text not null,
  status public.cms_status not null default 'draft',
  sort integer not null default 0,
  cover_id uuid references public.cms_media (id) on delete set null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, slug)
);

create table if not exists public.cms_pages (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.cms_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text not null default '',
  message text not null,
  status public.cms_lead_status not null default 'new',
  source text not null default 'contact',
  created_at timestamptz not null default now()
);

create table if not exists public.cms_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.cms_profiles (id) on delete set null,
  action text not null,
  resource text not null,
  record_id text,
  created_at timestamptz not null default now()
);

create index if not exists cms_entries_type_status_idx on public.cms_entries (type, status, sort);
create index if not exists cms_leads_created_idx on public.cms_leads (created_at desc);

create or replace function public.cms_touch()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cms_entries_touch on public.cms_entries;
create trigger cms_entries_touch before update on public.cms_entries
for each row execute function public.cms_touch();

drop trigger if exists cms_pages_touch on public.cms_pages;
create trigger cms_pages_touch before update on public.cms_pages
for each row execute function public.cms_touch();

create or replace function public.cms_role()
returns public.cms_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.cms_profiles where id = auth.uid() and active
$$;

create or replace function public.cms_is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.cms_role() is not null
$$;

create or replace function public.cms_can_write()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.cms_role() in ('editor', 'admin')
$$;

create or replace function public.cms_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.cms_role() = 'admin'
$$;

grant execute on function public.cms_role() to anon, authenticated;
grant execute on function public.cms_is_staff() to anon, authenticated;
grant execute on function public.cms_can_write() to anon, authenticated;
grant execute on function public.cms_is_admin() to anon, authenticated;

alter table public.cms_profiles enable row level security;
alter table public.cms_media enable row level security;
alter table public.cms_entries enable row level security;
alter table public.cms_pages enable row level security;
alter table public.cms_leads enable row level security;
alter table public.cms_audit enable row level security;

drop policy if exists cms_profiles_select on public.cms_profiles;
create policy cms_profiles_select on public.cms_profiles
for select to authenticated
using (id = auth.uid() or public.cms_is_admin());

drop policy if exists cms_profiles_update on public.cms_profiles;
create policy cms_profiles_update on public.cms_profiles
for update to authenticated
using (public.cms_is_admin())
with check (public.cms_is_admin());

drop policy if exists cms_entries_public_read on public.cms_entries;
create policy cms_entries_public_read on public.cms_entries
for select to anon, authenticated
using (status = 'published');

drop policy if exists cms_entries_staff_read on public.cms_entries;
create policy cms_entries_staff_read on public.cms_entries
for select to authenticated
using (public.cms_is_staff());

drop policy if exists cms_entries_insert on public.cms_entries;
create policy cms_entries_insert on public.cms_entries
for insert to authenticated
with check (public.cms_can_write());

drop policy if exists cms_entries_update on public.cms_entries;
create policy cms_entries_update on public.cms_entries
for update to authenticated
using (public.cms_can_write())
with check (public.cms_can_write());

drop policy if exists cms_entries_delete on public.cms_entries;
create policy cms_entries_delete on public.cms_entries
for delete to authenticated
using (public.cms_can_write());

drop policy if exists cms_pages_read on public.cms_pages;
create policy cms_pages_read on public.cms_pages
for select to anon, authenticated
using (true);

drop policy if exists cms_pages_insert on public.cms_pages;
create policy cms_pages_insert on public.cms_pages
for insert to authenticated
with check (case when key in ('settings', 'seo') then public.cms_is_admin() else public.cms_can_write() end);

drop policy if exists cms_pages_update on public.cms_pages;
create policy cms_pages_update on public.cms_pages
for update to authenticated
using (case when key in ('settings', 'seo') then public.cms_is_admin() else public.cms_can_write() end)
with check (case when key in ('settings', 'seo') then public.cms_is_admin() else public.cms_can_write() end);

drop policy if exists cms_leads_insert on public.cms_leads;
create policy cms_leads_insert on public.cms_leads
for insert to anon, authenticated
with check (char_length(name) between 1 and 160 and char_length(message) between 1 and 5000 and status = 'new');

drop policy if exists cms_leads_select on public.cms_leads;
create policy cms_leads_select on public.cms_leads
for select to authenticated
using (public.cms_is_staff());

drop policy if exists cms_leads_update on public.cms_leads;
create policy cms_leads_update on public.cms_leads
for update to authenticated
using (public.cms_can_write())
with check (public.cms_can_write());

drop policy if exists cms_media_read on public.cms_media;
create policy cms_media_read on public.cms_media
for select to anon, authenticated
using (true);

drop policy if exists cms_media_insert on public.cms_media;
create policy cms_media_insert on public.cms_media
for insert to authenticated
with check (public.cms_can_write());

drop policy if exists cms_media_update on public.cms_media;
create policy cms_media_update on public.cms_media
for update to authenticated
using (public.cms_can_write())
with check (public.cms_can_write());

drop policy if exists cms_media_delete on public.cms_media;
create policy cms_media_delete on public.cms_media
for delete to authenticated
using (public.cms_can_write());

drop policy if exists cms_audit_insert on public.cms_audit;
create policy cms_audit_insert on public.cms_audit
for insert to authenticated
with check (public.cms_can_write());

drop policy if exists cms_audit_select on public.cms_audit;
create policy cms_audit_select on public.cms_audit
for select to authenticated
using (public.cms_is_admin());

grant select on public.cms_entries, public.cms_pages, public.cms_media to anon;
grant insert on public.cms_leads to anon;
grant select, insert, update, delete on public.cms_profiles, public.cms_media, public.cms_entries, public.cms_pages, public.cms_leads, public.cms_audit to authenticated;

insert into storage.buckets (id, name, public)
values ('cms-media', 'cms-media', true)
on conflict (id) do nothing;

drop policy if exists cms_storage_read on storage.objects;
create policy cms_storage_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'cms-media');

drop policy if exists cms_storage_insert on storage.objects;
create policy cms_storage_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'cms-media' and public.cms_can_write());

drop policy if exists cms_storage_update on storage.objects;
create policy cms_storage_update on storage.objects
for update to authenticated
using (bucket_id = 'cms-media' and public.cms_can_write());

drop policy if exists cms_storage_delete on storage.objects;
create policy cms_storage_delete on storage.objects
for delete to authenticated
using (bucket_id = 'cms-media' and public.cms_can_write());

create or replace function public.cms_on_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assigned public.cms_role;
begin
  if exists (select 1 from public.cms_profiles) then
    assigned := 'viewer';
  else
    assigned := 'admin';
  end if;

  insert into public.cms_profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    assigned
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists cms_on_auth_user on auth.users;
create trigger cms_on_auth_user
after insert on auth.users
for each row execute function public.cms_on_auth_user();

insert into public.cms_profiles (id, email, full_name, role)
select
  id,
  coalesce(email, ''),
  coalesce(raw_user_meta_data ->> 'full_name', ''),
  case
    when row_number() over (order by created_at) = 1 then 'admin'::public.cms_role
    else 'viewer'::public.cms_role
  end
from auth.users
on conflict (id) do nothing;
