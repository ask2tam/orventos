#!/usr/bin/env python3
"""respaldo_csv.py — Respaldos en CSV de TODOS los eventos (herramienta interna del administrador; no se sube al hosting).

Tres usos:

  1) Descargar de Supabase (todos los eventos, o algunos):
       SUPABASE_URL=https://xxxx.supabase.co  SUPABASE_SERVICE_KEY=eyJ…(service_role)  python respaldo_csv.py descargar [slug …]
     · La llave service_role NO es la del sitio (pyd-config.js usa la publicable): está en Supabase › Project Settings › API Keys.
       Es secreta: no la guardes en el repositorio ni la pegues en el sitio. Puedes ponerla en un archivo .env junto a este script
       (líneas CLAVE=valor; .env está pensado para quedarse solo en tu computadora).
     · Descarga proyectos, invitados, historial, miembros y enlaces de registro (paginado de 1000 en 1000).

  2) Convertir respaldos que ya tienes (sin conexión):
       python respaldo_csv.py convertir archivo.xlsx [otro.xlsx | respaldo.json …]
     · .xlsx = el respaldo que exporta el panel (hoja «Respaldo» + hoja «Evento»).
     · .json = el respaldo de admin_respaldo (panel › Configuración › General › Respaldo, o el SQL Editor).

  3) Ver el estado de cada evento en una tabla (sobre lo descargado o convertido):
       python respaldo_csv.py resumen [carpeta]          (por defecto la carpeta más reciente de _backups/)

Salida:  v1_doc/_backups/AAAAMMDD-HHMM/
           resumen.csv                       una fila por evento (invitados, pases, respuestas, aperturas, WhatsApp, mensajes…)
           <slug>/invitados.csv              una fila por invitado (todas las columnas; respuestas en JSON)
           <slug>/historial.csv              cambios (solo si se descargó de Supabase o vino en el .json)
           <slug>/proyecto.json              configuración del evento (formulario, tarjeta, idioma, etc.)
           miembros.csv · enlaces_alta.csv   accesos (solo en «descargar» o en un .json completo)
CSV en UTF-8 con BOM y separador «,» (Excel lo abre con tildes y emojis bien). Las fechas van en ISO 8601 (UTC).
Sin dependencias para «descargar» y «resumen»; «convertir» de .xlsx necesita openpyxl (pip install openpyxl).
"""
import csv, datetime as dt, glob, json, os, sys, urllib.request, urllib.error

AQUI = os.path.dirname(os.path.abspath(__file__))
BACKUPS = os.path.join(os.path.dirname(AQUI), '_backups')
COLS_INV = ['codigo', 'nombre', 'tratamiento', 'categoria', 'asistencia', 'pases_asignados', 'pases_confirmados', 'acompanantes', 'respuestas', 'mensaje',
            'respuesta_novios', 'mesa', 'telefono', 'fecha_registro', 'primera_vista', 'ultima_vista', 'vistas', 'primera_respuesta', 'ultima_modificacion',
            'ediciones', 'whatsapp_enviado', 'ingreso_pases', 'ingreso_fecha', 'ingreso_marca', 'origen', 'id', 'actualizado']
COLS_HIS = ['id', 'invitado_id', 'codigo', 'nombre', 'evento', 'origen', 'usuario', 'creado', 'antes', 'despues']


def cargar_env():
    p = os.path.join(AQUI, '.env')
    if os.path.exists(p):
        for l in open(p, encoding='utf8'):
            if '=' in l and not l.strip().startswith('#'):
                k, v = l.strip().split('=', 1); os.environ.setdefault(k.strip(), v.strip().strip('"\''))


def carpeta_nueva():
    d = os.path.join(BACKUPS, dt.datetime.now().strftime('%Y%m%d-%H%M')); os.makedirs(d, exist_ok=True); return d


def celda(v):
    if v is None: return ''
    if isinstance(v, (dict, list)): return json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, (dt.datetime, dt.date)): return v.isoformat()
    return v


def escribir_csv(ruta, filas, columnas=None):
    columnas = columnas or sorted({k for f in filas for k in f})
    extra = [k for k in sorted({k for f in filas for k in f}) if k not in columnas]   # columnas nuevas de versiones futuras: no se pierden
    with open(ruta, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(columnas + extra)
        for r in filas: w.writerow([celda(r.get(k)) for k in columnas + extra])


def guardar_evento(base, proyecto, invitados, historial=None):
    slug = proyecto.get('slug') or 'evento'
    d = os.path.join(base, slug); os.makedirs(d, exist_ok=True)
    escribir_csv(os.path.join(d, 'invitados.csv'), invitados, COLS_INV)
    if historial is not None: escribir_csv(os.path.join(d, 'historial.csv'), historial, COLS_HIS)
    json.dump(proyecto, open(os.path.join(d, 'proyecto.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1, default=str)
    return slug


# ------------------------------------------------------------------ resumen (lo mismo que muestra el panel, por evento)
def fecha(v):
    if not v or str(v) in ('0', ''): return None
    try: return dt.datetime.fromisoformat(str(v).replace('Z', '+00:00'))
    except ValueError: return None


def ent(v):
    try: return int(float(v))
    except (TypeError, ValueError): return 0


def resumen_evento(slug, nombre, I):
    si = [i for i in I if i.get('asistencia') == 'si']; no = [i for i in I if i.get('asistencia') == 'no']; pen = [i for i in I if i.get('asistencia') not in ('si', 'no')]
    abrio = lambda i: ent(i.get('vistas')) > 0 or fecha(i.get('primera_respuesta')) or i.get('asistencia') in ('si', 'no')
    regs = sorted(f for f in (fecha(i.get('fecha_registro')) for i in I) if f)
    resp = sorted(f for f in (fecha(i.get('ultima_modificacion')) for i in I) if f)
    return {
        'evento': slug, 'nombre': nombre, 'invitados': len(I), 'pases_asignados': sum(ent(i.get('pases_asignados')) for i in I),
        'asistiran': len(si), 'pases_confirmados': sum(ent(i.get('pases_confirmados')) or ent(i.get('pases_asignados')) for i in si),
        'no_asistiran': len(no), 'pases_liberados': sum(ent(i.get('pases_asignados')) for i in no) + sum(max(0, ent(i.get('pases_asignados')) - ent(i.get('pases_confirmados'))) for i in si),
        'pendientes': len(pen), 'tasa_respuesta_%': round(100 * (len(si) + len(no)) / len(I)) if I else 0,
        'abrieron': sum(1 for i in I if abrio(i)), 'no_abrieron': sum(1 for i in I if not abrio(i)), 'vistas': sum(ent(i.get('vistas')) for i in I),
        'whatsapp_enviados': sum(1 for i in I if fecha(i.get('whatsapp_enviado'))), 'con_telefono': sum(1 for i in I if str(i.get('telefono') or '').strip()),
        'mensajes': sum(1 for i in I if str(i.get('mensaje') or '').strip()), 'cambiaron_de_respuesta_aprox': sum(1 for i in I if ent(i.get('ediciones')) > 1 and i.get('asistencia')),
        'se_registraron_solos': sum(1 for i in I if i.get('origen') == 'invitacion'), 'ingresaron_pases': sum(ent(i.get('ingreso_pases')) for i in I),
        'primer_registro': regs[0].isoformat() if regs else '', 'ultima_respuesta': resp[-1].isoformat() if resp else ''}


def escribir_resumen(base, eventos):
    filas = [resumen_evento(*e) for e in eventos]
    escribir_csv(os.path.join(base, 'resumen.csv'), filas, list(filas[0].keys()) if filas else None)
    cab = ['evento', 'invitados', 'asistiran', 'no_asistiran', 'pendientes', 'tasa_respuesta_%', 'abrieron', 'whatsapp_enviados', 'mensajes']
    print('\n' + ' '.join('%-16s' % c[:16] for c in cab))
    for f in filas: print(' '.join('%-16s' % str(f[c])[:16] for c in cab))


# ------------------------------------------------------------------ 1) descargar de Supabase
def api(url, clave, ruta, desde=0, hasta=999):
    req = urllib.request.Request(url.rstrip('/') + '/rest/v1/' + ruta, headers={'apikey': clave, 'Authorization': 'Bearer ' + clave,
                                 'Range-Unit': 'items', 'Range': '%d-%d' % (desde, hasta), 'Accept': 'application/json'})
    with urllib.request.urlopen(req, timeout=60) as r: return json.loads(r.read().decode('utf8'))


def todo(url, clave, ruta):
    filas, k = [], 0
    while True:
        lote = api(url, clave, ruta, k, k + 999); filas += lote
        if len(lote) < 1000: return filas
        k += 1000


def descargar(slugs):
    cargar_env()
    url, clave = os.environ.get('SUPABASE_URL'), os.environ.get('SUPABASE_SERVICE_KEY')
    if not url or not clave: sys.exit('Faltan SUPABASE_URL y SUPABASE_SERVICE_KEY (variables de entorno o archivo .env junto al script).')
    try:
        P = todo(url, clave, 'proyectos?select=*&order=id')
    except urllib.error.HTTPError as e:
        sys.exit('Supabase respondió %s: %s · ¿es la llave service_role?' % (e.code, e.read()[:200]))
    if slugs: P = [p for p in P if p['slug'] in slugs]
    base = carpeta_nueva(); eventos = []
    for p in P:
        I = todo(url, clave, 'invitados?select=*&proyecto_id=eq.%d&order=id' % p['id'])
        H = todo(url, clave, 'historial?select=*&proyecto_id=eq.%d&order=id' % p['id'])
        guardar_evento(base, p, I, H); eventos.append((p['slug'], p['nombre'], I))
        print('✓ %-18s %4d invitados · %5d cambios en el historial' % (p['slug'], len(I), len(H)))
    if not slugs:
        escribir_csv(os.path.join(base, 'miembros.csv'), todo(url, clave, 'miembros?select=*&order=id'))
        escribir_csv(os.path.join(base, 'enlaces_alta.csv'), todo(url, clave, 'enlaces_alta?select=*'))
    escribir_resumen(base, eventos); print('\nRespaldo en', base)


# ------------------------------------------------------------------ 2) convertir respaldos existentes
def leer_xlsx(ruta):
    import openpyxl
    wb = openpyxl.load_workbook(ruta, read_only=True, data_only=True)
    if 'Respaldo' not in wb.sheetnames: raise ValueError('no tiene la hoja «Respaldo» (¿es un respaldo exportado desde el panel?)')
    filas = list(wb['Respaldo'].iter_rows(values_only=True)); cab = [str(c) for c in filas[0]]
    meta = {str(r[0]): r[1] for r in wb['Evento'].iter_rows(values_only=True) if r and r[0]} if 'Evento' in wb.sheetnames else {}
    I = []
    for r in filas[1:]:
        if not any(v not in (None, '') for v in r): continue
        d = dict(zip(cab, r))
        for k in ('respuestas',):
            if isinstance(d.get(k), str) and d[k].startswith('{'): d[k] = json.loads(d[k])
        for k in list(d):
            if str(d[k]) == '0' and k in ('primera_vista', 'ultima_vista', 'primera_respuesta', 'ultima_modificacion', 'whatsapp_enviado', 'ingreso_fecha', 'ingreso_marca'): d[k] = None
        I.append(d)
    proyecto = {'slug': meta.get('evento_slug') or os.path.basename(ruta).split('_')[1], 'nombre': meta.get('evento_nombre', ''),
                '_fuente': os.path.basename(ruta), '_exportado': meta.get('exportado'), '_panel': meta.get('panel')}
    return [(proyecto, I, None)], None


def leer_json(ruta):
    j = json.load(open(ruta, encoding='utf8'))
    if j.get('formato') != 'parteydetalles-respaldo': raise ValueError('no es un respaldo de admin_respaldo')
    out = []
    for p in j.get('proyectos') or []:
        out.append((p, [i for i in j.get('invitados') or [] if i.get('proyecto_id') == p['id']], [h for h in j.get('historial') or [] if h.get('proyecto_id') == p['id']]))
    return out, j


def convertir(archivos):
    if not archivos: sys.exit('Indica uno o más archivos .xlsx (respaldo del panel) o .json (admin_respaldo).')
    base = carpeta_nueva(); eventos = []
    for a in archivos:
        try:
            datos, j = (leer_json if a.lower().endswith('.json') else leer_xlsx)(a)
        except Exception as e:
            print('✗ %s: %s' % (os.path.basename(a), e)); continue
        for p, I, H in datos:
            slug = guardar_evento(base, p, I, H); eventos.append((slug, p.get('nombre', ''), I))
            print('✓ %-18s %4d invitados  ← %s' % (slug, len(I), os.path.basename(a)))
        if j and j.get('miembros'): escribir_csv(os.path.join(base, 'miembros.csv'), j['miembros'])
        if j and j.get('enlaces_alta'): escribir_csv(os.path.join(base, 'enlaces_alta.csv'), j['enlaces_alta'])
    if eventos: escribir_resumen(base, eventos); print('\nCSV en', base)


# ------------------------------------------------------------------ 3) resumen de una carpeta
def resumen(carpeta):
    carpeta = carpeta or max((d for d in glob.glob(os.path.join(BACKUPS, '*-*')) if os.path.isdir(d)), default=None)
    if not carpeta: sys.exit('No hay respaldos en ' + BACKUPS)
    eventos = []
    for d in sorted(glob.glob(os.path.join(carpeta, '*', 'invitados.csv'))):
        I = list(csv.DictReader(open(d, encoding='utf-8-sig')))
        p = json.load(open(os.path.join(os.path.dirname(d), 'proyecto.json'), encoding='utf8'))
        eventos.append((p.get('slug'), p.get('nombre', ''), I))
    escribir_resumen(carpeta, eventos)


if __name__ == '__main__':
    orden = sys.argv[1] if len(sys.argv) > 1 else ''
    if orden == 'descargar': descargar(sys.argv[2:])
    elif orden == 'convertir': convertir(sys.argv[2:])
    elif orden == 'resumen': resumen(sys.argv[2] if len(sys.argv) > 2 else None)
    else: print(__doc__)
