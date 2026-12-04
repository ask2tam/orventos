#!/usr/bin/env python3
"""verificar_rutas.py — Comprueba que todas las llamadas entre archivos del sitio apuntan a algo que existe.

Uso:    python v1_doc/_herramientas/verificar_rutas.py [carpeta_del_sitio]   (por defecto, la raíz del sitio: se localiza sola subiendo hasta una carpeta que contenga un motor)
Sin dependencias (solo Python 3). Úsalo SIEMPRE después de mover o renombrar archivos o carpetas, y antes de subir al hosting.

Qué revisa
  1. Etiquetas de cada .html: <script src>, <link href>, <img src>, <source src>, url(…) de los <style>; resueltas desde la carpeta de ese .html.
  2. Rutas escritas como texto dentro de los <script> de cada .html (p. ej. 'assets/sello.webp', 'sw-recepcion.js').
  3. El registro de rutas del motor (pyd-config.js › RUTAS): cada archivo debe existir dentro de la carpeta del motor.
  4. La lista PROPIOS de sw-recepcion.js (recepción sin señal) y fondos/catalogo.json (cada imagen y su miniatura).
  5. Orden de carga: pyd-config.js primero, boda-api.js antes de rsvp.js, qr.js antes de rsvp.js.
  6. Que una misma página no mezcle motores de carpetas distintas (p. ej. pyd-config de v1 con rsvp.js de v2).
  7. Huellas de estructuras antiguas (../assets/, /v3/, /v4/, «carril», RAIZ) y archivos sin ninguna llamada (informativo).
El «motor» es cualquier carpeta que contiene assets/pyd-config.js.
Código de salida: 0 = todo bien · 1 = hay referencias rotas u orden/mezcla incorrectos."""
import json, os, re, sys

def localizar_sitio(desde):
    """Raíz del sitio = la primera carpeta, subiendo desde `desde`, que contiene un motor (<vN>/assets/pyd-config.js).
    Así las herramientas funcionan estén donde estén (hoy en <raíz>/v1_doc/_herramientas/) sin escribir rutas a mano."""
    d = os.path.abspath(desde)
    for _ in range(6):
        if os.path.isdir(d) and any(os.path.isfile(os.path.join(d, n, 'assets', 'pyd-config.js')) for n in os.listdir(d)): return d
        d = os.path.dirname(d)
    return None


AQUI = os.path.dirname(os.path.abspath(__file__))
RAIZ = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else (localizar_sitio(AQUI) or os.path.abspath(os.path.join(AQUI, '..')))
IGNORAR_DIRS = {'_originales', 'node_modules', '.git'}
EXT_REF = r'(?:js|css|html|json|png|jpe?g|webp|svg|woff2?|ico|mp4|m4a|mp3)'
rotos, avisos, info = [], [], []


def archivos(ext):
    for d, ds, fs in os.walk(RAIZ):
        ds[:] = [x for x in ds if x not in IGNORAR_DIRS and not x.endswith('_originales')]
        for f in fs:
            if f.lower().endswith(ext): yield os.path.join(d, f)

def rel(p): return os.path.relpath(p, RAIZ).replace(os.sep, '/')
def leer(p):
    try: return open(p, encoding='utf8').read()
    except Exception: return ''
def linea(txt, pos): return txt.count('\n', 0, pos) + 1
def es_externa(u): return bool(re.match(r'^(?:[a-z]+:|//|#|data:|mailto:|javascript:)', u, re.I)) or '${' in u or '{{' in u
def limpia(u): return re.split(r'[?#]', u)[0]
def existe(base_dir, u):
    u = limpia(u)
    if not u: return True
    p = os.path.normpath(os.path.join(base_dir, u))
    return os.path.exists(p)

motores = sorted({os.path.dirname(os.path.dirname(p)) for p in archivos('pyd-config.js') if os.path.basename(os.path.dirname(p)) == 'assets'})
info.append('Motores encontrados: ' + (', '.join(rel(m) or '.' for m in motores) or 'NINGUNO (¿falta assets/pyd-config.js?)'))
if not motores: rotos.append('No existe ninguna carpeta del motor (assets/pyd-config.js).')

# ------------------------------------------------------------------ 1-2) cada .html
n_refs = 0
for h in sorted(archivos('.html')):
    txt = leer(h); base = os.path.dirname(h)
    sin_com = re.sub(r'<!--.*?-->', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), txt, flags=re.S)     # conserva los saltos de línea para ubicar errores
    refs = []                                                                                           # (posición, texto, tipo)
    for m in re.finditer(r'<(script|img|source|video|audio|iframe)\b[^>]*?\bsrc\s*=\s*["\']([^"\']+)["\']', sin_com, re.I): refs.append((m.start(2), m.group(2), m.group(1).lower()))
    for m in re.finditer(r'<link\b[^>]*?\bhref\s*=\s*["\']([^"\']+)["\']', sin_com, re.I):
        if not re.search(r'rel\s*=\s*["\'](?:preconnect|dns-prefetch)', m.group(0), re.I): refs.append((m.start(1), m.group(1), 'link'))
    for m in re.finditer(r'(?<![\w$.])url\(\s*["\']?([^"\')\s]+)["\']?\s*\)', sin_com):                            # url(…) de CSS (no «new URL(»)
        u = m.group(1)
        if re.search(r'\.' + EXT_REF + r'(?:[?#].*)?$', u, re.I): refs.append((m.start(1), u, 'css'))   # solo si apunta a un archivo (no url(#id) de SVG)
    for m in re.finditer(r'<script\b(?![^>]*\bsrc=)[^>]*>(.*?)</script>', sin_com, re.S | re.I):          # rutas escritas como texto en scripts
        cuerpo = m.group(1)
        cuerpo_sin = re.sub(r'/\*.*?\*/', lambda x: re.sub(r'[^\n]', ' ', x.group(0)), cuerpo, flags=re.S)
        cuerpo_sin = re.sub(r'(?m)(^|\s)//.*$', r'\1', cuerpo_sin)
        for s in re.finditer(r'''(?<![\w$.])(["'])((?:\.\./|\./|assets/|fondos/)[^"'\s]*|[\w\-./]+\.''' + EXT_REF + r''')\1''', cuerpo_sin):
            u = s.group(2)
            if '/' not in u and not re.search(r'\.js$', u): continue                                  # sin «/»: solo se revisa un .js suelto (el service worker); 'catalogo.json' se resuelve contra otra carpeta
            refs.append((m.start(1) + s.start(2), u, 'texto'))
    vistos = set()
    for pos, u, tipo in refs:
        if es_externa(u) or (u, pos) in vistos: continue
        vistos.add((u, pos)); n_refs += 1
        if not existe(base, u): rotos.append(f'{rel(h)}:{linea(txt, pos)}  [{tipo}]  {u}   → no existe {rel(os.path.normpath(os.path.join(base, limpia(u))))}')

    # ---- 5-6) orden de carga y mezcla de motores (solo etiquetas <script src> con nombre del motor)
    scripts = [(m.start(1), m.group(1)) for m in re.finditer(r'<script\b[^>]*?\bsrc\s*=\s*["\']([^"\']+)["\']', sin_com, re.I) if not es_externa(m.group(1))]
    nom = lambda u: os.path.basename(limpia(u))
    orden = [nom(u) for _, u in scripts]
    def antes(a, b):
        if a in orden and b in orden and orden.index(a) > orden.index(b): avisos.append(f'{rel(h)}: {a} debe cargarse ANTES que {b}')
    if 'pyd-config.js' in orden and orden.index('pyd-config.js') != min(orden.index(x) for x in orden if x in ('pyd-config.js', 'boda-api.js', 'rsvp.js', 'qr.js', 'buscar.js', 'telefono.js', 'panel-i18n.js')):
        avisos.append(f'{rel(h)}: pyd-config.js debe ser el PRIMER script del motor')
    antes('pyd-config.js', 'boda-api.js'); antes('boda-api.js', 'rsvp.js'); antes('qr.js', 'rsvp.js')
    carpetas = {os.path.normpath(os.path.join(base, os.path.dirname(limpia(u)))) for _, u in scripts
                if nom(u) in ('pyd-config.js', 'boda-api.js', 'rsvp.js', 'qr.js', 'buscar.js', 'telefono.js', 'panel-i18n.js', 'animacion.js', 'responsive.js') and os.path.dirname(limpia(u)).split('/')[-1:] == ['assets']
                and os.path.basename(os.path.dirname(os.path.normpath(os.path.join(base, limpia(u))))) == 'assets'}
    if carpetas:
        padres = {os.path.dirname(c) for c in carpetas}
        if len(padres) > 1: avisos.append(f'{rel(h)}: mezcla motores de carpetas distintas → ' + ', '.join(sorted(rel(p) or '.' for p in padres)))
info.append(f'Referencias revisadas en HTML: {n_refs}')

# ------------------------------------------------------------------ 3-4) por cada motor: registro RUTAS, service worker, catálogo de fondos
for m in motores:
    cfg = leer(os.path.join(m, 'assets', 'pyd-config.js'))
    bloque = re.search(r'P\.RUTAS\s*=\s*Object\.assign\(\{(.*?)\}\s*,\s*P\.RUTAS', cfg, re.S)
    if not bloque: avisos.append(f'{rel(m)}/assets/pyd-config.js: no encuentro el registro P.RUTAS')
    else:
        for k, v in re.findall(r'(\w+)\s*:\s*[\'"]([^\'"]+)[\'"]', bloque.group(1)):
            if not os.path.exists(os.path.join(m, v)): rotos.append(f'{rel(m)}/assets/pyd-config.js  P.RUTAS.{k} = «{v}» → no existe {rel(os.path.join(m, v))}')
        info.append(f'Registro P.RUTAS de {rel(m)}: {len(re.findall(r"(\w+)\s*:\s*[\'\"]", bloque.group(1)))} entradas verificadas')
    sw = os.path.join(m, 'sw-recepcion.js')
    if os.path.exists(sw):
        lista = re.search(r'PROPIOS\s*=\s*\[(.*?)\]', leer(sw), re.S)
        for u in re.findall(r'[\'"]([^\'"]+)[\'"]', lista.group(1) if lista else ''):
            if not os.path.exists(os.path.join(m, u)): rotos.append(f'{rel(sw)}  PROPIOS «{u}» → no existe {rel(os.path.join(m, u))}')
    cat = os.path.join(m, 'fondos', 'catalogo.json')
    if os.path.exists(cat):
        try:
            for im in json.load(open(cat, encoding='utf8')).get('imagenes', []):
                for f in (im['id'] + '.jpg', 'th_' + im['id'] + '.jpg'):
                    if not os.path.exists(os.path.join(m, 'fondos', f)): rotos.append(f'{rel(cat)}  «{im["id"]}» → falta {rel(os.path.join(m, "fondos", f))}')
        except Exception as e: rotos.append(f'{rel(cat)}: JSON inválido ({e})')

# ------------------------------------------------------------------ 7) huellas antiguas + archivos sin llamada
motor_nombres = {os.path.basename(m) for m in motores}
patrones = [(r'\.\./assets/', 'ruta antigua «../assets/»'), (r'(?<![\w.])/?v[34]/(?:assets|fondos|panel)', 'carpeta antigua v3/v4'), (r'\bcarril\b|CARRIL', 'texto «carril» (concepto retirado)'),
            (r'\bP(?:YD)?\.RAIZ\b', 'P.RAIZ (ahora P.BASE / P.SITIO)'), (r'VERSION_PANEL', 'VERSION_PANEL (ahora VERSION)')]
for p in list(archivos('.html')) + list(archivos('.js')) + list(archivos('.py')):
    if p.endswith('verificar_rutas.py'): continue
    t = leer(p)
    for rx, que in patrones:
        for mm in re.finditer(rx, t): avisos.append(f'{rel(p)}:{linea(t, mm.start())}  {que}')
todo = '\n'.join(leer(p) for ext in ('.html', '.js', '.py', '.sql') for p in archivos(ext))
for m in motores:
    for sub in ('assets',):
        for f in sorted(os.listdir(os.path.join(m, sub))):
            if f not in todo: info.append(f'sin ninguna llamada: {rel(os.path.join(m, sub, f))}')
for d in sorted(os.listdir(RAIZ)):
    a = os.path.join(RAIZ, d, 'assets')
    if os.path.isdir(a) and d not in motor_nombres and d not in IGNORAR_DIRS and not d.endswith('_originales'):
        n_sin = [f for f in sorted(os.listdir(a)) if f not in todo and not f.startswith('rsvp_')]
        if n_sin: info.append(f'{d}/assets: {len(n_sin)} archivo(s) que ningún .html/.js nombra (normal si solo los usa el export de Canva por nombre largo): ' + ', '.join(n_sin[:6]) + ('…' if len(n_sin) > 6 else ''))

# ------------------------------------------------------------------ informe
print('VERIFICACIÓN DE RUTAS  ·  ' + RAIZ)
for i in info: print('  ·', i)
if avisos:
    print(f'\n⚠ {len(avisos)} aviso(s):')
    for a in avisos: print('  ⚠', a)
if rotos:
    print(f'\n✗ {len(rotos)} referencia(s) ROTA(S):')
    for r in rotos: print('  ✗', r)
    sys.exit(1)
print('\n✓ Todas las referencias existen.' + ('' if not avisos else ' (revisa los avisos)'))
sys.exit(1 if avisos and any(('ANTES' in a or 'mezcla' in a or 'PRIMER' in a) for a in avisos) else 0)
