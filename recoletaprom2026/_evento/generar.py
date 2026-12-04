"""generar.py — recoletaprom2026 · arma los archivos del evento a partir de:
     evento.json                    configuración del panel (fechas, textos, preguntas, colores, plano de mesas)
     alumnos_recoletaprom2026.xlsx  lista de alumnos (hoja «Invitados», la misma que se importa en el panel)
   y genera:
     configurar_evento.sql          alternativa por SQL Editor: crea/actualiza el evento (no toca alumnos ni respuestas)
     simulador.html                 configurar, cargar alumnos, simular respuestas/elección de sitios/llegadas y resetear (con botones)
   Uso:  python generar.py   (requiere openpyxl)"""
import json, os, re
import openpyxl
AQUI = os.path.dirname(os.path.abspath(__file__))
ev = json.load(open(os.path.join(AQUI, 'evento.json'), encoding='utf8'))
ws = openpyxl.load_workbook(os.path.join(AQUI, 'alumnos_recoletaprom2026.xlsx'))['Invitados']
alumnos = [{'nombre': r[0], 'categoria': r[5]} for r in ws.iter_rows(min_row=2, values_only=True) if r[0]]

# ---------- configurar_evento.sql
def lit(v): return '$j$' + json.dumps(v, ensure_ascii=False) + '$j$::jsonb'
def txt(v): return "$t$" + str(v) + "$t$"
sql = f"""-- recoletaprom2026 · configuración del evento (generado por _evento/generar.py desde evento.json)
-- Supabase › SQL Editor › Run. Crea el evento si no existe; si existe, actualiza su configuración SIN tocar alumnos, respuestas
-- ni los sitios ya elegidos (el plano solo se escribe si el evento todavía no tiene uno). Requiere 01_esquema.sql v1.3.4.
begin;
insert into public.proyectos (slug, nombre, activo, fecha_limite, permitir_nuevos, pases_max, idioma, credito, pais_tel, mensaje_whatsapp, formulario, tarjeta)
values ({txt(ev['slug'])}, {txt(ev['nombre'])}, {str(ev['activo']).lower()}, {txt(ev['fecha_limite'])}::timestamptz, {str(ev['permitir_nuevos']).lower()},
        {ev['pases_max']}, {txt(ev['idioma'])}, {txt(ev['credito'])}, {txt(ev['pais_tel'])}, {txt(ev['mensaje_whatsapp'])},
        {lit(ev['formulario'])}, {lit(ev['tarjeta'])})
on conflict (slug) do update set
  nombre = excluded.nombre, activo = excluded.activo, fecha_limite = excluded.fecha_limite, permitir_nuevos = excluded.permitir_nuevos,
  pases_max = excluded.pases_max, idioma = excluded.idioma, credito = excluded.credito, pais_tel = excluded.pais_tel,
  mensaje_whatsapp = excluded.mensaje_whatsapp, formulario = excluded.formulario,
  tarjeta = excluded.tarjeta || case when jsonb_typeof(public.proyectos.tarjeta -> 'mesas' -> 'mesas') = 'array'
                                     then jsonb_build_object('mesas', public.proyectos.tarjeta -> 'mesas') else '{{}}'::jsonb end;
do $$ begin   -- destinatarios del reporte diario (columna de 02_reporte_diario.sql)
  update public.proyectos set reporte_destinatarios = {txt(ev['reporte_destinatarios'])} where slug = {txt(ev['slug'])};
exception when undefined_column then raise notice 'Ejecuta 02_reporte_diario.sql para guardar los destinatarios del reporte';
end $$;
commit;
select slug, nombre, fecha_limite, formulario ->> 'elegir_mesa' as elegir_mesa, jsonb_array_length(tarjeta -> 'mesas' -> 'mesas') as mesas
  from public.proyectos where slug = {txt(ev['slug'])};
"""
open(os.path.join(AQUI, 'configurar_evento.sql'), 'w', encoding='utf8').write(sql)

# ---------- simulador.html
cfg_js = ''
for ruta in [os.path.join(AQUI, '..', '..', 'v1', 'assets', 'pyd-config.js')]:
    if os.path.exists(ruta): cfg_js = open(ruta, encoding='utf8').read()
k = lambda n: (re.search(n + r":\s*'([^']+)'", cfg_js) or [None, ''])[1]
h = open(os.path.join(AQUI, 'simulador_plantilla.html'), encoding='utf8').read()
j = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
h = h.replace('/*__EVENTO__*/null', j(ev), 1).replace('/*__ALUMNOS__*/[]', j(alumnos), 1)
h = h.replace("/*__CFG__*/{ url: '', anon: '' }", j({'url': k('SUPABASE_URL'), 'anon': k('SUPABASE_ANON')}), 1)
open(os.path.join(AQUI, 'simulador.html'), 'w', encoding='utf8').write(h)
print(f'→ configurar_evento.sql · simulador.html ({len(alumnos)} alumnos, {len(ev["tarjeta"]["mesas"]["mesas"])} mesas)')
