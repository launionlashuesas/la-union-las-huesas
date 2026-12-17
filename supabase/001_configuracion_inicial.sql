-- La Unión de Las Huesas: configuración inicial de Supabase
-- Ejecutar una sola vez en Supabase > SQL Editor.
-- Este script no crea usuarios ni contraseñas.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_site_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $function$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
  );
$function$;

revoke all on function public.is_site_admin() from public;
grant execute on function public.is_site_admin() to anon, authenticated;

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'Noticias',
  title text not null,
  body text not null default '',
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text not null default '',
  activity_date date,
  start_time time,
  end_time time,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  image_path text not null,
  published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- Las solicitudes de inscripción contienen datos personales:
-- solo el equipo administrador podrá leerlas.
create table if not exists public.signups (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text,
  activities text[] not null default '{}',
  comments text not null default '',
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
alter table public.news enable row level security;
alter table public.activities enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.signups enable row level security;

drop policy if exists "Admin can read own admin record" on public.admin_users;
create policy "Admin can read own admin record"
on public.admin_users for select to anon, authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Public can read published news" on public.news;
create policy "Public can read published news"
on public.news for select to anon, authenticated
using (published or (select public.is_site_admin()));

drop policy if exists "Admins manage news" on public.news;
create policy "Admins manage news"
on public.news for all to authenticated
using ((select public.is_site_admin()))
with check ((select public.is_site_admin()));

drop policy if exists "Public can read published activities" on public.activities;
create policy "Public can read published activities"
on public.activities for select to anon, authenticated
using (published or (select public.is_site_admin()));

drop policy if exists "Admins manage activities" on public.activities;
create policy "Admins manage activities"
on public.activities for all to authenticated
using ((select public.is_site_admin()))
with check ((select public.is_site_admin()));

drop policy if exists "Public can read published photos" on public.gallery_photos;
create policy "Public can read published photos"
on public.gallery_photos for select to anon, authenticated
using (published or (select public.is_site_admin()));

drop policy if exists "Admins manage photos" on public.gallery_photos;
create policy "Admins manage photos"
on public.gallery_photos for all to authenticated
using ((select public.is_site_admin()))
with check ((select public.is_site_admin()));

drop policy if exists "Anyone can submit signup" on public.signups;
create policy "Anyone can submit signup"
on public.signups for insert to anon, authenticated
with check (
  char_length(trim(full_name)) between 2 and 160
  and char_length(trim(phone)) between 5 and 40
  and coalesce(cardinality(activities), 0) <= 20
);

drop policy if exists "Admins can read signups" on public.signups;
create policy "Admins can read signups"
on public.signups for select to authenticated
using ((select public.is_site_admin()));

-- Solo los administradores autorizados pueden borrar solicitudes.
drop policy if exists "Admins can delete signups" on public.signups;
create policy "Admins can delete signups"
on public.signups for delete to authenticated
using ((select public.is_site_admin()));

-- Almacenamiento de fotografías: lectura pública, cambios solo administradores.
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do update set public = true;

drop policy if exists "Public can view gallery files" on storage.objects;
create policy "Public can view gallery files"
on storage.objects for select to anon, authenticated
using (bucket_id = 'gallery');

drop policy if exists "Admins upload gallery files" on storage.objects;
create policy "Admins upload gallery files"
on storage.objects for insert to authenticated
with check (bucket_id = 'gallery' and (select public.is_site_admin()));

drop policy if exists "Admins update gallery files" on storage.objects;
create policy "Admins update gallery files"
on storage.objects for update to authenticated
using (bucket_id = 'gallery' and (select public.is_site_admin()))
with check (bucket_id = 'gallery' and (select public.is_site_admin()));

drop policy if exists "Admins delete gallery files" on storage.objects;
create policy "Admins delete gallery files"
on storage.objects for delete to authenticated
using (bucket_id = 'gallery' and (select public.is_site_admin()));

-- Índices para mostrar primero los contenidos más recientes/ordenados.
create index if not exists news_public_order_idx on public.news (published, sort_order, created_at desc);
create index if not exists activities_public_order_idx on public.activities (published, activity_date, sort_order);
create index if not exists gallery_public_order_idx on public.gallery_photos (published, sort_order, created_at desc);
create index if not exists signups_created_at_idx on public.signups (created_at desc);

-- Permisos de API; las políticas RLS anteriores siguen controlando cada fila.
grant select on public.news, public.activities, public.gallery_photos to anon, authenticated;
grant insert, update, delete on public.news, public.activities, public.gallery_photos to authenticated;
grant insert on public.signups to anon, authenticated;
grant select, delete on public.signups to authenticated;
grant select on public.admin_users to anon, authenticated;
