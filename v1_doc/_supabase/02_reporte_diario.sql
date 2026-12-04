-- =====================================================================================
-- Reporte diario por correo, por proyecto (solo si hubo cambios hechos por invitados)
-- Requisitos: 01_esquema.sql ya ejecutado e Integrations > Cron habilitado. Idempotente.
-- El correo sale directo desde la base de datos hacia la API de Resend (pg_net).
--
-- API key de Resend (una sola vez para todos los proyectos):
--   select vault.create_secret('re_XXXXXXXXXXXX', 'resend_api_key');
-- Para cambiarla:
--   select vault.update_secret((select id from vault.secrets where name = 'resend_api_key'), 're_NUEVA');
-- =====================================================================================

create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

alter table public.proyectos
  add column if not exists reporte_activo           boolean not null default false,
  add column if not exists reporte_destinatarios    text    not null default '',
  add column if not exists reporte_hora             int     not null default 8 check (reporte_hora between 0 and 23),
  add column if not exists zona_horaria             text    not null default 'America/Lima',
  add column if not exists reporte_ultimo_envio     timestamptz,
  add column if not exists reporte_ultima_revision  date,
  add column if not exists reporte_ultimos_kpis     jsonb,
  add column if not exists reporte_ultimo_resultado jsonb;

-- -------------------------------------------------------------------------------------
-- 1. DATOS
-- -------------------------------------------------------------------------------------
create or replace function public._kpis(p_proyecto bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'invitados',        count(*),
    'asignados',        coalesce(sum(pases_asignados), 0),
    'si',               count(*) filter (where asistencia = 'si'),
    'pases_si',         coalesce(sum(pases_confirmados) filter (where asistencia = 'si'), 0),
    'no',               count(*) filter (where asistencia = 'no'),
    'pases_no',         coalesce(sum(pases_asignados) filter (where asistencia = 'no'), 0),
    'pendientes',       count(*) filter (where asistencia is null),
    'pases_pendientes', coalesce(sum(pases_asignados) filter (where asistencia is null), 0),
    'abrieron',         count(*) filter (where vistas > 0))
  from public.invitados where proyecto_id = p_proyecto
$$;

create or replace function public._reporte_datos(p_proyecto bigint, p_desde timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
  with h as (
    select * from public.historial
     where proyecto_id = p_proyecto and creado > p_desde and origen = 'invitado' and evento <> 'eliminado'
  ), g as (
    select invitado_id,
           (array_agg(antes   order by creado))[1]      as antes,
           (array_agg(despues order by creado desc))[1] as despues,
           (array_agg(codigo  order by creado desc))[1] as codigo,
           (array_agg(nombre  order by creado desc))[1] as nombre,
           bool_or(evento = 'nuevo')                     as nuevo,
           max(creado)                                   as ultimo
      from h group by invitado_id
  )
  select jsonb_build_object(
    'kpis', public._kpis(p_proyecto),
    'cambios', coalesce((
      select jsonb_agg(jsonb_build_object('codigo', codigo, 'nombre', nombre, 'nuevo', nuevo,
                                          'antes', antes, 'despues', despues, 'ultimo', ultimo) order by ultimo desc)
        from g where nuevo or antes is distinct from despues), '[]'::jsonb))
$$;

-- -------------------------------------------------------------------------------------
-- 2. HTML DEL CORREO (estilos en línea)
-- -------------------------------------------------------------------------------------
create or replace function public._h(t text) returns text
language sql immutable as $$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$$;

create or replace function public._estado_txt(j jsonb) returns text
language sql immutable as $$
  select case j ->> 'asistencia'
    when 'si' then 'Asistirá · ' || coalesce(j ->> 'pases_confirmados', j ->> 'pases_asignados') || ' de '
                   || (j ->> 'pases_asignados') || case when (j ->> 'pases_asignados') = '1' then ' pase' else ' pases' end
    when 'no' then 'No asistirá'
    else 'Pendiente' end
$$;

create or replace function public._delta(p_k jsonb, p_prev jsonb, p_campo text) returns text
language sql immutable as $$
  select case
    when p_prev is null or p_prev ->> p_campo is null then ''
    when (p_k ->> p_campo)::int > (p_prev ->> p_campo)::int
      then ' <span style="font-size:13px;color:#7a7066">+' || ((p_k ->> p_campo)::int - (p_prev ->> p_campo)::int) || '</span>'
    when (p_k ->> p_campo)::int < (p_prev ->> p_campo)::int
      then ' <span style="font-size:13px;color:#7a7066">&minus;' || ((p_prev ->> p_campo)::int - (p_k ->> p_campo)::int) || '</span>'
    else '' end
$$;

create or replace function public._kpi_celda(p_titulo text, p_valor text, p_delta text, p_sub text, p_color text) returns text
language sql immutable as $$
  select '<td width="50%" style="padding:12px;background:#f7f3ee;border-radius:10px;vertical-align:top">'
      || '<div style="font-size:12px;color:#7a7066">' || p_titulo || '</div>'
      || '<div style="font-size:24px;font-weight:700;color:' || p_color || ';margin-top:2px">' || p_valor || p_delta || '</div>'
      || '<div style="font-size:11px;color:#9a8f85;margin-top:2px">' || p_sub || '</div></td>'
$$;

-- "Menú: Pescado · Alergias: maní" a partir de las preguntas del formulario
create or replace function public._respuestas_txt(p_form jsonb, p_resp jsonb) returns text
language sql immutable as $$
  select string_agg(public._h(q ->> 'etiqueta') || ': ' || public._h(
           case when jsonb_typeof(p_resp -> (q ->> 'id')) = 'array'
                then (select string_agg(x, ', ') from jsonb_array_elements_text(p_resp -> (q ->> 'id')) x)
                when q ->> 'tipo' = 'sino' then case p_resp ->> (q ->> 'id') when 'si' then 'Sí' else 'No' end
                else p_resp ->> (q ->> 'id') end), ' &middot; ')
    from jsonb_array_elements(coalesce(p_form -> 'preguntas', '[]')) q
   where coalesce(p_resp, '{}') ? (q ->> 'id')
$$;

create or replace function public._reporte_html(p_proyecto bigint, p_datos jsonb, p_prev jsonb, p_desde timestamptz, p_prueba boolean) returns text
language plpgsql stable security definer set search_path = public as $$
declare
  pr     public.proyectos;
  k      jsonb := p_datos -> 'kpis';
  n      int   := jsonb_array_length(p_datos -> 'cambios');
  e jsonb; a jsonb; d jsonb;
  filas  text := ''; titulo text; detalle text; extra text; tasa int; url_panel text;
begin
  select * into pr from public.proyectos where id = p_proyecto;
  url_panel := coalesce((select valor from public._ajustes where clave = 'url_panel'), '') || '?p=' || pr.slug;
  tasa := case when (k ->> 'invitados')::int > 0
               then round(100.0 * ((k ->> 'si')::int + (k ->> 'no')::int) / (k ->> 'invitados')::int) else 0 end;

  for e in select value from jsonb_array_elements(p_datos -> 'cambios') loop
    a := e -> 'antes';  if jsonb_typeof(a) = 'null' then a := null; end if;
    d := e -> 'despues';
    titulo := case
      when (e ->> 'nuevo')::boolean                                              then 'Se registró desde la invitación'
      when a ->> 'asistencia' is null and d ->> 'asistencia' is not null         then 'Nueva respuesta'
      when a ->> 'asistencia' is distinct from d ->> 'asistencia'                then 'Cambió su respuesta'
      when a ->> 'pases_confirmados' is distinct from d ->> 'pases_confirmados'  then 'Cambió sus pases'
      when a ->> 'mensaje' is distinct from d ->> 'mensaje'                      then 'Actualizó su mensaje'
      else 'Actualizó sus datos' end;
    detalle := public._estado_txt(d);
    if a is not null and a ->> 'asistencia' is not null and public._estado_txt(a) <> public._estado_txt(d) then
      detalle := detalle || ' <span style="color:#9a8f85">(antes: ' || public._estado_txt(a) || ')</span>';
    end if;
    if coalesce(d ->> 'mesa', '') <> '' and d ->> 'asistencia' = 'si' then detalle := detalle || ' · Mesa ' || public._h(d ->> 'mesa'); end if;
    if coalesce(d ->> 'acompanantes', '') <> '' then
      detalle := detalle || '<div style="margin-top:4px;font-size:13px;color:#7a7066">Acompañantes: ' || public._h(d ->> 'acompanantes') || '</div>';
    end if;
    extra := public._respuestas_txt(pr.formulario, d -> 'respuestas');
    if extra is not null then detalle := detalle || '<div style="margin-top:4px;font-size:13px;color:#7a7066">' || extra || '</div>'; end if;
    if coalesce(d ->> 'mensaje', '') <> '' and (a is null or a ->> 'mensaje' is distinct from d ->> 'mensaje') then
      detalle := detalle || '<div style="margin-top:6px;padding:8px 10px;background:#fbf6ea;border-radius:8px;font-style:italic;color:#4a4038">&ldquo;'
                         || public._h(d ->> 'mensaje') || '&rdquo;</div>';
    end if;
    filas := filas
      || '<tr><td style="padding:12px 0;border-top:1px solid #eee6dc;vertical-align:top">'
      || '<div style="font-weight:600;color:#2b2622;font-size:15px">' || public._h(e ->> 'nombre') || '</div>'
      || '<div style="font-size:12px;color:#9a8f85;margin-top:2px">' || titulo || ' &middot; ' || public._h(e ->> 'codigo') || ' &middot; '
      || to_char((e ->> 'ultimo')::timestamptz at time zone pr.zona_horaria, 'DD/MM HH24:MI') || '</div>'
      || '<div style="font-size:14px;color:#4a4038;margin-top:6px">' || detalle || '</div></td></tr>';
  end loop;
  if n = 0 then
    filas := '<tr><td style="padding:12px 0;border-top:1px solid #eee6dc;color:#9a8f85;font-size:14px">No hubo respuestas nuevas en este periodo.</td></tr>';
  end if;

  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>'
    || '<body style="margin:0;padding:0;background:#f1ece4;font-family:Helvetica,Arial,sans-serif">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1ece4"><tr><td align="center" style="padding:24px 12px">'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px"><tr><td style="padding:28px 24px">'
    || '<div style="font-size:11px;letter-spacing:3px;color:#b08d57;text-transform:uppercase">'
    || case when p_prueba then 'Reporte de prueba' else 'Reporte diario RSVP' end || '</div>'
    || '<h1 style="margin:6px 0 4px;font-family:Georgia,serif;font-weight:400;font-size:28px;color:#2b2622">' || public._h(pr.nombre) || '</h1>'
    || '<p style="margin:0 0 18px;color:#7a7066;font-size:13px">Cambios desde el '
    || to_char(p_desde at time zone pr.zona_horaria, 'DD/MM/YYYY HH24:MI') || ' hasta el '
    || to_char(now() at time zone pr.zona_horaria, 'DD/MM/YYYY HH24:MI') || '</p>'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="6" style="border-collapse:separate"><tr>'
    || public._kpi_celda('Asistirán', k ->> 'pases_si', public._delta(k, p_prev, 'pases_si'), 'pases &middot; ' || (k ->> 'si') || ' registros', '#3f7a46')
    || public._kpi_celda('No asistirán', k ->> 'no', public._delta(k, p_prev, 'no'), (k ->> 'pases_no') || ' pases liberados', '#b3402f')
    || '</tr><tr>'
    || public._kpi_celda('Pendientes', k ->> 'pendientes', public._delta(k, p_prev, 'pendientes'), (k ->> 'pases_pendientes') || ' pases por confirmar', '#a16207')
    || public._kpi_celda('Invitados', k ->> 'invitados', public._delta(k, p_prev, 'invitados'), (k ->> 'asignados') || ' pases asignados', '#2b2622')
    || '</tr></table>'
    || '<p style="margin:14px 0 0;font-size:13px;color:#7a7066">Tasa de respuesta: <b style="color:#2b2622">' || tasa || '%</b> &middot; '
    || (k ->> 'abrieron') || ' de ' || (k ->> 'invitados') || ' abrieron la invitación</p>'
    || '<h2 style="margin:24px 0 4px;font-size:16px;color:#2b2622">'
    || case when n = 0 then 'Sin cambios' when n = 1 then '1 invitado con cambios' else n || ' invitados con cambios' end || '</h2>'
    || '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' || filas || '</table>'
    || '<p style="margin:26px 0 0;text-align:center"><a href="' || public._h(url_panel)
    || '" style="display:inline-block;background:#b9966f;color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:600;font-size:14px">Abrir panel de invitados</a></p>'
    || '</td></tr></table>'
    || '<p style="max-width:600px;margin:16px auto 0;color:#9a8f85;font-size:11px;line-height:1.5">Recibes este correo porque figuras como destinatario del reporte de '
    || public._h(pr.nombre) || '. Solo se envía los días en que hubo respuestas nuevas. Puedes desactivarlo en Panel &rsaquo; Configuración.<br>Hecho con amor por Parte y Detalles</p>'
    || '</td></tr></table></body></html>';
end $$;

-- -------------------------------------------------------------------------------------
-- 3. ENVÍO (Resend vía pg_net) Y PROGRAMACIÓN
-- -------------------------------------------------------------------------------------
create or replace function public._reporte_destinatarios(p text) returns text[]
language sql immutable as $$
  select coalesce(array_agg(distinct lower(x)), '{}')
    from unnest(regexp_split_to_array(coalesce(p, ''), '[,;[:space:]]+')) x
   where x ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
$$;

-- p_prueba = true: se envía aunque no haya cambios y NO mueve la marca "desde"
create or replace function public._reporte_enviar(p_proyecto bigint, p_prueba boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  pr public.proyectos; dest text[]; v_api_key text; v_remitente text;
  desde timestamptz; datos jsonb; n int; asunto text; req bigint; hoy date;
begin
  select * into pr from public.proyectos where id = p_proyecto for update;
  if pr.id is null then return jsonb_build_object('ok', false, 'error', 'proyecto'); end if;
  hoy  := (now() at time zone pr.zona_horaria)::date;
  dest := public._reporte_destinatarios(pr.reporte_destinatarios);
  if cardinality(dest) = 0 then return jsonb_build_object('ok', false, 'error', 'sin_destinatarios'); end if;
  select s.decrypted_secret into v_api_key from vault.decrypted_secrets s where s.name = 'resend_api_key';
  if v_api_key is null then return jsonb_build_object('ok', false, 'error', 'sin_api_key'); end if;
  v_remitente := coalesce((select a.valor from public._ajustes a where a.clave = 'remitente'), 'Parte y Detalles <no-reply@parteydetalles.com>');

  desde := coalesce(pr.reporte_ultimo_envio, now() - interval '1 day');
  datos := public._reporte_datos(pr.id, desde);
  n     := jsonb_array_length(datos -> 'cambios');
  if n = 0 and not p_prueba then
    update public.proyectos set reporte_ultima_revision = hoy where id = pr.id;
    return jsonb_build_object('ok', true, 'enviado', false, 'motivo', 'sin_cambios');
  end if;

  asunto := case when p_prueba then '[Prueba] ' else '' end || 'RSVP ' || pr.nombre || ' · '
         || case when n = 0 then 'sin cambios' when n = 1 then '1 cambio' else n || ' cambios' end
         || ' · ' || to_char(now() at time zone pr.zona_horaria, 'DD/MM');
  select net.http_post(
           url     := 'https://api.resend.com/emails',
           body    := jsonb_build_object('from', v_remitente, 'to', to_jsonb(dest), 'subject', asunto,
                                         'html', public._reporte_html(pr.id, datos, pr.reporte_ultimos_kpis, desde, p_prueba)),
           headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_api_key),
           timeout_milliseconds := 15000)
    into req;

  update public.proyectos set
    reporte_ultima_revision  = case when p_prueba then reporte_ultima_revision else hoy end,
    reporte_ultimo_envio     = case when p_prueba then reporte_ultimo_envio else now() end,
    reporte_ultimos_kpis     = case when p_prueba then reporte_ultimos_kpis else datos -> 'kpis' end,
    reporte_ultimo_resultado = jsonb_build_object('request_id', req, 'fecha', now(), 'prueba', p_prueba,
                                                  'cambios', n, 'destinatarios', to_jsonb(dest))
  where id = pr.id;
  return jsonb_build_object('ok', true, 'enviado', true, 'request_id', req, 'cambios', n);
end $$;

-- Cada hora: revisa todos los proyectos con reporte activo; envía a su hora local, una vez por día.
create or replace function public._reporte_tick() returns void
language plpgsql volatile security definer set search_path = public as $$
declare pr record;
begin
  for pr in select id, zona_horaria, reporte_hora, reporte_ultima_revision from public.proyectos
             where reporte_activo and activo loop
    if extract(hour from now() at time zone pr.zona_horaria)::int <> pr.reporte_hora then continue; end if;
    if pr.reporte_ultima_revision is not distinct from (now() at time zone pr.zona_horaria)::date then continue; end if;
    begin
      perform public._reporte_enviar(pr.id, false);
    exception when others then
      raise warning 'Reporte del proyecto % falló: %', pr.id, sqlerrm;   -- un proyecto con error no detiene a los demás
    end;
  end loop;
end $$;

select cron.schedule('reporte-rsvp', '0 * * * *', 'select public._reporte_tick()');

-- -------------------------------------------------------------------------------------
-- 4. API DEL PANEL (novios del proyecto o admin)
-- -------------------------------------------------------------------------------------
create or replace function public.admin_reporte_probar(p_proyecto bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  return public._reporte_enviar(p_proyecto, true);
end $$;

create or replace function public.admin_reporte_vista_previa(p_proyecto bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pr public.proyectos; desde timestamptz; datos jsonb;
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  select * into pr from public.proyectos where id = p_proyecto;
  desde := coalesce(pr.reporte_ultimo_envio, now() - interval '1 day');
  datos := public._reporte_datos(pr.id, desde);
  return jsonb_build_object('ok', true, 'desde', desde, 'cambios', jsonb_array_length(datos -> 'cambios'),
                            'html', public._reporte_html(pr.id, datos, pr.reporte_ultimos_kpis, desde, false));
end $$;

create or replace function public.admin_reporte_estado(p_proyecto bigint) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pr public.proyectos; r record; resp jsonb := null;
begin
  if not public.puede(p_proyecto, array['novios']) then raise exception 'no_autorizado'; end if;
  select * into pr from public.proyectos where id = p_proyecto;
  if pr.reporte_ultimo_resultado ? 'request_id' then
    select status_code, error_msg, timed_out, left(content, 300) as content into r
      from net._http_response where id = (pr.reporte_ultimo_resultado ->> 'request_id')::bigint;
    if found then resp := jsonb_build_object('status', r.status_code, 'error', r.error_msg, 'timeout', r.timed_out, 'detalle', r.content); end if;
  end if;
  return jsonb_build_object('ok', true,
    'ultimo_envio', pr.reporte_ultimo_envio, 'ultima_revision', pr.reporte_ultima_revision,
    'resultado', pr.reporte_ultimo_resultado, 'respuesta', resp,
    'tiene_api_key', exists (select 1 from vault.secrets where name = 'resend_api_key'),
    'programado', exists (select 1 from cron.job where jobname = 'reporte-rsvp' and active));
end $$;

-- -------------------------------------------------------------------------------------
-- 5. PERMISOS
-- -------------------------------------------------------------------------------------
revoke execute on function
  public._kpis(bigint), public._reporte_datos(bigint, timestamptz), public._h(text), public._estado_txt(jsonb),
  public._delta(jsonb, jsonb, text), public._kpi_celda(text, text, text, text, text), public._respuestas_txt(jsonb, jsonb),
  public._reporte_html(bigint, jsonb, jsonb, timestamptz, boolean), public._reporte_destinatarios(text),
  public._reporte_enviar(bigint, boolean), public._reporte_tick(),
  public.admin_reporte_probar(bigint), public.admin_reporte_vista_previa(bigint), public.admin_reporte_estado(bigint)
  from public, anon, authenticated;
grant execute on function public.admin_reporte_probar(bigint), public.admin_reporte_vista_previa(bigint),
                          public.admin_reporte_estado(bigint) to authenticated;

-- Pruebas manuales (SQL Editor):
--   select public._reporte_enviar((select id from public.proyectos where slug = 'ignacioysuly'), true);
--   select * from net._http_response order by id desc limit 5;
