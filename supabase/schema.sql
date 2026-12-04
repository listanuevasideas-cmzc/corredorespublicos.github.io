-- ============================================================
-- Nuevas Ideas · Espacio Colegiados — base de datos (Supabase)
-- Aplicado al proyecto "nuevas-ideas-colegiados" de la organización
-- listanuevasideas (ref ogacrfypfaeqfzwcbbyb) el 04/12/2026.
-- Sirve como referencia o para recrear la base desde cero (SQL Editor → Run).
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
revoke execute on function public.crear_perfil() from public, anon, authenticated;
drop trigger if exists al_registrarse on auth.users;
create trigger al_registrarse after insert on auth.users
  for each row execute function public.crear_perfil();

-- Helpers para las políticas (en un esquema que la API no expone)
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
revoke execute on function privado.es_aprobado() from public, anon;
revoke execute on function privado.es_admin() from public, anon;
grant execute on function privado.es_aprobado() to authenticated;
grant execute on function privado.es_admin() to authenticated;

alter table public.perfiles enable row level security;
create policy "ver mi perfil" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or privado.es_admin());
create policy "editar mi perfil" on public.perfiles for update to authenticated
  using (id = (select auth.uid()) or privado.es_admin());
-- El colegiado sólo puede cambiar partido y teléfono (no su estado ni su rol)
revoke update on public.perfiles from authenticated, anon;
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
create policy "novedades colegiados" on public.novedades for select to authenticated
  using (publico or privado.es_aprobado());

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
create policy "leer documentos" on public.documentos for select to authenticated using (privado.es_aprobado());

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
create policy "leer eventos" on public.eventos for select to authenticated using (privado.es_aprobado());

-- ---------- Mensajes (contacto público + consultas del panel) ----------
create table if not exists public.mensajes (
  id         bigint generated always as identity primary key,
  creado     timestamptz not null default now(),
  tipo       text default 'Contacto web',
  nombre     text check (char_length(nombre) <= 200),
  email      text check (char_length(email) <= 200),
  matricula  text check (char_length(matricula) <= 50),
  mensaje    text not null check (char_length(mensaje) between 1 and 5000),
  leido      boolean not null default false
);
alter table public.mensajes enable row level security;
create policy "enviar mensaje" on public.mensajes for insert to anon, authenticated with check (leido = false);
create policy "admin lee mensajes" on public.mensajes for select to authenticated using (privado.es_admin());

-- ---------- Contenido inicial ----------
-- La tabla documentos ya no se usa: el panel trae los generadores de documentos/.

-- Los consejeros gestionan el contenido desde Supabase → Table Editor.

-- ============================================================
-- Administración (04/12/2026)
-- ============================================================

-- Email visible para los administradores (se completa al registrarse)
alter table public.perfiles add column if not exists email text;
-- (crear_perfil() también guarda new.email en la columna email)

-- Los admins pueden cambiar estado y rol; un trigger impide que lo haga cualquier otro
grant update (estado, rol) on public.perfiles to authenticated;
create or replace function privado.proteger_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- Cambios hechos desde el panel de Supabase o con la clave de servicio: permitidos
  if coalesce(auth.jwt()->>'role', '') in ('', 'service_role') then
    return new;
  end if;
  if (new.estado is distinct from old.estado or new.rol is distinct from old.rol) then
    if not privado.es_admin() then
      raise exception 'Sólo un administrador puede cambiar el estado o el rol';
    end if;
    if old.id = auth.uid() and new.rol <> 'admin' then
      raise exception 'No podés quitarte a vos mismo el rol de administrador';
    end if;
  end if;
  return new;
end $$;
create trigger proteger_perfil before update on public.perfiles
  for each row execute function privado.proteger_perfil();

-- Contenido: los admins crean, editan y borran (una política por acción)
-- novedades, documentos, eventos:
--   "admin crea X"  for insert with check (privado.es_admin())
--   "admin edita X" for update using/with check (privado.es_admin())
--   "admin borra X" for delete using (privado.es_admin())

-- Mensajes: los admins marcan leídos y borran
create policy "admin actualiza mensajes" on public.mensajes for update to authenticated
  using (privado.es_admin()) with check (privado.es_admin());
create policy "admin borra mensajes" on public.mensajes for delete to authenticated
  using (privado.es_admin());

-- ============================================================
-- Aviso por email de cada mensaje (función aviso-mensaje)
-- ============================================================
create extension if not exists pg_net;
alter table public.mensajes add column if not exists avisado boolean not null default false;
create or replace function privado.avisar_mensaje() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://ogacrfypfaeqfzwcbbyb.supabase.co/functions/v1/aviso-mensaje',
    body := jsonb_build_object('id', new.id));
  return new;
exception when others then
  return new; -- un problema con el aviso nunca debe impedir guardar el mensaje
end $$;
drop trigger if exists avisar_mensaje on public.mensajes;
create trigger avisar_mensaje after insert on public.mensajes for each row execute function privado.avisar_mensaje();
