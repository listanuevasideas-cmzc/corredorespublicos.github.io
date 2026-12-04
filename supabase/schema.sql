-- ============================================================
-- Nuevas Ideas · Espacio Colegiados — base de datos (Supabase)
-- Ya aplicado al proyecto Supabase "nuevas-ideas-colegiados" (04/12/2026).
-- Sirve como referencia o para recrear la base desde cero.
-- ============================================================

-- ---------- Perfiles de colegiados ----------
create table if not exists public.perfiles (
  id          uuid primary key references auth.users on delete cascade,
  nombre      text not null default '',
  apellido    text not null default '',
  matricula   text not null default '',
  partido     text,
  telefono    text,
  estado      text not null default 'pendiente' check (estado in ('pendiente','aprobado','rechazado')),
  rol         text not null default 'colegiado' check (rol in ('colegiado','admin')),
  creado      timestamptz not null default now()
);

-- Crea el perfil automáticamente al registrarse (con los datos del formulario)
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre, apellido, matricula, partido, telefono)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'nombre',''),
          coalesce(new.raw_user_meta_data->>'apellido',''),
          coalesce(new.raw_user_meta_data->>'matricula',''),
          new.raw_user_meta_data->>'partido',
          new.raw_user_meta_data->>'telefono');
  return new;
end $$;
drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.crear_perfil();

revoke execute on function public.crear_perfil() from public, anon, authenticated;

-- Helpers para las políticas (en un esquema no expuesto por la API)
create schema if not exists privado;
grant usage on schema privado to authenticated;
create or replace function privado.es_aprobado() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and estado = 'aprobado');
$$;
create or replace function privado.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles where id = auth.uid() and rol = 'admin' and estado = 'aprobado');
$$;

alter table public.perfiles enable row level security;
drop policy if exists "ver mi perfil" on public.perfiles;
create policy "ver mi perfil"  on public.perfiles for select using (id = auth.uid() or privado.es_admin());
drop policy if exists "editar mi perfil" on public.perfiles;
create policy "editar mi perfil" on public.perfiles for update using (id = auth.uid() or privado.es_admin());
-- El colegiado sólo puede cambiar partido y teléfono (no su estado ni rol)
revoke update on public.perfiles from authenticated;
grant update (partido, telefono) on public.perfiles to authenticated;

-- ---------- Novedades ----------
create table if not exists public.novedades (
  id         bigint generated always as identity primary key,
  fecha      date not null default current_date,
  categoria  text not null default 'Consejo Directivo',
  titulo     text not null,
  resumen    text,
  cuerpo     text,
  publico    boolean not null default false   -- true = se ve también en la página pública
);
alter table public.novedades enable row level security;
create policy "novedades publicas" on public.novedades for select to anon using (publico);
create policy "novedades colegiados" on public.novedades for select to authenticated using (publico or privado.es_aprobado());

-- ---------- Modelos de documentos ----------
create table if not exists public.documentos (
  id           bigint generated always as identity primary key,
  categoria    text not null,
  titulo       text not null,
  formato      text default 'DOCX',
  url          text,          -- link de descarga (Supabase Storage o Drive)
  actualizado  date not null default current_date
);
alter table public.documentos enable row level security;
drop policy if exists "leer documentos" on public.documentos;
create policy "leer documentos" on public.documentos for select using (privado.es_aprobado());

-- ---------- Capacitaciones ----------
create table if not exists public.eventos (
  id           bigint generated always as identity primary key,
  fecha        timestamptz not null,
  titulo       text not null,
  modalidad    text default 'Virtual',
  costo        text default 'Sin costo',
  inscripcion  text            -- link de inscripción (opcional)
);
alter table public.eventos enable row level security;
drop policy if exists "leer eventos" on public.eventos;
create policy "leer eventos" on public.eventos for select using (privado.es_aprobado());

-- ---------- Mensajes (contacto público + consultas del panel) ----------
create table if not exists public.mensajes (
  id         bigint generated always as identity primary key,
  creado     timestamptz not null default now(),
  tipo       text default 'Contacto web',
  nombre     text,
  email      text,
  matricula  text,
  mensaje    text not null check (char_length(mensaje) between 1 and 5000),
  leido      boolean not null default false
);
alter table public.mensajes enable row level security;
drop policy if exists "enviar mensaje" on public.mensajes;
create policy "enviar mensaje" on public.mensajes for insert to anon, authenticated with check (leido = false);
drop policy if exists "admin lee mensajes" on public.mensajes;
create policy "admin lee mensajes" on public.mensajes for select using (privado.es_admin());

-- Los administradores (los consejeros) gestionan el contenido desde el panel de Supabase
-- (Table Editor), que no pasa por estas políticas.
