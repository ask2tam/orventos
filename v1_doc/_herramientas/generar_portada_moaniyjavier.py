#!/usr/bin/env python3
"""generar_portada_moaniyjavier.py — Piezas de la portada de moaniyjavier (sobre de DOBLE PUERTA) a partir de los PNG de Canva (portada.html).
Sirve de plantilla para cualquier sobre «tipo puerta» (dos hojas que se abren hacia los lados).

Uso:  pip install numpy pillow scipy
      python generar_portada_moaniyjavier.py <carpeta_originales> <carpeta_assets_del_evento> [pieza ...]
      piezas: fondo titulo sobre tarjeta sello adorno (sin nombres = todas). Las fuentes pueden ser .png originales o las ya optimizadas
      (.webp/.jpg con el mismo nombre): se toma la que exista.
<carpeta_originales> debe tener los PNG ORIGINALES de la portada de Canva (antes de optimizar_assets.py):
  0e7e0a06b9007b1fa935400ae530da47.png  papel (fondo; en Canva va al 24 % sobre rgb(247,228,227))
  5ff6e80398c3b6410fba85437ea642d2.png  título «MOANI & JAVIER»
  1e02814d50ed9707c85189f044bd504d.png  sobre cerrado de doble puerta (582 × 800)
  f2d0d95403fa20f692b0ef28cdfc52bc.png  sello de lacre
  23ba30243acc079bf12701910a619fac.png  hoja de adornos florales de la invitación (de ahí sale el adorno de la tarjeta)

Salida (en assets/ del evento):
  portada_fondo.jpg        papel ya compuesto como en Canva (24 % sobre el rosa): el «filtro» del fondo queda horneado (1600 × 1600)
  portada_titulo.webp      título con transparencia
  puerta_izq.webp          puerta izquierda (cara exterior) · columnas 0…292 del sobre
  puerta_der.webp          puerta derecha (cara exterior)  · columnas 292…582
  puerta_izq_dentro.webp   cara interior de cada puerta (papel liso, más claro, con sombra junto a la bisagra).
  puerta_der_dentro.webp   Se dibuja «como se ve» con la puerta abierta: el CSS la refleja (scaleX(-1)) para anular el espejo del giro.
  sobre_base.webp          interior del sobre (panel de atrás), con sombra interna
  tarjeta.webp             tarjeta marfil con doble filete terracota (la que aparece al abrir)
  tarjeta_adorno.webp      tulipanes con hojas de palma (adorno de la tarjeta), recortado de la hoja de adornos
  sello.webp               sello recortado a su contenido
Marco de las piezas del sobre: el PNG de Canva (582 × 800) recortado a lo OPACO en horizontal (x 5…580 → 575 × 800), costura en x = 287.
Así la bisagra de cada puerta coincide exactamente con el borde del cuerpo (antes los 5 px semitransparentes del borde izquierdo y el 1,5 px
del derecho dejaban una rendija entre la puerta abierta y el sobre). index.html usa estas medidas (.env aspect-ratio 575 / 800, puertas al 50 %).
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

ORIG, DEST = sys.argv[1], sys.argv[2]
SEAM = 292
ROSA = np.array([247, 228, 227], np.float32)
TERRACOTA = np.array([178, 100, 78], np.float32)


SOLO = set(sys.argv[3:])
quiere = lambda n: not SOLO or n in SOLO
X0, X1 = 5, 580                                                        # columnas opacas del sobre de Canva (bordes semitransparentes fuera)


def ruta(n):
    """El archivo de Canva por su nombre, con la extensión que exista (png original o webp/jpg ya optimizado)."""
    base = os.path.splitext(n)[0]
    for e in ('.png', '.webp', '.jpg', '.jpeg'):
        if os.path.exists(os.path.join(ORIG, base + e)): return os.path.join(ORIG, base + e)
    raise SystemExit('Falta ' + os.path.join(ORIG, n))


def abrir(n):
    return np.asarray(Image.open(ruta(n)).convert('RGBA'), np.float32)


def guardar(rgba, nombre, q=90, sin_perdida=False):
    im = Image.fromarray(np.clip(rgba + .5, 0, 255).astype(np.uint8), 'RGBA')
    ruta = os.path.join(DEST, nombre)
    im.save(ruta, 'WEBP', quality=q, method=6, alpha_quality=100, lossless=sin_perdida)
    print('→ %-24s %4d × %-4d %4d KB' % (nombre, im.width, im.height, os.path.getsize(ruta) // 1024))


# ------------------------------------------------------------------ fondo: papel al 24 % sobre el rosa (como en Canva)
tex = np.asarray(Image.open(ruta('0e7e0a06b9007b1fa935400ae530da47.png')).convert('RGB'), np.float32)   # 1600 × 1600: en Canva se ve al 240 % del ancho del lienzo
if quiere('fondo'):
    fondo = tex * .24 + ROSA * .76
    Image.fromarray(np.clip(fondo + .5, 0, 255).astype(np.uint8)).save(os.path.join(DEST, 'portada_fondo.jpg'), 'JPEG', quality=80, optimize=True, progressive=True)
    print('→ portada_fondo.jpg       1600 × 1600', os.path.getsize(os.path.join(DEST, 'portada_fondo.jpg')) // 1024, 'KB')
tex = tex[200:1400, 200:1400]
grano_papel = tex.mean(-1) - gaussian_filter(tex.mean(-1), 4)          # relieve del papel (alta frecuencia) para las piezas lisas

# ------------------------------------------------------------------ título
if quiere('titulo'):
    t = Image.open(ruta('5ff6e80398c3b6410fba85437ea642d2.png')).convert('RGBA')
    t.save(os.path.join(DEST, 'portada_titulo.webp'), 'WEBP', lossless=True, method=6)
    print('→ portada_titulo.webp    ', t.size, os.path.getsize(os.path.join(DEST, 'portada_titulo.webp')) // 1024, 'KB')

# ------------------------------------------------------------------ sobre
env = abrir('1e02814d50ed9707c85189f044bd504d.png')[:, X0:X1].copy()
SEAM -= X0
H, W = env.shape[:2]


def bisagra_solida(p, lado, n=3):
    """Las n columnas del borde de la bisagra quedan opacas (copian la columna siguiente): sin rendija al abrir."""
    p = p.copy()
    if lado == 'izq': p[:, :n] = p[:, n:n + 1]
    else: p[:, -n:] = p[:, -n - 1:-n]
    return p


env = bisagra_solida(bisagra_solida(env, 'izq'), 'der')
izq, der = env[:, :SEAM].copy(), env[:, SEAM:].copy()
if quiere('sobre'):
    guardar(izq, 'puerta_izq.webp', 88)
    guardar(der, 'puerta_der.webp', 88)

verde = np.median(env[200:600, 40:260, :3].reshape(-1, 3), axis=0)          # color del papel de las puertas
grano = grano_papel[:H, :W] if grano_papel.shape[0] >= H else np.resize(grano_papel, (H, W))


def papel_liso(h, w, base, k=.55, x0=0):
    g = grano[:h, x0:x0 + w]
    return base[None, None, :] + g[..., None] * k


def cara_interior(frente, lado):
    """lado = 'izq' | 'der'. Abierta, la cara interior se ve reflejada: la bisagra queda del lado opuesto."""
    h, w = frente.shape[:2]
    a = frente[..., 3][:, ::-1]                                       # contorno reflejado (esquinas redondeadas del borde exterior)
    base = verde * 1.07 + 6                                           # el interior recibe más luz: algo más claro
    rgb = papel_liso(h, w, base, .16, 0 if lado == 'izq' else SEAM)
    xs = np.arange(w, dtype=np.float32)[None, :]
    bis = (w - 1 - xs) if lado == 'izq' else xs                        # distancia a la bisagra
    rgb *= (1 - .16 * np.exp(-bis / 26))[..., None]                   # pliegue en sombra junto a la bisagra
    rgb *= (1 - .05 * np.exp(-(np.minimum(np.arange(h)[:, None], h - 1 - np.arange(h)[:, None])) / 18.))[..., None]
    return np.dstack([rgb, a])


if quiere('sobre'):
    guardar(cara_interior(izq, 'izq'), 'puerta_izq_dentro.webp', 86)
    guardar(cara_interior(der, 'der'), 'puerta_der_dentro.webp', 86)

# Interior del sobre (panel de atrás): papel liso, más oscuro, con sombra interna en los bordes
base = papel_liso(H, W, verde * .86, .14)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
borde = np.minimum.reduce([xx, W - 1 - xx, yy, H - 1 - yy])
base *= (1 - .18 * np.exp(-borde / 22))[..., None]
if quiere('sobre'): guardar(np.dstack([base, env[..., 3]]), 'sobre_base.webp', 86)

# ------------------------------------------------------------------ tarjeta marfil (proporción 0.73) con doble filete terracota
CW, CH = 880, 1206
tx = np.asarray(Image.open(ruta('0e7e0a06b9007b1fa935400ae530da47.png')).convert('RGB').crop((0, 0, 1167, 1600)).resize((CW, CH), Image.LANCZOS), np.float32)
marfil = np.array([252, 247, 240], np.float32)
g = tx.mean(-1); g = (g - g.mean()) / (g.std() + 1e-6)
card = marfil[None, None, :] * (1 + .012 * g)[..., None]
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
card *= (1 - .035 * ((np.hypot((xx / CW - .5) / .7, (yy / CH - .5) / .7)) ** 2))[..., None]   # viñeta suave
S = 3
lin = Image.new('L', (CW * S, CH * S), 0); d = ImageDraw.Draw(lin)
for ins, w in ((34, 2.4), (46, 1.1)):
    d.rounded_rectangle([ins * S, ins * S, (CW - ins) * S, (CH - ins) * S], radius=10 * S, outline=255, width=int(w * S))
lin = np.asarray(lin.resize((CW, CH), Image.LANCZOS), np.float32)[..., None] / 255 * .7
card = card * (1 - lin) + TERRACOTA[None, None, :] * lin
m = Image.new('L', (CW * S, CH * S), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, CW * S - 1, CH * S - 1], radius=14 * S, fill=255)
a = np.asarray(m.resize((CW, CH), Image.LANCZOS), np.float32)
if quiere('tarjeta'): guardar(np.dstack([card, a]), 'tarjeta.webp', 88)

# ------------------------------------------------------------------ sello
if quiere('sello'):
    s = Image.open(ruta('f2d0d95403fa20f692b0ef28cdfc52bc.png')).convert('RGBA')
    s = s.crop(s.getbbox()); s = s.resize((320, round(s.height * 320 / s.width)), Image.LANCZOS)
    s.save(os.path.join(DEST, 'sello.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
    print('→ sello.webp             ', s.size, os.path.getsize(os.path.join(DEST, 'sello.webp')) // 1024, 'KB')

# ------------------------------------------------------------------ adorno de la tarjeta (tulipanes terracota de la hoja de adornos)
if quiere('adorno'):
    a = Image.open(ruta('23ba30243acc079bf12701910a619fac.png')).convert('RGBA').crop((330, 300, 800, 500))
    a = a.crop(a.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
    a.save(os.path.join(DEST, 'tarjeta_adorno.webp'), 'WEBP', quality=90, method=6, alpha_quality=100)
    print('→ tarjeta_adorno.webp    ', a.size, os.path.getsize(os.path.join(DEST, 'tarjeta_adorno.webp')) // 1024, 'KB')
