-- =====================================================================================
-- 00_reiniciar.sql · BORRA TODO lo de Parte y Detalles en este proyecto de Supabase
-- (eventos, invitados, accesos, historial, funciones y tarea programada).
-- Úsalo solo si reutilizas un proyecto ya instalado. Después ejecuta 01 y 02.
-- No borra: usuarios de Authentication, secretos de Vault ni la Edge Function.
-- =====================================================================================

do $$ begin perform cron.unschedule('reporte-rsvp'); exception when others then null; end $$;
do $$ begin alter publication supabase_realtime drop table public.invitados; exception when others then null; end $$;

drop table if exists public.enlaces_alta, public.historial, public.invitados, public.miembros, public._proyecto_secreto,
                     public.proyectos, public._ajustes cascade;

do $$
declare f record;
begin
  for f in
    select p.oid::regprocedure as firma
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in (
    '_codigo_de',
    '_consulta',
    '_dist',
    '_etiquetas',
    '_fon',
    '_palabras',
    '_puntaje',
    'admin_respaldo',
    '_codigo_unico',
    '_delta',
    '_email',
    '_entero',
    '_estado_rsvp',
    '_estado_txt',
    '_falta_obligatoria',
    '_h',
    '_invitados_antes',
    '_invitados_historial',
    '_kpi_celda',
    '_kpis',
    '_limpiar_codigo',
    '_limpiar_respuestas',
    '_proyecto',
    '_proyecto_publico',
    '_proyectos_antes',
    '_proyectos_despues',
    '_publico',
    '_reporte_datos',
    '_reporte_destinatarios',
    '_reporte_enviar',
    '_reporte_html',
    '_reporte_tick',
    '_respuestas_txt',
    'admin_borrar_todo',
    'admin_borrar_enlace',
    'admin_crear_enlace',
    'admin_enlaces',
    'alta_info',
    'canjear_alta',
    'admin_importar',
    'admin_reporte_estado',
    'admin_reporte_probar',
    'admin_reporte_vista_previa',
    'es_admin',
    'mi_perfil',
    'mis_proyectos',
    'normalizar',
    'puede',
    'rsvp_buscar',
    'rsvp_guardar',
    'rsvp_obtener',
    'rsvp_publico',
    'staff_ingreso',
    'staff_lista')
  loop
    execute 'drop function if exists ' || f.firma || ' cascade';
  end loop;
end $$;
