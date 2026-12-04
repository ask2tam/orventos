-- =====================================================================================
-- Parte y Detalles · RSVP multi-proyecto · Supabase (Postgres)
-- UN solo proyecto de Supabase para TODAS las bodas.
-- Instalación limpia: 01_esquema.sql → 02_reporte_diario.sql   (si reutilizas un proyecto: antes 00_reiniciar.sql)
-- Actualizar una instalación anterior: vuelve a ejecutar este archivo completo. Es idempotente y NO borra datos.
-- Ejecutar completo en: Supabase > SQL Editor > New query > Run
--
-- Roles (tabla miembros):
--   admin  → transversal: todos los proyectos, crea proyectos y accesos (proyecto_id = null)
--   novios → su proyecto: invitados, configuración, reporte, accesos de staff
--   staff  → su proyecto: solo staff.html (búsqueda + registro de ingreso)
-- =====================================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists unaccent with schema extensions;

-- -------------------------------------------------------------------------------------
-- 1. AJUSTES GLOBALES (internos: no los ve nadie desde el navegador)
-- -------------------------------------------------------------------------------------
create table if not exists public._ajustes (clave text primary key, valor text not null);
insert into public._ajustes (clave, valor) values
  ('url_sitio', 'https://bodas.parteydetalles.com'),
  ('url_panel', 'https://bodas.parteydetalles.com/v1/panel.html'),
  ('remitente', 'Parte y Detalles <no-reply@parteydetalles.com>')
on conflict (clave) do nothing;
-- Instalaciones anteriores guardaban el panel en /panel.html: el enlace de los correos del reporte pasa a /v1/panel.html (idempotente).
update public._ajustes set valor = replace(valor, '/panel.html', '/v1/panel.html') where clave = 'url_panel' and valor not like '%/v1/panel.html';

-- -------------------------------------------------------------------------------------
-- 2. PROYECTOS (una fila por boda)
-- -------------------------------------------------------------------------------------
create table if not exists public.proyectos (
  id               bigint generated always as identity primary key,
  slug             text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  nombre           text not null check (char_length(btrim(nombre)) between 2 and 80),
  activo           boolean not null default true,
  url_invitacion   text not null default '',      -- https://bodas.parteydetalles.com/ignacioysuly
  url_rsvp         text not null default '',      -- https://bodas.parteydetalles.com/ignacioysuly/rsvp.html  (destino del QR)
  fecha_limite     timestamptz,
  permitir_nuevos  boolean not null default true,
  pases_max        int  not null default 10 check (pases_max between 1 and 50),
  mensaje_whatsapp text not null default
    E'Hola {tratamiento} {nombre} 💛\n\nCon mucha alegría te compartimos nuestra invitación. Tienes {pases} reservado(s) para ti.\n\nConfirma tu asistencia aquí antes del {fecha_limite}:\n{link}\n\nCon cariño,\n{novios}',
  formulario       jsonb not null default '{"preguntar_pases": true, "permitir_mensaje": true, "pedir_acompanantes": false, "mostrar_saludo": true, "sugerir_nombres": true, "preguntas": []}',
  idioma           text  not null default 'es' check (idioma in ('es', 'en', 'es,en')),
  plantillas_wa    jsonb not null default '[]' check (jsonb_typeof(plantillas_wa) = 'array' and jsonb_array_length(plantillas_wa) <= 5),
  credito          text  not null default 'discreto' check (credito in ('flotante', 'discreto', 'final', 'oculto')),   -- "Hecho con amor por Parte y Detalles" (solo admin)
  tarjeta          jsonb not null default '{}',   -- textos, colores y evento de la tarjeta (valores por defecto en el cliente)
  pais_tel         text  not null default 'PE' check (pais_tel ~ '^[A-Z]{2}$'),   -- país para teléfonos sin código (+51…)
  creado           timestamptz not null default now(),
  actualizado      timestamptz not null default now()
);

-- Si ya existía la tabla (instalación anterior sin reiniciar), agrega las columnas nuevas
alter table public.proyectos
  add column if not exists idioma        text  not null default 'es',
  add column if not exists plantillas_wa jsonb not null default '[]',
  add column if not exists credito       text  not null default 'discreto',
  add column if not exists pais_tel      text  not null default 'PE';
-- v1.1: los eventos NUEVOS nacen con el crédito discreto (los existentes conservan el suyo). El panel también lo envía al crear.
alter table public.proyectos alter column credito set default 'discreto';

-- Secreto del código por proyecto: <slug>-parteydetalles (compatible con los códigos ya generados)
create table if not exists public._proyecto_secreto (
  proyecto_id bigint primary key references public.proyectos (id) on delete cascade,
  hash_codigo text not null
);

-- -------------------------------------------------------------------------------------
-- 3. MIEMBROS (quién entra y con qué rol)
-- -------------------------------------------------------------------------------------
create table if not exists public.miembros (
  id          bigint generated always as identity primary key,
  email       text not null check (position('@' in email) > 1),
  proyecto_id bigint references public.proyectos (id) on delete cascade,
  rol         text not null check (rol in ('admin', 'novios', 'staff')),
  creado      timestamptz not null default now(),
  constraint miembros_alcance check ((rol = 'admin') = (proyecto_id is null))
);
create unique index if not exists miembros_uk on public.miembros (lower(email), coalesce(proyecto_id, 0));

-- -------------------------------------------------------------------------------------
-- 4. INVITADOS (una fila por invitado y proyecto; cada respuesta reemplaza la anterior)
-- -------------------------------------------------------------------------------------
create table if not exists public.invitados (
  id                  bigint generated always as identity primary key,
  proyecto_id         bigint not null references public.proyectos (id) on delete cascade,
  nombre              text not null check (char_length(btrim(nombre)) between 2 and 80),
  nombre_norm         text not null,
  tratamiento         text not null default '',
  codigo              text not null check (codigo ~ '^[A-Z0-9]{4,8}$'),
  asistencia          text check (asistencia in ('si', 'no')),
  pases_asignados     int  not null default 1 check (pases_asignados between 1 and 50),
  pases_confirmados   int  check (pases_confirmados >= 0),
  acompanantes        text not null default '',
  respuestas          jsonb not null default '{}',
  mensaje             text not null default '',
  respuesta_novios    text not null default '',
  mesa                text not null default '',
  telefono            text not null default '',
  categoria           text not null default '',   -- etiquetas internas de los novios, separadas por comas (no las ve el invitado)
  fecha_registro      timestamptz not null default now(),
  primera_vista       timestamptz,
  ultima_vista        timestamptz,
  vistas              int  not null default 0,
  primera_respuesta   timestamptz,
  ultima_modificacion timestamptz,
  ediciones           int  not null default 0,
  whatsapp_enviado    timestamptz,
  ingreso_pases       int  not null default 0 check (ingreso_pases >= 0),
  ingreso_fecha       timestamptz,
  ingreso_marca       timestamptz,                -- hora del último registro de ingreso (resuelve registros sin señal)
  origen              text not null default 'panel' check (origen in ('panel', 'importacion', 'invitacion')),
  actualizado         timestamptz not null default now(),
  constraint pases_confirmados_max check (pases_confirmados is null or pases_confirmados <= pases_asignados),
  constraint ingreso_max check (ingreso_pases <= pases_asignados),
  constraint invitados_codigo_uk unique (proyecto_id, codigo)
);
create unique index if not exists invitados_nombre_uk on public.invitados (proyecto_id, nombre_norm);
alter table public.invitados
  add column if not exists categoria     text not null default '',
  add column if not exists ingreso_marca timestamptz;

-- Historial de cambios (alimenta el reporte diario). Sin FK: sobrevive a borrados.
create table if not exists public.historial (
  id          bigint generated always as identity primary key,
  proyecto_id bigint not null,
  invitado_id bigint,
  codigo      text,
  nombre      text,
  evento      text not null check (evento in ('nuevo', 'cambio', 'eliminado')),
  origen      text not null check (origen in ('invitado', 'panel')),
  usuario     text,
  antes       jsonb,
  despues     jsonb,
  creado      timestamptz not null default now()
);
create index if not exists historial_proyecto_idx on public.historial (proyecto_id, creado);

-- -------------------------------------------------------------------------------------
-- 5. UTILIDADES Y AUTORIZACIÓN
-- -------------------------------------------------------------------------------------
create or replace function public.normalizar(t text) returns text
language sql immutable parallel safe set search_path = public, extensions as $$
  select lower(btrim(regexp_replace(
           extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, '')), '\s+', ' ', 'g')))
$$;

create or replace function public._entero(t text) returns int
language sql immutable as $$
  select case when btrim(coalesce(t, '')) ~ '^-?\d{1,6}$' then btrim(t)::int end
$$;

create or replace function public._limpiar_codigo(t text) returns text
language sql immutable as $$
  select upper(regexp_replace(coalesce(t, ''), '[^A-Za-z0-9]', '', 'g'))
$$;

-- "familia novia;Amigos , familia Novia" → "familia novia, Amigos" (sin vacíos ni repetidos, conserva el orden)
create or replace function public._etiquetas(t text) returns text
language sql immutable as $$
  select left(coalesce(string_agg(v, ', ' order by o), ''), 200) from (
    select distinct on (lower(btrim(x))) regexp_replace(btrim(x), '\s+', ' ', 'g') v, o
      from unnest(regexp_split_to_array(coalesce(t, ''), '[,;]')) with ordinality u(x, o)
     where btrim(x) <> '' order by lower(btrim(x)), o) s
$$;

-- -------------------------------------------------------------------------------------
-- BÚSQUEDA POR NOMBRE (misma lógica que assets/buscar.js)
--   _palabras: minúsculas, sin tildes, sin apóstrofos/guiones/puntos ("Ek-on" → ekon, "O'Brien" → obrien)
--   _fon:      clave fonética para variantes del español (v/b, z/s/ce, ll/y, h muda, qu/k, letras dobles)
--   _dist:     distancia de edición con transposición, con tope (errores de tipeo)
--   _puntaje:  [palabras encontradas, puntaje] de una consulta contra un nombre (orden indistinto)
-- -------------------------------------------------------------------------------------
create or replace function public._palabras(t text) returns text[]
language sql immutable parallel safe as $$
  select coalesce(array_agg(w order by o), '{}') from unnest(regexp_split_to_array(
           regexp_replace(public.normalizar(t), '[''’‘´`.\-]', '', 'g'), '[^a-z0-9]+')) with ordinality u(w, o)
   where w <> ''
$$;

-- Palabras de la consulta sin conectores ni tratamientos ("Sr. Juan de la Cruz" → juan, cruz), salvo que no quede ninguna
create or replace function public._consulta(t text) returns text[]
language sql immutable parallel safe as $$
  with p as (select public._palabras(t) w),
       f as (select coalesce(array_agg(x order by o), '{}') w from p, unnest(p.w) with ordinality u(x, o)
              where x not in ('de','del','la','las','los','el','y','e','da','do','dos','das','van','von','di','sr','sra','srta','sres','srs',
                              'senor','senora','senorita','don','dona','dr','dra','doctor','doctora','ing','lic','familia','fam','flia','joven','mr','mrs','ms','miss'))
  select case when cardinality(f.w) > 0 then f.w else p.w end from p, f
$$;

create or replace function public._fon(w text) returns text
language sql immutable parallel safe as $$
  select regexp_replace(regexp_replace(
         replace(replace(replace(replace(replace(
         regexp_replace(regexp_replace(regexp_replace(regexp_replace(
         replace(replace(replace(coalesce(w, ''), 'ch', 'X'), 'h', ''), 'll', 'y'),
         'qu([ei])', 'k\1', 'g'), 'g([ei])', 'j\1', 'g'), 'gu([ei])', 'g\1', 'g'), 'c([ei])', 's\1', 'g'),
         'q', 'k'), 'c', 'k'), 'z', 's'), 'v', 'b'), 'X', 'ch'),
         'y$', 'i'), '(.)\1+', '\1', 'g')
$$;

create or replace function public._dist(a text, b text, tope int) returns int
language plpgsql immutable parallel safe as $$
declare la int := length(a); lb int := length(b); ant int[]; cur int[]; ant2 int[]; i int; j int; c int; m int;
begin
  if a = b then return 0; end if;
  if abs(la - lb) > tope then return tope + 1; end if;
  ant := array(select generate_series(0, lb)); ant2 := ant;
  for i in 1..la loop
    cur := array[i] || array_fill(0, array[lb]); m := i;
    for j in 1..lb loop
      c := case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end;
      cur[j + 1] := least(ant[j + 1] + 1, cur[j] + 1, ant[j] + c);
      if i > 1 and j > 1 and substr(a, i, 1) = substr(b, j - 1, 1) and substr(a, i - 1, 1) = substr(b, j, 1) then
        cur[j + 1] := least(cur[j + 1], ant2[j - 1] + 1);
      end if;
      m := least(m, cur[j + 1]);
    end loop;
    if m > tope then return tope + 1; end if;
    ant2 := ant; ant := cur;
  end loop;
  return ant[lb + 1];
end $$;

-- Puntaje por palabra de la consulta (se queda con la mejor): exacta 100 · inicio de palabra 80 · fonética 55 ·
-- dentro del nombre sin espacios (Delacruz, Ekon) 60/40 · error de tipeo 35. Devuelve [encontradas, puntaje total].
create or replace function public._puntaje(q text[], w text[]) returns int[]
language plpgsql immutable parallel safe as $$
declare tk text; x text; k text := array_to_string(w, ''); best int; tot int := 0; n int := 0; tope int; pos int; acc int; inicio boolean;
begin
  foreach tk in array q loop
    best := 0; tope := case when length(tk) >= 7 then 2 when length(tk) >= 4 then 1 else 0 end;
    foreach x in array w loop
      if x = tk then best := greatest(best, 100);
      elsif left(x, length(tk)) = tk then best := greatest(best, 80);
      elsif length(tk) >= 3 and public._fon(x) = public._fon(tk) then best := greatest(best, 55);
      elsif length(tk) >= 4 and left(public._fon(x), length(public._fon(tk))) = public._fon(tk) then best := greatest(best, 50);
      elsif tope > 0 and public._dist(x, tk, tope) <= tope then best := greatest(best, 35);
      elsif tope > 0 and length(x) > length(tk) and public._dist(left(x, length(tk)), tk, 1) <= 1 then best := greatest(best, 30);
      end if;
    end loop;
    pos := position(tk in k);
    if best < 60 and length(tk) >= 3 and pos > 0 then   -- ¿la coincidencia empieza donde empieza una palabra?
      acc := 1; inicio := false;
      foreach x in array w loop if acc = pos then inicio := true; end if; acc := acc + length(x); end loop;
      best := greatest(best, case when inicio then 60 else 40 end);
    end if;
    if best > 0 then n := n + 1; tot := tot + best; end if;
  end loop;
  return array[n, tot];
end $$;

create or replace function public._email() returns text
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.miembros where lower(email) = public._email() and rol = 'admin')
$$;

-- ¿El usuario actual tiene alguno de esos roles en el proyecto? (admin siempre puede)
create or replace function public.puede(p_proyecto bigint, p_roles text[]) returns boolean
language sql stable security definer set search_path = public as $$
  select public.es_admin() or exists (
    select 1 from public.miembros
     where lower(email) = public._email() and proyecto_id = p_proyecto and rol = any (p_roles))
$$;

-- Proyectos accesibles para el usuario actual
create or replace function public.mis_proyectos() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x ->> 'id')::bigint), '[]'::jsonb) from (   -- v1.3.2: en el orden en que se crearon (antes, por nombre)
    select jsonb_build_object('id', p.id, 'slug', p.slug, 'nombre', p.nombre, 'activo', p.activo, 'rol', 'admin') x
      from public.proyectos p where public.es_admin()
    union all
    select jsonb_build_object('id', p.id, 'slug', p.slug, 'nombre', p.nombre, 'activo', p.activo, 'rol', m.rol)
      from public.miembros m join public.proyectos p on p.id = m.proyecto_id
     where lower(m.email) = public._email() and not public.es_admin()
  ) s
$$;

create or replace function public.mi_perfil() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('email', public._email(), 'admin', public.es_admin(), 'proyectos', public.mis_proyectos())
$$;

-- Código de 4 caracteres: HMAC-SHA256(secreto del proyecto, nombre normalizado [+ '#k']) → base 31
create or replace function public._codigo_de(p_proyecto bigint, p_nombre text, p_intento int) returns text
language plpgsql stable security definer set search_path = public, extensions as $$
declare
  alf constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
  msg text := public.normalizar(p_nombre) || case when p_intento > 0 then '#' || p_intento else '' end;
  k text; b bytea; n bigint; sal text := '';
begin
  select hash_codigo into k from public._proyecto_secreto where proyecto_id = p_proyecto;
  if k is null then raise exception 'Proyecto % sin secreto', p_proyecto; end if;
  b := extensions.hmac(convert_to(msg, 'UTF8'), convert_to(k, 'UTF8'), 'sha256');
  n := (((get_byte(b, 0)::bigint * 256 + get_byte(b, 1)) * 256 + get_byte(b, 2)) * 256 + get_byte(b, 3)) % 923521;
  for i in 1..4 loop sal := substr(alf, (n % 31)::int + 1, 1) || sal; n := n / 31; end loop;
  return sal;
end $$;

create or replace function public._codigo_unico(p_proyecto bigint, p_nombre text) returns text
language plpgsql stable security definer set search_path = public as $$
declare c text;
begin
  for k in 0..200 loop
    c := public._codigo_de(p_proyecto, p_nombre, k);
    if not exists (select 1 from public.invitados where proyecto_id = p_proyecto and codigo = c) then return c; end if;
  end loop;
  raise exception 'No se pudo generar un código único';
end $$;

-- -------------------------------------------------------------------------------------
-- 6. DISPARADORES
-- -------------------------------------------------------------------------------------
create or replace function public._proyectos_antes() returns trigger
language plpgsql security definer set search_path = public as $$
declare sitio text := coalesce((select a.valor from public._ajustes a where a.clave = 'url_sitio'), '');
begin
  new.slug := lower(btrim(new.slug));
  new.nombre := btrim(new.nombre);
  if tg_op = 'UPDATE' then
    new.id := old.id;
    if (new.slug is distinct from old.slug or new.activo is distinct from old.activo or new.nombre is distinct from old.nombre
        or new.url_invitacion is distinct from old.url_invitacion or new.url_rsvp is distinct from old.url_rsvp
        or new.credito is distinct from old.credito)
       and public._email() <> '' and not public.es_admin() then
      raise exception 'solo_admin: Solo el administrador puede cambiar el nombre, los links, el crédito, el identificador o el estado del evento';
    end if;
  end if;
  if coalesce(new.url_invitacion, '') = '' then new.url_invitacion := sitio || '/' || new.slug; end if;
  if coalesce(new.url_rsvp, '') = '' then new.url_rsvp := sitio || '/' || new.slug || '/rsvp.html'; end if;
  new.url_invitacion := btrim(new.url_invitacion); new.url_rsvp := btrim(new.url_rsvp);
  new.actualizado := now();
  return new;
end $$;
drop trigger if exists proyectos_antes on public.proyectos;
create trigger proyectos_antes before insert or update on public.proyectos
  for each row execute function public._proyectos_antes();

create or replace function public._proyectos_despues() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public._proyecto_secreto (proyecto_id, hash_codigo) values (new.id, new.slug || '-parteydetalles')
  on conflict (proyecto_id) do nothing;   -- NUNCA cambiar el secreto después de enviar links
  return null;
end $$;
drop trigger if exists proyectos_despues on public.proyectos;
create trigger proyectos_despues after insert on public.proyectos
  for each row execute function public._proyectos_despues();

create or replace function public._invitados_antes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' then new.proyecto_id := old.proyecto_id; new.id := old.id; end if;
  new.nombre       := regexp_replace(btrim(new.nombre), '\s+', ' ', 'g');
  new.nombre_norm  := public.normalizar(new.nombre);
  new.tratamiento  := btrim(coalesce(new.tratamiento, ''));
  new.mesa         := btrim(coalesce(new.mesa, ''));
  new.telefono     := btrim(coalesce(new.telefono, ''));
  new.acompanantes := btrim(coalesce(new.acompanantes, ''));
  new.categoria    := public._etiquetas(new.categoria);
  new.respuestas   := coalesce(new.respuestas, '{}'::jsonb);
  new.codigo       := public._limpiar_codigo(new.codigo);
  if new.codigo = '' then new.codigo := public._codigo_unico(new.proyecto_id, new.nombre); end if;
  if new.asistencia = 'no' then new.pases_confirmados := 0; new.acompanantes := '';
  elsif new.asistencia is null then new.pases_confirmados := null;
  elsif new.pases_confirmados is null or new.pases_confirmados < 1 then new.pases_confirmados := new.pases_asignados;
  end if;
  new.ingreso_fecha := case when new.ingreso_pases > 0 then coalesce(new.ingreso_fecha, now()) end;
  new.actualizado := now();
  return new;
end $$;
drop trigger if exists invitados_antes on public.invitados;
create trigger invitados_antes before insert or update on public.invitados
  for each row execute function public._invitados_antes();

create or replace function public._estado_rsvp(i public.invitados) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'nombre', i.nombre, 'tratamiento', i.tratamiento, 'asistencia', i.asistencia,
    'pases_asignados', i.pases_asignados, 'pases_confirmados', i.pases_confirmados,
    'acompanantes', i.acompanantes, 'respuestas', i.respuestas,
    'mensaje', i.mensaje, 'mesa', i.mesa, 'respuesta_novios', i.respuesta_novios)
$$;

-- origen 'invitado' = vino de la invitación (sin sesión); 'panel' = alguien con sesión
create or replace function public._invitados_historial() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  em  text := nullif(public._email(), '');
  org text := case when nullif(public._email(), '') is null then 'invitado' else 'panel' end;
begin
  if tg_op = 'INSERT' then
    insert into public.historial (proyecto_id, invitado_id, codigo, nombre, evento, origen, usuario, antes, despues)
    values (new.proyecto_id, new.id, new.codigo, new.nombre, 'nuevo', org, em, null, public._estado_rsvp(new));
  elsif tg_op = 'UPDATE' then
    if public._estado_rsvp(old) is distinct from public._estado_rsvp(new) then
      insert into public.historial (proyecto_id, invitado_id, codigo, nombre, evento, origen, usuario, antes, despues)
      values (new.proyecto_id, new.id, new.codigo, new.nombre, 'cambio', org, em, public._estado_rsvp(old), public._estado_rsvp(new));
    end if;
  else
    insert into public.historial (proyecto_id, invitado_id, codigo, nombre, evento, origen, usuario, antes, despues)
    values (old.proyecto_id, old.id, old.codigo, old.nombre, 'eliminado', org, em, public._estado_rsvp(old), null);
  end if;
  return null;
end $$;
drop trigger if exists invitados_historial on public.invitados;
create trigger invitados_historial after insert or update or delete on public.invitados
  for each row execute function public._invitados_historial();

-- -------------------------------------------------------------------------------------
-- 7. FORMULARIO CONFIGURABLE: limpieza y validación de respuestas
--    formulario.preguntas = [{id, etiqueta, tipo: texto|parrafo|opcion|multiple|sino,
--                             opciones: [..], obligatoria: bool, solo_si_asiste: bool}]
-- -------------------------------------------------------------------------------------
create or replace function public._limpiar_respuestas(p_form jsonb, p_resp jsonb, p_asis text) returns jsonb
language plpgsql immutable as $$
declare
  q jsonb; id text; tipo text; v jsonb; ops jsonb; sal jsonb := '{}'; arr jsonb; x text;
begin
  for q in select value from jsonb_array_elements(coalesce(p_form -> 'preguntas', '[]')) loop
    id := q ->> 'id'; tipo := coalesce(q ->> 'tipo', 'texto'); ops := coalesce(q -> 'opciones', '[]');
    if id is null or (coalesce((q ->> 'solo_si_asiste')::boolean, false) and p_asis <> 'si') then continue; end if;
    v := p_resp -> id;
    if v is null or jsonb_typeof(v) = 'null' then continue; end if;
    if tipo = 'multiple' then
      arr := '[]';
      if jsonb_typeof(v) = 'array' then
        for x in select jsonb_array_elements_text(v) loop
          if ops ? x and not arr ? x then arr := arr || to_jsonb(x); end if;
        end loop;
      end if;
      if jsonb_array_length(arr) > 0 then sal := sal || jsonb_build_object(id, arr); end if;
    elsif jsonb_typeof(v) = 'string' and btrim(v #>> '{}') <> '' then
      x := left(btrim(regexp_replace(v #>> '{}', '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g')), 500);
      if tipo = 'opcion' and not ops ? x then continue; end if;
      if tipo = 'sino' and x not in ('si', 'no') then continue; end if;
      sal := sal || jsonb_build_object(id, x);
    end if;
  end loop;
  return sal;
end $$;

-- Devuelve el id de la primera pregunta obligatoria sin responder (o null)
create or replace function public._falta_obligatoria(p_form jsonb, p_resp jsonb, p_asis text) returns text
language sql immutable as $$
  select q ->> 'id' from jsonb_array_elements(coalesce(p_form -> 'preguntas', '[]')) q
   where coalesce((q ->> 'obligatoria')::boolean, false)
     and (not coalesce((q ->> 'solo_si_asiste')::boolean, false) or p_asis = 'si')
     and not p_resp ? (q ->> 'id')
   limit 1
$$;

-- -------------------------------------------------------------------------------------
-- 8. API PÚBLICA (invitados, rol anon). Todas reciben el slug del proyecto.
-- -------------------------------------------------------------------------------------
create or replace function public._proyecto(p_slug text) returns public.proyectos
language sql stable security definer set search_path = public as $$
  select * from public.proyectos where slug = lower(btrim(coalesce(p_slug, '')))   -- también inactivos: se muestran cerrados
$$;

create or replace function public._proyecto_publico(pr public.proyectos) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'slug', pr.slug, 'nombre', pr.nombre, 'urlInvitacion', pr.url_invitacion, 'urlRsvp', pr.url_rsvp,
    'fechaLimite', pr.fecha_limite, 'activo', pr.activo,
    'abierto', pr.activo and (pr.fecha_limite is null or now() <= pr.fecha_limite),
    'permitirNuevos', pr.permitir_nuevos, 'pasesMax', pr.pases_max, 'idioma', pr.idioma, 'credito', pr.credito,
    'formulario', pr.formulario,
    'tarjeta', pr.tarjeta - 'mesas')   -- v1.3.1: el plano de mesas NO es público (lleva los códigos de todos); cada invitado recibe solo su mesa (mesaPlano)
$$;

-- v1.3.1 · La mesa del invitado para el RSVP: forma, n.º de asientos, cuáles son suyos y cuáles están ocupados.
-- v1.3.2 · + quiénes se sientan en esa mesa, para que el invitado sepa quién está a su lado (pedido de los novios):
--   «invitaciones» = [{ nombre, tratamiento, pases, pasesConfirmados, asistencia, acompanantes, tuya }] (SIN códigos: el código es la llave
--   de cada invitado) y «sillas» = por asiento, null o [índice en invitaciones, k] (k = 1…n dentro de la invitación). El RSVP arma el
--   nombre de cada asiento con las mismas reglas del panel (mesas.js › personas). Quien respondió «no» no se lista (su asiento se ve libre).
create or replace function public._mesa_publica(i public.invitados) returns jsonb
language plpgsql stable set search_path = public as $$
declare pl jsonb; m jsonb; clave text; ord jsonb; mios jsonb; ocu jsonb; invs jsonb; sil jsonb;
begin
  if coalesce(btrim(i.mesa), '') = '' then return null; end if;
  select p.tarjeta -> 'mesas' into pl from public.proyectos p where p.id = i.proyecto_id;
  if pl is null or jsonb_typeof(pl -> 'mesas') is distinct from 'array' then return jsonb_build_object('nombre', i.mesa); end if;
  select e into m from jsonb_array_elements(pl -> 'mesas') e where public.normalizar(e ->> 'nombre') = public.normalizar(i.mesa) limit 1;
  if m is null then return jsonb_build_object('nombre', i.mesa); end if;
  if jsonb_typeof(pl -> 'orden') = 'object' then
    select k into clave from jsonb_object_keys(pl -> 'orden') k where public.normalizar(k) = public.normalizar(m ->> 'nombre') limit 1;
  end if;
  ord := case when clave is not null and jsonb_typeof(pl -> 'orden' -> clave) = 'array' then pl -> 'orden' -> clave else '[]'::jsonb end;
  select coalesce(jsonb_agg(o - 1) filter (where jsonb_typeof(e) = 'string' and split_part(e #>> '{}', '.', 1) = i.codigo), '[]'::jsonb),
         coalesce(jsonb_agg(o - 1) filter (where jsonb_typeof(e) = 'string'), '[]'::jsonb)
    into mios, ocu from jsonb_array_elements(ord) with ordinality t(e, o);
  /* v1.3.2: compañeros de mesa (solo invitados de ESTA mesa y de este evento; sin códigos ni datos de contacto) */
  with s as (
    select (o - 1)::int as k, split_part(e #>> '{}', '.', 1) as cod, coalesce(public._entero(split_part(e #>> '{}', '.', 2)), 1) as j
      from jsonb_array_elements(ord) with ordinality t(e, o) where jsonb_typeof(e) = 'string'),
  c as (
    select s.cod, min(s.k) as k0 from s join public.invitados iv on iv.proyecto_id = i.proyecto_id and iv.codigo = s.cod
     where coalesce(iv.asistencia, '') <> 'no' and public.normalizar(iv.mesa) = public.normalizar(m ->> 'nombre')
     group by s.cod),
  n as (select cod, (row_number() over (order by k0) - 1)::int as idx from c)
  select coalesce((select jsonb_agg(jsonb_build_object('nombre', iv.nombre, 'tratamiento', iv.tratamiento, 'pases', iv.pases_asignados,
            'pasesConfirmados', iv.pases_confirmados, 'asistencia', coalesce(iv.asistencia, ''), 'acompanantes', iv.acompanantes,
            'tuya', iv.codigo = i.codigo) order by n.idx)
            from n join public.invitados iv on iv.proyecto_id = i.proyecto_id and iv.codigo = n.cod), '[]'::jsonb),
         coalesce((select jsonb_agg(case when n.idx is null then 'null'::jsonb else jsonb_build_array(n.idx, s.j) end order by g.k)
            from generate_series(0, jsonb_array_length(ord) - 1) g(k) left join s on s.k = g.k left join n on n.cod = s.cod), '[]'::jsonb)
    into invs, sil;
  return jsonb_build_object('nombre', m ->> 'nombre', 'forma', coalesce(m ->> 'forma', 'redonda'),
    'asientos', greatest(coalesce(public._entero(m ->> 'asientos'), 0), jsonb_array_length(ord)), 'mios', mios, 'ocupados', ocu,
    'invitaciones', invs, 'sillas', sil);
end $$;

create or replace function public._publico(i public.invitados) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'nombre', i.nombre, 'tratamiento', i.tratamiento, 'codigo', i.codigo,
    'asistencia', coalesce(i.asistencia, ''), 'pases', i.pases_asignados, 'pasesConfirmados', i.pases_confirmados,
    'acompanantes', i.acompanantes, 'respuestas', i.respuestas,
    'mensaje', i.mensaje, 'respuestaNovios', i.respuesta_novios, 'mesa', i.mesa, 'mesaPlano', public._mesa_publica(i),
    'primera', i.primera_respuesta, 'ultima', i.ultima_modificacion, 'ediciones', i.ediciones)
$$;

create or replace function public.rsvp_publico(p_proyecto text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pr public.proyectos := public._proyecto(p_proyecto);
begin
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  return jsonb_build_object('ok', true, 'proyecto', public._proyecto_publico(pr));
end $$;

-- Lee por código y registra la vista. p_registrar = false para el equipo con sesión.
create or replace function public.rsvp_obtener(p_proyecto text, p_codigo text, p_registrar boolean default true) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pr public.proyectos := public._proyecto(p_proyecto);
  c  text := public._limpiar_codigo(p_codigo);
  r  public.invitados;
begin
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if length(c) between 4 and 8 then
    if p_registrar then
      update public.invitados
         set primera_vista = coalesce(primera_vista, now()), ultima_vista = now(), vistas = vistas + 1
       where proyecto_id = pr.id and codigo = c returning * into r;
    else
      select * into r from public.invitados where proyecto_id = pr.id and codigo = c;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'proyecto', public._proyecto_publico(pr), 'encontrado', r.id is not null)
         || case when r.id is not null then jsonb_build_object('invitado', public._publico(r)) else '{}'::jsonb end;
end $$;

-- Búsqueda del invitado por nombre:
--   1) nombre exacto (sin tildes ni mayúsculas) → encontrado
--   2) mismas palabras en otro orden o con otra puntuación ("Martin Picasso" = "Picasso Martin", "Ekon" = "Ek-on")
--      y un solo invitado coincide → encontrado
--   3) si el evento sugiere nombres: hasta 5 candidatos ordenados por coincidencia (todas las palabras primero;
--      si ninguno las tiene todas, los que tienen al menos la mitad)
create or replace function public.rsvp_buscar(p_proyecto text, p_nombre text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  pr   public.proyectos := public._proyecto(p_proyecto);
  q    text := public.normalizar(left(coalesce(p_nombre, ''), 80));
  pq   text[] := public._palabras(q);
  tq   text[] := public._consulta(q);
  r    public.invitados;
  cand jsonb := '[]'::jsonb;
  n    int; unico bigint;
begin
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if char_length(array_to_string(pq, '')) < 3 then return jsonb_build_object('ok', true, 'encontrado', false, 'candidatos', '[]'::jsonb); end if;
  select * into r from public.invitados where proyecto_id = pr.id and nombre_norm = q;
  if r.id is not null then return jsonb_build_object('ok', true, 'encontrado', true, 'invitado', public._publico(r)); end if;
  select count(*), min(i.id) into n, unico from public.invitados i
   where i.proyecto_id = pr.id
     and (array_to_string(public._palabras(i.nombre), '') = array_to_string(pq, '')
          or (select array_agg(x order by x) from unnest(public._palabras(i.nombre)) x) = (select array_agg(x order by x) from unnest(pq) x));
  if n = 1 then
    select * into r from public.invitados where id = unico;
    return jsonb_build_object('ok', true, 'encontrado', true, 'invitado', public._publico(r));
  end if;
  if coalesce((pr.formulario ->> 'sugerir_nombres')::boolean, true) then
    with s as (select i.nombre, public._puntaje(tq, public._palabras(i.nombre)) pt from public.invitados i where i.proyecto_id = pr.id),
         todas as (select * from s where pt[1] = cardinality(tq)),
         parte as (select * from s where cardinality(tq) >= 2 and pt[1] >= ceil(cardinality(tq) / 2.0) and not exists (select 1 from todas))
    select coalesce(jsonb_agg(x.nombre order by x.pt[1] desc, x.pt[2] desc, x.nombre), '[]'::jsonb) into cand
      from (select * from (select * from todas union all select * from parte) u order by u.pt[1] desc, u.pt[2] desc, u.nombre limit 5) x;
  end if;
  return jsonb_build_object('ok', true, 'encontrado', false, 'candidatos', cand);
end $$;

-- p = {modo: codigo|editar|nuevo, codigo, nombre, asistencia: si|no, pases_confirmados,
--      acompanantes, respuestas: {id: valor}, mensaje, pases (solo invitados nuevos: ?pase=N)}
create or replace function public.rsvp_guardar(p_proyecto text, p jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pr    public.proyectos := public._proyecto(p_proyecto);
  f     jsonb;
  r     public.invitados;
  modo  text := coalesce(p ->> 'modo', 'nuevo');
  cod   text := public._limpiar_codigo(p ->> 'codigo');
  nom   text := left(regexp_replace(btrim(coalesce(p ->> 'nombre', '')), '\s+', ' ', 'g'), 80);
  asis  text := lower(coalesce(p ->> 'asistencia', ''));
  msg   text := left(btrim(regexp_replace(coalesce(p ->> 'mensaje', ''), '[\x01-\x08\x0B\x0C\x0E-\x1F]', '', 'g')), 1000);
  acomp text := left(btrim(regexp_replace(coalesce(p ->> 'acompanantes', ''), '\s+', ' ', 'g')), 500);
  resp  jsonb;
  falta text;
  pc int; pn int; cambio boolean;
begin
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if not pr.activo or (pr.fecha_limite is not null and now() > pr.fecha_limite) then
    return jsonb_build_object('ok', false, 'error', 'cerrado');
  end if;
  if asis not in ('si', 'no') then return jsonb_build_object('ok', false, 'error', 'asistencia'); end if;
  f := pr.formulario;
  resp := public._limpiar_respuestas(f, case when jsonb_typeof(p -> 'respuestas') = 'object' then p -> 'respuestas' else '{}' end, asis);
  falta := public._falta_obligatoria(f, resp, asis);
  if falta is not null then return jsonb_build_object('ok', false, 'error', 'pregunta', 'campo', falta); end if;
  if not coalesce((f ->> 'permitir_mensaje')::boolean, true) then msg := null; end if;

  if length(cod) between 4 and 8 then
    select * into r from public.invitados where proyecto_id = pr.id and codigo = cod for update;
  end if;

  if r.id is null then
    if char_length(nom) < 3 then return jsonb_build_object('ok', false, 'error', 'nombre'); end if;
    select * into r from public.invitados where proyecto_id = pr.id and nombre_norm = public.normalizar(nom) for update;
    if r.id is not null and modo = 'nuevo' then return jsonb_build_object('ok', false, 'error', 'duplicado'); end if;
    if r.id is null and modo = 'editar' then return jsonb_build_object('ok', false, 'error', 'no_encontrado'); end if;
    if r.id is null then
      if not pr.permitir_nuevos then return jsonb_build_object('ok', false, 'error', 'sin_registro'); end if;
      pn := greatest(1, least(pr.pases_max, coalesce(public._entero(p ->> 'pases'), 1)));
      pc := case when asis = 'no' then 0
                 when not coalesce((f ->> 'preguntar_pases')::boolean, true) then pn
                 else greatest(1, least(pn, coalesce(public._entero(p ->> 'pases_confirmados'), pn))) end;
      begin
        insert into public.invitados (proyecto_id, nombre, asistencia, pases_asignados, pases_confirmados, acompanantes,
                                      respuestas, mensaje, primera_respuesta, ultima_modificacion, ediciones,
                                      primera_vista, ultima_vista, vistas, origen)
        values (pr.id, nom, asis, pn, pc, case when pc > 1 and coalesce((f ->> 'pedir_acompanantes')::boolean, false) then acomp else '' end, resp, coalesce(msg, ''),
                now(), now(), 1, now(), now(), 1, 'invitacion')
        returning * into r;
      exception when unique_violation then
        return jsonb_build_object('ok', false, 'error', 'duplicado');
      end;
      return jsonb_build_object('ok', true, 'nuevo', true, 'cambio', true, 'invitado', public._publico(r));
    end if;
  end if;

  pc := case when asis = 'no' then 0
             when not coalesce((f ->> 'preguntar_pases')::boolean, true) then r.pases_asignados
             else greatest(1, least(r.pases_asignados, coalesce(public._entero(p ->> 'pases_confirmados'), r.pases_asignados))) end;
  acomp := case when pc > 1 and coalesce((f ->> 'pedir_acompanantes')::boolean, false) then acomp else '' end;
  msg := coalesce(msg, r.mensaje);
  cambio := r.primera_respuesta is null or r.asistencia is distinct from asis or r.pases_confirmados is distinct from pc
            or r.mensaje is distinct from msg or r.acompanantes is distinct from acomp or r.respuestas is distinct from resp;
  if cambio then
    update public.invitados
       set asistencia = asis, pases_confirmados = pc, mensaje = msg, acompanantes = acomp, respuestas = resp,
           primera_respuesta = coalesce(primera_respuesta, now()), ultima_modificacion = now(), ediciones = ediciones + 1
     where id = r.id returning * into r;
    if coalesce((f ->> 'elegir_mesa')::boolean, false) then                    -- v1.3.4: «no» libera sus sillas; menos pases suelta las sobrantes
      perform public._ajustar_sillas(pr.id, r.codigo, pc);
      select * into r from public.invitados where id = r.id;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'nuevo', false, 'cambio', cambio, 'invitado', public._publico(r));
end $$;

-- -------------------------------------------------------------------------------------
-- 8b. v1.3.4 · «ELIGE TU MESA» (como asientos de cine: el primero que llega gana el sitio)
--     Se activa por evento con formulario.elegir_mesa = true (Panel › Configuración › Formulario). Sin eso, nada cambia.
--     · El invitado ve el plano (mesas, espacios y quién ocupa cada silla, SIN códigos) y separa tantas sillas como pases confirmó.
--     · Solo puede tomar sillas libres o soltar/mover las suyas; nunca tocar las de otro.
--     · Se cierra con el RSVP (fecha_limite: p. ej. 1 h antes del inicio). Novios/comité y admin siguen moviendo todo en el Gestor.
--     · Concurrencia: cada elección bloquea la fila del evento (select … for update) → dos invitados nunca obtienen la misma silla.
-- -------------------------------------------------------------------------------------
create or replace function public._nombre_corto(t text) returns text
language plpgsql immutable as $$
-- Nombre + primer apellido, para mostrar en el plano sin exponer el nombre completo:
--   «Aguilar Neciosup, Matías Iván» → «Matías Aguilar» · «Matías Iván Aguilar Neciosup» → «Matías Aguilar»
--   «Luana Brunella de la Cruz Tovar» → «Luana de la Cruz» · «Micaela Blanca Nora Morales de Freitas» → «Micaela Morales»
-- (sin coma se asume que los DOS últimos apellidos van al final; las partículas de/del/la/los se pegan al apellido que siguen)
declare w text[]; n int; k int; ini int;
begin
  if position(',' in coalesce(t, '')) > 0 then
    return btrim(split_part(btrim(split_part(t, ',', 2)), ' ', 1) || ' ' || split_part(btrim(split_part(t, ',', 1)), ' ', 1));
  end if;
  w := regexp_split_to_array(btrim(coalesce(t, '')), '\s+'); n := coalesce(array_length(w, 1), 0);
  if n <= 2 then return btrim(coalesce(t, '')); end if;
  k := n;                                                                       -- 2.º apellido: última palabra + partículas previas
  while k > 2 and lower(w[k - 1]) in ('de', 'del', 'la', 'las', 'los', 'y', 'da', 'di', 'van', 'von') loop k := k - 1; end loop;
  k := k - 1;                                                                   -- 1.er apellido: la palabra anterior + sus partículas
  if k < 2 then return w[1] || ' ' || w[n]; end if;
  ini := k;
  while ini > 2 and lower(w[ini - 1]) in ('de', 'del', 'la', 'las', 'los', 'da', 'di', 'van', 'von') loop ini := ini - 1; end loop;
  return w[1] || ' ' || array_to_string(w[ini:k], ' ');
end $$;

-- Plano para elegir: mesas (forma, asientos, posición), espacios y, por silla: null (libre) o { n: nombre corto, t: true si es tuya }
create or replace function public._plano_elegir(pr public.proyectos, r public.invitados) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pl jsonb := pr.tarjeta -> 'mesas'; m jsonb; ord jsonb; clave text; sillas jsonb; mesas jsonb := '[]'::jsonb;
begin
  if pl is null or jsonb_typeof(pl -> 'mesas') is distinct from 'array' then return null; end if;
  for m in select e from jsonb_array_elements(pl -> 'mesas') e loop
    clave := null;
    if jsonb_typeof(pl -> 'orden') = 'object' then
      select k into clave from jsonb_object_keys(pl -> 'orden') k where public.normalizar(k) = public.normalizar(m ->> 'nombre') limit 1;
    end if;
    ord := case when clave is not null and jsonb_typeof(pl -> 'orden' -> clave) = 'array' then pl -> 'orden' -> clave else '[]'::jsonb end;
    select coalesce(jsonb_agg(case
             when s.e is null or jsonb_typeof(s.e) <> 'string' or iv.id is null then 'null'::jsonb
             else jsonb_build_object('n', case when coalesce(public._entero(split_part(s.e #>> '{}', '.', 2)), 1) <= 1 then public._nombre_corto(iv.nombre)
                                               else 'Acompañante de ' || split_part(public._nombre_corto(iv.nombre), ' ', 1) end,
                                     't', iv.codigo = r.codigo) end order by g.k), '[]'::jsonb)
      into sillas
      from generate_series(0, greatest(coalesce(public._entero(m ->> 'asientos'), 0), jsonb_array_length(ord)) - 1) g(k)
      left join lateral (select ord -> g.k as e) s on true
      left join public.invitados iv on iv.proyecto_id = pr.id and jsonb_typeof(s.e) = 'string' and iv.codigo = split_part(s.e #>> '{}', '.', 1)
                                    and public.normalizar(iv.mesa) = public.normalizar(m ->> 'nombre');   -- v1.3.6: silla «huérfana» = libre
    mesas := mesas || jsonb_build_array(jsonb_build_object('nombre', m ->> 'nombre', 'forma', coalesce(m ->> 'forma', 'redonda'),
               'asientos', jsonb_array_length(sillas), 'x', m -> 'x', 'y', m -> 'y', 'sillas', sillas));
  end loop;
  return jsonb_build_object('mesas', mesas, 'zonas', coalesce(pl -> 'zonas', '[]'::jsonb));
end $$;

create or replace function public._mesa_libre_estado(pr public.proyectos) returns jsonb
language sql stable as $$
  select jsonb_build_object('elegir', coalesce((pr.formulario ->> 'elegir_mesa')::boolean, false),
                            'abierto', pr.activo and (pr.fecha_limite is null or now() <= pr.fecha_limite), 'cierre', pr.fecha_limite)
$$;

create or replace function public.rsvp_plano(p_proyecto text, p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pr public.proyectos := public._proyecto(p_proyecto); r public.invitados;
begin
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if not coalesce((pr.formulario ->> 'elegir_mesa')::boolean, false) then return jsonb_build_object('ok', false, 'error', 'no_habilitado'); end if;
  select * into r from public.invitados where proyecto_id = pr.id and codigo = public._limpiar_codigo(p_codigo);
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'no_encontrado'); end if;
  return jsonb_build_object('ok', true, 'estado', public._mesa_libre_estado(pr), 'plano', public._plano_elegir(pr, r),
    'necesitas', case when r.asistencia = 'si' then coalesce(r.pases_confirmados, r.pases_asignados) else 0 end,
    'mesa', r.mesa, 'asistencia', coalesce(r.asistencia, ''));
end $$;

-- Quita del plano las sillas del invitado: todas (p_desde = 0) o las que pasan de p_desde (redujo sus pases). Devuelve el nuevo «orden».
create or replace function public._quitar_sillas(p_orden jsonb, p_codigo text, p_desde int) returns jsonb
language sql immutable as $$
  select coalesce(jsonb_object_agg(k, (select coalesce(jsonb_agg(case when jsonb_typeof(e) = 'string' and split_part(e #>> '{}', '.', 1) = p_codigo
                                                                         and coalesce(public._entero(split_part(e #>> '{}', '.', 2)), 1) > p_desde
                                                                       then 'null'::jsonb else e end order by o), '[]'::jsonb)
                                       from jsonb_array_elements(v) with ordinality t(e, o))), '{}'::jsonb)
    from jsonb_each(case when jsonb_typeof(p_orden) = 'object' then p_orden else '{}'::jsonb end) x(k, v)
   where jsonb_typeof(v) = 'array'
$$;

-- Lo llama rsvp_guardar: si el invitado responde «no» se liberan sus sillas; si confirma menos pases, se sueltan las sobrantes.
create or replace function public._ajustar_sillas(p_proyecto bigint, p_codigo text, p_pases int) returns void
language plpgsql security definer set search_path = public as $$
declare pr public.proyectos; nuevo jsonb;
begin
  select * into pr from public.proyectos where id = p_proyecto for update;
  if pr.id is null or not coalesce((pr.formulario ->> 'elegir_mesa')::boolean, false) or pr.tarjeta -> 'mesas' -> 'orden' is null then return; end if;
  nuevo := public._quitar_sillas(pr.tarjeta -> 'mesas' -> 'orden', p_codigo, greatest(0, coalesce(p_pases, 0)));
  if nuevo is distinct from pr.tarjeta -> 'mesas' -> 'orden' then
    update public.proyectos set tarjeta = jsonb_set(tarjeta, '{mesas,orden}', nuevo) where id = pr.id;
    if coalesce(p_pases, 0) = 0 then update public.invitados set mesa = '' where proyecto_id = pr.id and codigo = p_codigo; end if;
  end if;
end $$;

-- Separar sillas: p_asientos = índices (desde 0) en la mesa p_mesa, tantos como pases confirmados. p_mesa vacío = soltar todo.
create or replace function public.rsvp_elegir_asiento(p_proyecto text, p_codigo text, p_mesa text, p_asientos int[]) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pr public.proyectos; r public.invitados; pl jsonb; m jsonb; clave text; ord jsonb; nuevo jsonb; cap int; n int; k int; i int := 0;
  ocupadas int[] := '{}';
begin
  select * into pr from public.proyectos where slug = lower(btrim(coalesce(p_proyecto, ''))) for update;   -- uno a la vez
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if not coalesce((pr.formulario ->> 'elegir_mesa')::boolean, false) then return jsonb_build_object('ok', false, 'error', 'no_habilitado'); end if;
  if not (pr.activo and (pr.fecha_limite is null or now() <= pr.fecha_limite)) then return jsonb_build_object('ok', false, 'error', 'cerrado'); end if;
  select * into r from public.invitados where proyecto_id = pr.id and codigo = public._limpiar_codigo(p_codigo) for update;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'no_encontrado'); end if;
  if r.asistencia is distinct from 'si' then return jsonb_build_object('ok', false, 'error', 'confirma_primero'); end if;
  pl := pr.tarjeta -> 'mesas';
  if pl is null or jsonb_typeof(pl -> 'mesas') is distinct from 'array' then return jsonb_build_object('ok', false, 'error', 'sin_plano'); end if;
  nuevo := public._quitar_sillas(coalesce(pl -> 'orden', '{}'::jsonb), r.codigo, 0);                     -- primero suelta las suyas
  if coalesce(btrim(p_mesa), '') = '' then                                                             -- solo soltar
    update public.proyectos set tarjeta = jsonb_set(tarjeta, '{mesas,orden}', nuevo) where id = pr.id returning * into pr;
    update public.invitados set mesa = '' where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'mesa', '', 'plano', public._plano_elegir(pr, r), 'invitado', public._publico(r));
  end if;
  select e into m from jsonb_array_elements(pl -> 'mesas') e where public.normalizar(e ->> 'nombre') = public.normalizar(p_mesa) limit 1;
  if m is null then return jsonb_build_object('ok', false, 'error', 'mesa'); end if;
  select x into clave from jsonb_object_keys(nuevo) x where public.normalizar(x) = public.normalizar(m ->> 'nombre') limit 1;
  clave := coalesce(clave, m ->> 'nombre');
  ord := case when jsonb_typeof(nuevo -> clave) = 'array' then nuevo -> clave else '[]'::jsonb end;
  cap := greatest(coalesce(public._entero(m ->> 'asientos'), 0), jsonb_array_length(ord));
  n := coalesce(r.pases_confirmados, r.pases_asignados);
  if p_asientos is null or array_length(p_asientos, 1) is distinct from n then return jsonb_build_object('ok', false, 'error', 'cantidad', 'necesitas', n); end if;
  if (select count(distinct a) from unnest(p_asientos) a) <> n or exists (select 1 from unnest(p_asientos) a where a < 0 or a >= cap) then
    return jsonb_build_object('ok', false, 'error', 'asiento');
  end if;
  while jsonb_array_length(ord) < cap loop ord := ord || 'null'::jsonb; end loop;
  select coalesce(array_agg(a), '{}') into ocupadas from unnest(p_asientos) a where jsonb_typeof(ord -> a) = 'string';
  if array_length(ocupadas, 1) > 0 then
    return jsonb_build_object('ok', false, 'error', 'ocupado', 'asientos', to_jsonb(ocupadas), 'plano', public._plano_elegir(pr, r));
  end if;
  foreach k in array p_asientos loop
    i := i + 1;
    ord := jsonb_set(ord, array[k::text], to_jsonb(r.codigo || '.' || i));
  end loop;
  nuevo := jsonb_set(nuevo, array[clave], ord, true);
  update public.proyectos set tarjeta = jsonb_set(jsonb_set(tarjeta, '{mesas,orden}', nuevo), '{mesas,actualizado}', to_jsonb(now())) where id = pr.id returning * into pr;
  update public.invitados set mesa = m ->> 'nombre' where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'mesa', r.mesa, 'plano', public._plano_elegir(pr, r), 'invitado', public._publico(r));
end $$;


-- v1.3.6 · El plano (tarjeta.mesas.orden) y la columna invitados.mesa SIEMPRE coinciden.
-- Bug de v1.3.4–1.3.5: un invitado elegía la mesa 3 en el RSVP y luego el panel le cambiaba (o borraba) la mesa desde su ficha, la
-- selección múltiple o una importación: se actualizaba solo invitados.mesa y su silla seguía «pegada» en la mesa 3 del plano (el RSVP le
-- mostraba la mesa 3 y ese sitio quedaba bloqueado para los demás). Ahora, cada vez que cambia la mesa de un invitado (o se borra):
--   1) sus sillas salen de cualquier mesa que no sea la nueva;
--   2) si la nueva mesa existe en el plano y no tiene sitio ahí, se le sienta en el primer bloque de sillas libres contiguas.
-- El Gestor de Mesas y «Elige tu mesa» ya escriben el plano completo, así que para ellos no cambia nada.
create or replace function public._invitados_sillas() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  pr public.proyectos; pl jsonb; nuevo jsonb; m jsonb; clave text; arr jsonb; cap int; n int; tiene int; bloque int; k int; i int; j int;
  cod text := case when tg_op = 'DELETE' then old.codigo else new.codigo end;
  mesa_n text := case when tg_op = 'DELETE' then '' else btrim(coalesce(new.mesa, '')) end;
begin
  select * into pr from public.proyectos where id = case when tg_op = 'DELETE' then old.proyecto_id else new.proyecto_id end for update;
  pl := pr.tarjeta -> 'mesas';
  if pl is null or jsonb_typeof(pl -> 'orden') is distinct from 'object' then return null; end if;
  select coalesce(jsonb_object_agg(x.k, case when mesa_n <> '' and public.normalizar(x.k) = public.normalizar(mesa_n) then x.v
           else (select coalesce(jsonb_agg(case when jsonb_typeof(e) = 'string' and split_part(e #>> '{}', '.', 1) = cod then 'null'::jsonb else e end order by o), '[]'::jsonb)
                   from jsonb_array_elements(x.v) with ordinality t(e, o)) end), '{}'::jsonb)
    into nuevo from jsonb_each(pl -> 'orden') x(k, v) where jsonb_typeof(x.v) = 'array';
  if tg_op = 'UPDATE' and mesa_n <> '' and jsonb_typeof(pl -> 'mesas') = 'array' then
    select e into m from jsonb_array_elements(pl -> 'mesas') e where public.normalizar(e ->> 'nombre') = public.normalizar(mesa_n) limit 1;
    if m is not null then
      n := greatest(1, case when new.asistencia = 'si' then coalesce(new.pases_confirmados, new.pases_asignados) else new.pases_asignados end);
      select x into clave from jsonb_object_keys(nuevo) x where public.normalizar(x) = public.normalizar(m ->> 'nombre') limit 1;
      clave := coalesce(clave, m ->> 'nombre');
      arr := case when jsonb_typeof(nuevo -> clave) = 'array' then nuevo -> clave else '[]'::jsonb end;
      cap := greatest(coalesce(public._entero(m ->> 'asientos'), 0), jsonb_array_length(arr));
      while jsonb_array_length(arr) < cap loop arr := arr || 'null'::jsonb; end loop;
      select count(*) into tiene from jsonb_array_elements(arr) e where jsonb_typeof(e) = 'string' and split_part(e #>> '{}', '.', 1) = cod;
      if tiene = 0 and cap > 0 then
        bloque := null;
        if n <= cap then
          for k in 0 .. cap - 1 loop
            i := 0;
            while i < n and jsonb_typeof(arr -> ((k + i) % cap)) is distinct from 'string' loop i := i + 1; end loop;
            if i = n then bloque := k; exit; end if;
          end loop;
        end if;
        if bloque is not null then
          for i in 0 .. n - 1 loop arr := jsonb_set(arr, array[((bloque + i) % cap)::text], to_jsonb(cod || '.' || (i + 1))); end loop;
        else
          j := 0;
          for k in 0 .. cap - 1 loop
            exit when j >= n;
            if jsonb_typeof(arr -> k) is distinct from 'string' then j := j + 1; arr := jsonb_set(arr, array[k::text], to_jsonb(cod || '.' || j)); end if;
          end loop;
        end if;
        nuevo := jsonb_set(nuevo, array[clave], arr, true);
      end if;
    end if;
  end if;
  if nuevo is distinct from pl -> 'orden' then
    update public.proyectos set tarjeta = jsonb_set(tarjeta, '{mesas,orden}', nuevo) where id = pr.id;
  end if;
  return null;
end $$;
drop trigger if exists invitados_sillas_upd on public.invitados;
create trigger invitados_sillas_upd after update of mesa on public.invitados
  for each row when (old.mesa is distinct from new.mesa) execute function public._invitados_sillas();
drop trigger if exists invitados_sillas_del on public.invitados;
create trigger invitados_sillas_del after delete on public.invitados
  for each row when (old.mesa <> '') execute function public._invitados_sillas();


-- v1.3.6 · PANTALLA EN VIVO PÚBLICA (v1/envivo.html?p=<evento>): como una señal de TV. Solo lectura, se lee cada pocos segundos.
-- Sin sesión responde solo si el evento la activó (Panel › Configuración › General › «Pantalla en vivo pública» = tarjeta.envivo.publico);
-- con sesión de staff/anfitrión/admin responde siempre. NO entrega códigos (son la llave del RSVP de cada invitado): se reemplazan por
-- alias «g<id>» en la lista y en el plano. Entrega nombre, categoría, mesa, pases e ingreso de cada invitado.
create or replace function public.envivo_datos(p_proyecto text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pr public.proyectos := public._proyecto(p_proyecto); pl jsonb; orden jsonb;
begin
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if not coalesce((pr.tarjeta -> 'envivo' ->> 'publico')::boolean, false) and not public.puede(pr.id, array['staff']) then
    return jsonb_build_object('ok', false, 'error', 'privado');
  end if;
  pl := pr.tarjeta -> 'mesas';
  if pl is not null and jsonb_typeof(pl -> 'orden') = 'object' then
    select coalesce(jsonb_object_agg(x.k, (select coalesce(jsonb_agg(case when jsonb_typeof(e) = 'string' and iv.id is not null
                then to_jsonb('g' || iv.id || '.' || split_part(e #>> '{}', '.', 2)) else 'null'::jsonb end order by o), '[]'::jsonb)
              from jsonb_array_elements(x.v) with ordinality t(e, o)
              left join public.invitados iv on iv.proyecto_id = pr.id and jsonb_typeof(e) = 'string' and iv.codigo = split_part(e #>> '{}', '.', 1))), '{}'::jsonb)
      into orden from jsonb_each(pl -> 'orden') x(k, v) where jsonb_typeof(x.v) = 'array';
    pl := jsonb_set(pl, '{orden}', orden);
  end if;
  return jsonb_build_object('ok', true, 'ahora', now(),
    'proyecto', jsonb_build_object('slug', pr.slug, 'nombre', pr.nombre, 'titulo', coalesce(pr.tarjeta ->> 'titulo', ''), 'idioma', pr.idioma),
    'mesas', pl,
    'invitados', coalesce((select jsonb_agg(jsonb_build_object('codigo', 'g' || id, 'nombre', nombre, 'categoria', categoria,
        'asistencia', coalesce(asistencia, ''), 'pases', pases_asignados, 'pasesConfirmados', pases_confirmados, 'mesa', mesa,
        'acompanantes', acompanantes, 'ingresoPases', ingreso_pases, 'ingresoFecha', ingreso_fecha) order by id)
      from public.invitados where proyecto_id = pr.id), '[]'::jsonb));
end $$;

-- -------------------------------------------------------------------------------------
-- 9. API DE RECEPCIÓN (staff.html): rol staff del proyecto (o admin)
-- -------------------------------------------------------------------------------------
create or replace function public.staff_lista(p_proyecto text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pr public.proyectos;
begin
  select * into pr from public.proyectos where slug = lower(btrim(coalesce(p_proyecto, '')));
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if not public.puede(pr.id, array['staff']) then return jsonb_build_object('ok', false, 'error', 'no_autorizado'); end if;
  return jsonb_build_object('ok', true,
    'proyecto', jsonb_build_object('slug', pr.slug, 'nombre', pr.nombre, 'preguntas', coalesce(pr.formulario -> 'preguntas', '[]')),
    'invitados', coalesce((select jsonb_agg(jsonb_build_object(
        'codigo', codigo, 'nombre', nombre, 'tratamiento', tratamiento, 'asistencia', coalesce(asistencia, ''),
        'pases', pases_asignados, 'pasesConfirmados', pases_confirmados, 'mesa', mesa, 'acompanantes', acompanantes,
        'respuestas', respuestas, 'categoria', categoria, 'ingresoPases', ingreso_pases, 'ingresoFecha', ingreso_fecha) order by nombre)
      from public.invitados where proyecto_id = pr.id), '[]'::jsonb),
    'mesas', pr.tarjeta -> 'mesas',            -- v1.3: plano de mesas (forma, posición y orden de asientos) para verlo en recepción
    'ahora', now());
end $$;

-- Fija cuántos pases ingresaron (valor absoluto 0..pases asignados).
-- p_cuando = hora en que recepción lo registró (los ingresos hechos sin señal llegan después):
-- si ya hay un registro más reciente de otro celular, no se sobrescribe (gana el último registrado, no el último sincronizado).
drop function if exists public.staff_ingreso(text, text, int);
create or replace function public.staff_ingreso(p_proyecto text, p_codigo text, p_pases int, p_cuando timestamptz default null) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare pr public.proyectos; r public.invitados; cuando timestamptz := least(coalesce(p_cuando, now()), now());
begin
  select * into pr from public.proyectos where slug = lower(btrim(coalesce(p_proyecto, '')));
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  if not public.puede(pr.id, array['staff']) then return jsonb_build_object('ok', false, 'error', 'no_autorizado'); end if;
  select * into r from public.invitados where proyecto_id = pr.id and codigo = public._limpiar_codigo(p_codigo) for update;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'no_encontrado'); end if;
  if r.ingreso_marca is not null and cuando < r.ingreso_marca then
    return jsonb_build_object('ok', true, 'aplicado', false, 'ingresoPases', r.ingreso_pases, 'ingresoFecha', r.ingreso_fecha);
  end if;
  update public.invitados
     set ingreso_pases = greatest(0, least(pases_asignados, coalesce(p_pases, 0))),
         ingreso_fecha = case when coalesce(p_pases, 0) > 0 then cuando end,
         ingreso_marca = cuando
   where id = r.id
   returning * into r;
  return jsonb_build_object('ok', true, 'aplicado', true, 'ingresoPases', r.ingreso_pases, 'ingresoFecha', r.ingreso_fecha);
end $$;

-- -------------------------------------------------------------------------------------
-- 10. API DEL PANEL (novios del proyecto o admin)
-- -------------------------------------------------------------------------------------
create or replace function public.admin_importar(p_proyecto bigint, p_filas jsonb, p_vacias_borran boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  e jsonb; idx int := 0;
  r public.invitados; n public.invitados;
  nuevos int := 0; actualizados int := 0; iguales int := 0;
  errores jsonb := '[]'::jsonb;
  cod text; nom text;
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  for e in select * from jsonb_array_elements(coalesce(p_filas, '[]'::jsonb)) loop
    idx := idx + 1;
    begin
      r := null;
      cod := public._limpiar_codigo(e ->> 'codigo');
      nom := regexp_replace(btrim(coalesce(e ->> 'nombre', '')), '\s+', ' ', 'g');
      if cod <> '' then select * into r from public.invitados where proyecto_id = p_proyecto and codigo = cod for update; end if;
      if r.id is null and nom <> '' then
        select * into r from public.invitados where proyecto_id = p_proyecto and nombre_norm = public.normalizar(nom) for update;
      end if;
      if r.id is null then
        if nom = '' then raise exception 'Falta el nombre del invitado'; end if;
        insert into public.invitados (proyecto_id, nombre, codigo, tratamiento, pases_asignados, pases_confirmados, asistencia,
                                      mesa, telefono, respuesta_novios, acompanantes, categoria, origen)
        values (p_proyecto, nom,
                case when cod ~ '^[A-Z0-9]{4,8}$' and not exists (select 1 from public.invitados where proyecto_id = p_proyecto and codigo = cod) then cod end,
                coalesce(e ->> 'tratamiento', ''), coalesce(public._entero(e ->> 'pases_asignados'), 1),
                public._entero(e ->> 'pases_confirmados'), nullif(e ->> 'asistencia', ''),
                coalesce(e ->> 'mesa', ''), coalesce(e ->> 'telefono', ''), coalesce(e ->> 'respuesta_novios', ''),
                coalesce(e ->> 'acompanantes', ''), coalesce(e ->> 'categoria', ''), 'importacion');
        nuevos := nuevos + 1;
      else
        update public.invitados t set
          nombre            = case when nom <> '' then nom else t.nombre end,
          tratamiento       = case when e ? 'tratamiento' and (p_vacias_borran or btrim(e ->> 'tratamiento') <> '') then coalesce(e ->> 'tratamiento', '') else t.tratamiento end,
          pases_asignados   = coalesce(public._entero(e ->> 'pases_asignados'), t.pases_asignados),
          asistencia        = case when e ? 'asistencia' and (p_vacias_borran or btrim(e ->> 'asistencia') <> '') then nullif(e ->> 'asistencia', '') else t.asistencia end,
          pases_confirmados = case when public._entero(e ->> 'pases_confirmados') is not null then public._entero(e ->> 'pases_confirmados')
                                   when e ? 'pases_confirmados' and p_vacias_borran then null else t.pases_confirmados end,
          mesa              = case when e ? 'mesa' and (p_vacias_borran or btrim(e ->> 'mesa') <> '') then coalesce(e ->> 'mesa', '') else t.mesa end,
          telefono          = case when e ? 'telefono' and (p_vacias_borran or btrim(e ->> 'telefono') <> '') then coalesce(e ->> 'telefono', '') else t.telefono end,
          acompanantes      = case when e ? 'acompanantes' and (p_vacias_borran or btrim(e ->> 'acompanantes') <> '') then coalesce(e ->> 'acompanantes', '') else t.acompanantes end,
          categoria         = case when e ? 'categoria' and (p_vacias_borran or btrim(e ->> 'categoria') <> '') then coalesce(e ->> 'categoria', '') else t.categoria end,
          respuesta_novios  = case when e ? 'respuesta_novios' and (p_vacias_borran or btrim(e ->> 'respuesta_novios') <> '') then coalesce(e ->> 'respuesta_novios', '') else t.respuesta_novios end
        where t.id = r.id returning * into n;
        if (to_jsonb(r) - 'actualizado') = (to_jsonb(n) - 'actualizado') then iguales := iguales + 1;
        else actualizados := actualizados + 1; end if;
      end if;
    exception
      when unique_violation then
        errores := errores || jsonb_build_object('fila', coalesce((e ->> '_fila')::int, idx), 'nombre', nom,
                     'error', 'Nombre o código repetido: agrega apellido o parentesco, p. ej. "Pérez (Padre)"');
      when check_violation then
        errores := errores || jsonb_build_object('fila', coalesce((e ->> '_fila')::int, idx), 'nombre', nom,
                     'error', case when sqlerrm like '%pases_confirmados_max%' then 'Pases confirmados mayor que pases asignados'
                                   when sqlerrm like '%codigo%' then 'Código inválido' else 'Valor fuera de rango' end);
      when others then
        errores := errores || jsonb_build_object('fila', coalesce((e ->> '_fila')::int, idx), 'nombre', nom, 'error', sqlerrm);
    end;
  end loop;
  return jsonb_build_object('ok', true, 'nuevos', nuevos, 'actualizados', actualizados, 'sin_cambios', iguales, 'errores', errores);
end $$;

create or replace function public.admin_borrar_todo(p_proyecto bigint, p_confirmacion text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare n int;
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  if p_confirmacion is distinct from 'BORRAR' then raise exception 'confirmacion_invalida'; end if;
  delete from public.invitados where proyecto_id = p_proyecto;
  get diagnostics n = row_count;
  delete from public.historial where proyecto_id = p_proyecto;
  return jsonb_build_object('ok', true, 'borrados', n);
end $$;

-- Respaldo descargable desde el panel (JSON).
--   p_proyecto = null → TODO (solo admin): eventos, invitados, historial, accesos, enlaces, ajustes y secretos de código.
--   p_proyecto = id   → un evento (novios o admin): evento, invitados, historial y accesos de ese evento.
create or replace function public.admin_respaldo(p_proyecto bigint default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare ids bigint[]; todo boolean := p_proyecto is null;
begin
  if todo then
    if not public.es_admin() then raise exception 'no_autorizado'; end if;
    ids := array(select id from public.proyectos);
  else
    if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
    ids := array[p_proyecto];
  end if;
  return jsonb_build_object(
    'formato', 'parteydetalles-respaldo', 'version', 1, 'fecha', now(), 'alcance', case when todo then 'todo' else 'evento' end,
    'proyectos',         coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from public.proyectos p where p.id = any (ids)), '[]'),
    'invitados',         coalesce((select jsonb_agg(to_jsonb(i) order by i.id) from public.invitados i where i.proyecto_id = any (ids)), '[]'),
    'historial',         coalesce((select jsonb_agg(to_jsonb(h) order by h.id) from public.historial h where h.proyecto_id = any (ids)), '[]'),
    'miembros',          coalesce((select jsonb_agg(to_jsonb(m) order by m.id) from public.miembros m
                                    where m.proyecto_id = any (ids) or (todo and m.proyecto_id is null)), '[]'),
    'enlaces_alta',      case when todo then coalesce((select jsonb_agg(to_jsonb(e)) from public.enlaces_alta e), '[]') end,
    '_ajustes',          case when todo then coalesce((select jsonb_agg(to_jsonb(a)) from public._ajustes a), '[]') end,
    '_proyecto_secreto', case when todo then coalesce((select jsonb_agg(to_jsonb(s)) from public._proyecto_secreto s), '[]') end);
end $$;

-- -------------------------------------------------------------------------------------
-- 10b. ENLACES DE REGISTRO (autoalta de novios / staff)
--   El admin crea enlaces "novios"; los novios crean enlaces "staff" para su evento.
--   La persona abre panel.html?alta=TOKEN, crea su cuenta y el enlace le da el rol.
--   Requiere Authentication › Sign In / Providers › "Allow new users to sign up" activado:
--   una cuenta sin enlace no obtiene ningún permiso.
-- -------------------------------------------------------------------------------------
create table if not exists public.enlaces_alta (
  token       text primary key,
  proyecto_id bigint not null references public.proyectos (id) on delete cascade,
  rol         text not null check (rol in ('novios', 'staff')),
  usos_max    int  not null default 2 check (usos_max between 1 and 50),
  usos        int  not null default 0,
  vence       timestamptz not null default now() + interval '14 days',
  creado_por  text,
  creado      timestamptz not null default now(),
  usado_por   jsonb not null default '[]'
);
alter table public.enlaces_alta enable row level security;   -- sin políticas: solo por las funciones de abajo

create or replace function public.admin_crear_enlace(p_proyecto bigint, p_rol text, p_usos int default 2, p_dias int default 14) returns jsonb
language plpgsql volatile security definer set search_path = public, extensions as $$
declare t text;
begin
  if p_rol = 'novios' and not public.es_admin() then raise exception 'no_autorizado'; end if;
  if p_rol = 'staff' and not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  if p_rol not in ('novios', 'staff') then raise exception 'rol_invalido'; end if;
  t := replace(replace(rtrim(encode(extensions.gen_random_bytes(12), 'base64'), '='), '+', '-'), '/', '_');
  insert into public.enlaces_alta (token, proyecto_id, rol, usos_max, vence, creado_por)
  values (t, p_proyecto, p_rol, greatest(1, least(50, coalesce(p_usos, 2))),
          now() + make_interval(days => greatest(1, least(90, coalesce(p_dias, 14)))), public._email());
  return jsonb_build_object('ok', true, 'token', t);
end $$;

create or replace function public.admin_enlaces(p_proyecto bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('token', token, 'rol', rol, 'usos', usos, 'usos_max', usos_max,
                     'vence', vence, 'usado_por', usado_por, 'vigente', usos < usos_max and vence > now()) order by creado desc)
                     from public.enlaces_alta
                    where proyecto_id = p_proyecto and (public.es_admin() or rol = 'staff')), '[]'::jsonb);
end $$;

create or replace function public.admin_borrar_enlace(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare e public.enlaces_alta;
begin
  select * into e from public.enlaces_alta where token = p_token;
  if e.token is null then return jsonb_build_object('ok', false); end if;
  if not (public.es_admin() or (e.rol = 'staff' and public.puede(e.proyecto_id, array['novios']))) then raise exception 'no_autorizado'; end if;
  delete from public.enlaces_alta where token = p_token;
  return jsonb_build_object('ok', true);
end $$;

-- Pública: para mostrar "Te invitaron a gestionar «Ignacio & Suly»" antes de crear la cuenta
create or replace function public.alta_info(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('ok', true, 'evento', p.nombre, 'rol', e.rol,
                                             'vigente', e.usos < e.usos_max and e.vence > now())
                     from public.enlaces_alta e join public.proyectos p on p.id = e.proyecto_id
                    where e.token = p_token), jsonb_build_object('ok', false))
$$;

-- Con sesión iniciada: canjea el enlace y crea el acceso para el correo de la sesión
create or replace function public.canjear_alta(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare e public.enlaces_alta; em text := public._email();
begin
  if em = '' then return jsonb_build_object('ok', false, 'error', 'sin_sesion'); end if;
  select * into e from public.enlaces_alta where token = p_token for update;
  if e.token is null then return jsonb_build_object('ok', false, 'error', 'no_existe'); end if;
  if exists (select 1 from public.miembros where lower(email) = em and proyecto_id = e.proyecto_id) then
    return jsonb_build_object('ok', true, 'ya_tenia', true);
  end if;
  if e.usos >= e.usos_max or e.vence <= now() then return jsonb_build_object('ok', false, 'error', 'vencido'); end if;
  insert into public.miembros (email, proyecto_id, rol) values (em, e.proyecto_id, e.rol);
  update public.enlaces_alta set usos = usos + 1, usado_por = usado_por || to_jsonb(em) where token = e.token;
  return jsonb_build_object('ok', true, 'rol', e.rol);
end $$;

-- -------------------------------------------------------------------------------------
-- 11. SEGURIDAD (RLS)
-- -------------------------------------------------------------------------------------
alter table public.proyectos         enable row level security;
alter table public.miembros          enable row level security;
alter table public.invitados         enable row level security;
alter table public.historial         enable row level security;
alter table public._ajustes          enable row level security;
alter table public._proyecto_secreto enable row level security;

drop policy if exists proyectos_leer on public.proyectos;
create policy proyectos_leer on public.proyectos for select to authenticated using (public.puede(id, array['novios', 'staff']));
drop policy if exists proyectos_crear on public.proyectos;
create policy proyectos_crear on public.proyectos for insert to authenticated with check (public.es_admin());
drop policy if exists proyectos_editar on public.proyectos;
create policy proyectos_editar on public.proyectos for update to authenticated
  using (public.puede(id, array['novios'])) with check (public.puede(id, array['novios']));
drop policy if exists proyectos_borrar on public.proyectos;
create policy proyectos_borrar on public.proyectos for delete to authenticated using (public.es_admin());

drop policy if exists invitados_gestion on public.invitados;
create policy invitados_gestion on public.invitados for all to authenticated
  using (public.puede(proyecto_id, array['novios'])) with check (public.puede(proyecto_id, array['novios']));

drop policy if exists historial_leer on public.historial;
create policy historial_leer on public.historial for select to authenticated using (public.puede(proyecto_id, array['novios']));

-- Accesos: el admin gestiona todo; los novios ven los accesos de su proyecto y gestionan el staff
drop policy if exists miembros_leer on public.miembros;
create policy miembros_leer on public.miembros for select to authenticated
  using (lower(email) = public._email() or public.es_admin()
         or (proyecto_id is not null and public.puede(proyecto_id, array['novios'])));
drop policy if exists miembros_crear on public.miembros;
create policy miembros_crear on public.miembros for insert to authenticated
  with check (public.es_admin() or (rol = 'staff' and proyecto_id is not null and public.puede(proyecto_id, array['novios'])));
drop policy if exists miembros_borrar on public.miembros;
create policy miembros_borrar on public.miembros for delete to authenticated
  using (public.es_admin() or (rol = 'staff' and proyecto_id is not null and public.puede(proyecto_id, array['novios'])));

revoke all on public.proyectos, public.miembros, public.invitados, public.historial, public._ajustes, public._proyecto_secreto, public.enlaces_alta from anon;
revoke all on public._ajustes, public._proyecto_secreto, public.enlaces_alta from authenticated;

-- v1.3.3 · Guardar el Gestor de Mesas en UNA llamada (antes: una petición por mesa + leer y escribir la tarjeta = 30–40 viajes de ida
-- y vuelta, varios segundos). Actualiza la columna «mesa» de los invitados que cambiaron y reemplaza SOLO tarjeta.mesas (el resto de la
-- tarjeta no se toca, aunque otro dispositivo la haya cambiado). Todo en una transacción. p_cambios = [{ id, mesa }].
create or replace function public.guardar_mesas(p_proyecto bigint, p_cambios jsonb, p_plano jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n int := 0;
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  update public.invitados i set mesa = left(btrim(coalesce(c ->> 'mesa', '')), 40), actualizado = now()
    from jsonb_array_elements(coalesce(p_cambios, '[]'::jsonb)) c
   where i.proyecto_id = p_proyecto and i.id = (c ->> 'id')::bigint and i.mesa is distinct from left(btrim(coalesce(c ->> 'mesa', '')), 40);
  get diagnostics n = row_count;
  update public.proyectos set tarjeta = jsonb_set(coalesce(tarjeta, '{}'::jsonb), '{mesas}', coalesce(p_plano, 'null'::jsonb), true) where id = p_proyecto;
  return jsonb_build_object('ok', true, 'invitados', n);
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.rsvp_publico(text)                        to anon, authenticated;
grant execute on function public.rsvp_obtener(text, text, boolean)         to anon, authenticated;
grant execute on function public.rsvp_buscar(text, text)                   to anon, authenticated;
grant execute on function public.rsvp_guardar(text, jsonb)                 to anon, authenticated;
grant execute on function public.envivo_datos(text)                       to anon, authenticated;   -- v1.3.6
grant execute on function public.rsvp_plano(text, text)                    to anon, authenticated;   -- v1.3.4
grant execute on function public.rsvp_elegir_asiento(text, text, text, int[]) to anon, authenticated;   -- v1.3.4
grant execute on function public.staff_lista(text)                         to authenticated;
grant execute on function public.staff_ingreso(text, text, int, timestamptz) to authenticated;
grant execute on function public.admin_respaldo(bigint)                    to authenticated;
grant execute on function public.admin_importar(bigint, jsonb, boolean)    to authenticated;
grant execute on function public.admin_borrar_todo(bigint, text)           to authenticated;
grant execute on function public.guardar_mesas(bigint, jsonb, jsonb)        to authenticated;   -- v1.3.3
grant execute on function public.alta_info(text)                           to anon, authenticated;
grant execute on function public.canjear_alta(text), public.admin_enlaces(bigint), public.admin_borrar_enlace(text),
                          public.admin_crear_enlace(bigint, text, int, int) to authenticated;
grant execute on function public.mis_proyectos(), public.mi_perfil(), public.es_admin(), public._email(),
                          public.puede(bigint, text[]), public.normalizar(text) to authenticated;   -- las usan las políticas RLS

-- -------------------------------------------------------------------------------------
-- 12. REALTIME (el panel recibe los cambios al instante; respeta RLS)
-- -------------------------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.invitados;
exception when duplicate_object then null; end $$;

-- -------------------------------------------------------------------------------------
-- 13. DATOS INICIALES — edita los correos y ejecuta
-- -------------------------------------------------------------------------------------
insert into public.proyectos (slug, nombre) values ('ignacioysuly', 'Ignacio & Suly') on conflict (slug) do nothing;
-- Prueba de compatibilidad de códigos:
--   select public._codigo_de((select id from public.proyectos where slug = 'ignacioysuly'), 'Juan Pérez', 0);   → YZCD
--
-- insert into public.miembros (email, proyecto_id, rol) values
--   ('tu-correo@parteydetalles.com', null, 'admin'),
--   ('novia@correo.com',     (select id from public.proyectos where slug = 'ignacioysuly'), 'novios'),
--   ('novio@correo.com',     (select id from public.proyectos where slug = 'ignacioysuly'), 'novios'),
--   ('recepcion@correo.com', (select id from public.proyectos where slug = 'ignacioysuly'), 'staff');
