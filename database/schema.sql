-- =========================================================
-- Feudo · Esquema de la base de datos (Supabase / PostgreSQL)
-- Ejecutar en orden sobre una base de datos vacía.
-- =========================================================


-- ---------------------------------------------------------
-- Extensiones
-- ---------------------------------------------------------
-- PostGIS: territorio de las rutas (sección 14).
create extension if not exists postgis with schema extensions;


-- ---------------------------------------------------------
-- 1. Tipo enumerado de roles
-- ---------------------------------------------------------
create type public.rol as enum ('USUARIO', 'MODERADOR', 'ADMIN');


-- ---------------------------------------------------------
-- 2. Perfiles (amplía auth.users de Supabase Auth)
-- ---------------------------------------------------------
create table public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null unique check (char_length(nombre) between 3 and 30),
  fecha_registro timestamptz not null default now(),
  baneado boolean not null default false,
  rol public.rol not null default 'USUARIO'
);

alter table public.perfiles enable row level security;


-- ---------------------------------------------------------
-- 3. Trigger: crea el perfil al registrarse un usuario
-- ---------------------------------------------------------
create function public.crear_perfil()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, new.raw_user_meta_data ->> 'nombre');
  return new;
end;
$$;

create trigger al_registrarse
  after insert on auth.users
  for each row execute function public.crear_perfil();


-- ---------------------------------------------------------
-- 4. Funciones auxiliares de permisos
-- ---------------------------------------------------------
create function public.rol_actual()
returns public.rol
language sql
stable
security definer
set search_path = ''
as $$
  select rol from public.perfiles where id = auth.uid();
$$;

create function public.esta_baneado()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select baneado from public.perfiles where id = auth.uid()),
    true
  );
$$;


-- ---------------------------------------------------------
-- 5. Políticas RLS de perfiles
-- ---------------------------------------------------------
create policy "Perfiles visibles para usuarios autenticados"
on public.perfiles
for select
to authenticated
using (true);


-- ---------------------------------------------------------
-- 6. Posts
-- ---------------------------------------------------------
create table public.posts (
  id bigint generated always as identity primary key,
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  contenido text not null check (char_length(contenido) between 1 and 2000),
  fecha timestamptz not null default now(),
  oculto boolean not null default false
);

create index posts_fecha_idx on public.posts (fecha desc);

alter table public.posts enable row level security;

-- El autor sigue viendo lo suyo aunque esté oculto, para saber que se ha moderado.
create policy "Ver posts visibles, los propios, o todos si eres moderador o admin"
on public.posts
for select
to authenticated
using (
  oculto = false
  or usuario_id = auth.uid()
  or public.rol_actual() in ('MODERADOR', 'ADMIN')
);

create policy "Publicar posts propios si no estás baneado"
on public.posts
for insert
to authenticated
with check (
  usuario_id = auth.uid()
  and not public.esta_baneado()
);

-- El autor puede borrar su post; comentarios y me gusta se borran en cascada.
create policy "Borrar tus propios posts"
on public.posts
for delete
to authenticated
using (usuario_id = auth.uid());


-- ---------------------------------------------------------
-- 7. Comentarios
-- ---------------------------------------------------------
create table public.comentarios (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 1000),
  fecha timestamptz not null default now(),
  oculto boolean not null default false
);

create index comentarios_post_id_idx on public.comentarios (post_id);

alter table public.comentarios enable row level security;

-- El autor sigue viendo lo suyo aunque esté oculto, para saber que se ha moderado.
create policy "Ver comentarios visibles, los propios, o todos si eres moderador o admin"
on public.comentarios
for select
to authenticated
using (
  oculto = false
  or usuario_id = auth.uid()
  or public.rol_actual() in ('MODERADOR', 'ADMIN')
);

create policy "Comentar como uno mismo si no estás baneado"
on public.comentarios
for insert
to authenticated
with check (
  usuario_id = auth.uid()
  and not public.esta_baneado()
);

create policy "Borrar tus propios comentarios"
on public.comentarios
for delete
to authenticated
using (usuario_id = auth.uid());


-- ---------------------------------------------------------
-- 8. Me gusta
-- ---------------------------------------------------------
create table public.me_gusta (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts(id) on delete cascade,
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  fecha timestamptz not null default now(),
  unique (post_id, usuario_id)
);

alter table public.me_gusta enable row level security;

create policy "Ver todos los me gusta"
on public.me_gusta
for select
to authenticated
using (true);

create policy "Dar me gusta como uno mismo si no estás baneado"
on public.me_gusta
for insert
to authenticated
with check (
  usuario_id = auth.uid()
  and not public.esta_baneado()
);

create policy "Quitar tu propio me gusta si no estás baneado"
on public.me_gusta
for delete
to authenticated
using (
  usuario_id = auth.uid()
  and not public.esta_baneado()
);


-- ---------------------------------------------------------
-- 9. Funciones de moderación (MODERADOR y ADMIN)
-- ---------------------------------------------------------
create function public.cambiar_visibilidad_post(p_post_id bigint, p_oculto boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(public.rol_actual(), 'USUARIO') not in ('MODERADOR', 'ADMIN')
     or public.esta_baneado() then
    raise exception 'No tienes permiso para moderar';
  end if;

  update public.posts set oculto = p_oculto where id = p_post_id;

  if not found then
    raise exception 'El post no existe';
  end if;
end;
$$;

create function public.cambiar_visibilidad_comentario(p_comentario_id bigint, p_oculto boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(public.rol_actual(), 'USUARIO') not in ('MODERADOR', 'ADMIN')
     or public.esta_baneado() then
    raise exception 'No tienes permiso para moderar';
  end if;

  update public.comentarios set oculto = p_oculto where id = p_comentario_id;

  if not found then
    raise exception 'El comentario no existe';
  end if;
end;
$$;


-- ---------------------------------------------------------
-- 10. Funciones de administración
--     cambiar_baneo: MODERADOR (solo sobre USUARIO) y ADMIN (sobre
--     cualquiera menos sí mismo). cambiar_rol: solo ADMIN.
-- ---------------------------------------------------------
create function public.cambiar_baneo(p_usuario_id uuid, p_baneado boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol_actual public.rol := coalesce(public.rol_actual(), 'USUARIO');
  v_rol_objetivo public.rol;
begin
  if v_rol_actual not in ('MODERADOR', 'ADMIN') or public.esta_baneado() then
    raise exception 'No tienes permiso para banear usuarios';
  end if;

  if p_usuario_id = auth.uid() then
    raise exception 'No puedes cambiar tu propio estado de baneo';
  end if;

  select rol into v_rol_objetivo from public.perfiles where id = p_usuario_id;
  if not found then
    raise exception 'El usuario no existe';
  end if;

  if v_rol_actual = 'MODERADOR' and v_rol_objetivo <> 'USUARIO' then
    raise exception 'Un moderador solo puede banear a usuarios';
  end if;

  update public.perfiles set baneado = p_baneado where id = p_usuario_id;
end;
$$;

create function public.cambiar_rol(p_usuario_id uuid, p_rol public.rol)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(public.rol_actual(), 'USUARIO') <> 'ADMIN'
     or public.esta_baneado() then
    raise exception 'Solo un administrador puede cambiar roles';
  end if;

  if p_usuario_id = auth.uid() then
    raise exception 'No puedes cambiar tu propio rol';
  end if;

  update public.perfiles set rol = p_rol where id = p_usuario_id;

  if not found then
    raise exception 'El usuario no existe';
  end if;
end;
$$;


-- ---------------------------------------------------------
-- 11. Primer administrador (ejecutar a mano tras registrarse)
-- ---------------------------------------------------------
-- update public.perfiles set rol = 'ADMIN' where nombre = 'NOMBRE_DEL_USUARIO';

-- ---------------------------------------------------------
-- 12. Rutas (GPX procesados en el cliente)
--     archivo: ruta en Storage "<usuario_id>/<nombre>.gpx".
--     puntos: [[lat, lon, ele], ...]. Solo lo propio; el baneo no afecta.
--     vista_previa: unos 100 puntos de la ruta, mismo formato, para las miniaturas.
-- ---------------------------------------------------------
create table public.rutas (
  id bigint generated always as identity primary key,
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 100),
  archivo text not null unique,
  fecha_subida timestamptz not null default now(),
  fecha_inicio timestamptz,
  distancia_m double precision not null check (distancia_m >= 0),
  desnivel_m double precision check (desnivel_m >= 0),
  duracion_s integer check (duracion_s >= 0),
  puntos jsonb not null,
  vista_previa jsonb,
  -- Calculadas por el trigger al_guardar_ruta (sección 14); null si no está cerrada.
  territorio extensions.geometry(MultiPolygon, 4326),
  area_m2 double precision check (area_m2 >= 0)
);

create index rutas_usuario_fecha_idx on public.rutas (usuario_id, fecha_subida desc);

alter table public.rutas enable row level security;

create policy "Ver tus propias rutas"
on public.rutas for select to authenticated
using (usuario_id = auth.uid());

-- La fila debe apuntar a un archivo de la carpeta del propio usuario.
create policy "Guardar rutas propias en tu carpeta"
on public.rutas for insert to authenticated
with check (
  usuario_id = auth.uid()
  and split_part(archivo, '/', 1) = auth.uid()::text
);

create policy "Borrar tus propias rutas"
on public.rutas for delete to authenticated
using (usuario_id = auth.uid());


-- ---------------------------------------------------------
-- 13. Storage: bucket privado gpx (máximo 5 MB por archivo)
--     Cada usuario solo accede a su carpeta "<usuario_id>/".
-- ---------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit)
values ('gpx', 'gpx', false, 5242880);

create policy "Subir GPX a tu carpeta"
on storage.objects for insert to authenticated
with check (bucket_id = 'gpx' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Leer tus GPX"
on storage.objects for select to authenticated
using (bucket_id = 'gpx' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Borrar tus GPX"
on storage.objects for delete to authenticated
using (bucket_id = 'gpx' and (storage.foldername(name))[1] = auth.uid()::text);


-- ---------------------------------------------------------
-- 14. Territorio de las rutas (PostGIS)
--     Al insertar una ruta cerrada (final a 50 m o menos del inicio), calcula
--     el polígono que encierra (territorio) y su área en m² (area_m2).
--     Lo que envíe el cliente en esas columnas se sobrescribe.
-- ---------------------------------------------------------
create function public.calcular_territorio()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_linea extensions.geometry;
  v_poligono extensions.geometry;
begin
  -- Nunca se confía en lo que envíe el cliente
  new.territorio := null;
  new.area_m2 := null;

  -- Línea a partir de los puntos [[lat, lon, ele], ...] (PostGIS usa lon, lat)
  select extensions.st_makeline(
           extensions.st_setsrid(
             extensions.st_makepoint((p->>1)::float8, (p->>0)::float8), 4326)
           order by n)
    into v_linea
    from jsonb_array_elements(new.puntos) with ordinality as t(p, n);

  if v_linea is null or extensions.st_npoints(v_linea) < 4 then
    return new;
  end if;

  -- Ruta cerrada: termina a 50 m o menos de donde empezó
  if extensions.st_distance(
       extensions.st_startpoint(v_linea)::extensions.geography,
       extensions.st_endpoint(v_linea)::extensions.geography) > 50 then
    return new;
  end if;

  -- Cierra el anillo, repara las autointersecciones y se queda con los polígonos
  v_poligono := extensions.st_collectionextract(
    extensions.st_makevalid(
      extensions.st_makepolygon(
        extensions.st_addpoint(v_linea, extensions.st_startpoint(v_linea)))), 3);

  if extensions.st_isempty(v_poligono) then
    return new;
  end if;

  new.territorio := extensions.st_multi(v_poligono);
  -- Área real en m² sobre la superficie terrestre (geography)
  new.area_m2 := extensions.st_area(new.territorio::extensions.geography);
  return new;
end;
$$;

create trigger al_guardar_ruta
before insert on public.rutas
for each row execute function public.calcular_territorio();
