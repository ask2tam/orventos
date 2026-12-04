#!/usr/bin/env python3
"""generar_portada.py — Piezas de la portada de miliyneville a partir de los archivos de Canva (portada.html).

Uso:  pip install numpy pillow scipy  ·  python generar_portada.py <carpeta_originales> <carpeta_assets_del_evento>
      <carpeta_originales> debe tener los 3 PNG de la portada de Canva:
        e7a384815518b1239a593014a34d9b8b.png  paisaje (fondo)
        f828af9abed1fe0dc24ca2d565bd2130.png  sobre cerrado (800 × 800)
        b68c7cd704b3b5da89b24a9d9669fd7a.png  sello de lacre

Salida (en assets/ del evento):
  portada_fondo.jpg     paisaje ya compuesto como en Canva: imagen al 85 % sobre el papel rgb(248,244,241)
                        (el velo oliva rgb(52,57,19) al 60 % se aplica en CSS: CONFIG.portada.velo)
  sobre_cuerpo.webp     el sobre SIN la solapa: se ve el interior (más oscuro) y el borde del bolsillo
  solapa_frente.webp    la solapa cerrada (cara exterior), recortada del PNG de Canva
  solapa_dentro.webp    la solapa abierta (cara interior): la exterior reflejada sobre la bisagra, más oscura
  sello.webp            el sello recortado a su contenido

Marco común de las 3 piezas del sobre (px del PNG de Canva): x 56…742, y 52…742 (686 × 690).
La bisagra de la solapa está en y = 58 (su borde inferior en y = 546). index.html usa estos números (CONFIG.portada).
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

ORIG, DEST = sys.argv[1], sys.argv[2]
MARCO = (56, 52, 742, 742)           # x0, y0, x1, y1 del marco común
BISAGRA, BORDE = 58, 546             # y de la bisagra y del borde inferior de la solapa
CX = 399                             # eje de simetría del sobre
SS = 4                               # supermuestreo de las máscaras


def x_izq(y):                        # borde izquierdo de la solapa (medido en el PNG): se abre hacia abajo
    return 63 + 0.087 * (y - BISAGRA)


def redondear(pts, radios, n=24):
    """Polígono con esquinas redondeadas (Bézier cuadrática)."""
    out = []
    N = len(pts)
    for i in range(N):
        p0, p1, p2 = (np.array(pts[(i + k) % N], float) for k in (-1, 0, 1))
        v1, v2 = p0 - p1, p2 - p1
        r = min(radios[i], np.linalg.norm(v1) * .48, np.linalg.norm(v2) * .48)
        if r <= 0:
            out.append(tuple(p1)); continue
        a, b = p1 + v1 / np.linalg.norm(v1) * r, p1 + v2 / np.linalg.norm(v2) * r
        for t in np.linspace(0, 1, n):
            out.append(tuple((1 - t) ** 2 * a + 2 * (1 - t) * t * p1 + t ** 2 * b))
    return out


def mascara(poli, w, h):
    im = Image.new('L', (w * SS, h * SS), 0)
    ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in poli], fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255


def guardar(rgba, nombre, q=92):
    im = Image.fromarray(np.clip(rgba + .5, 0, 255).astype(np.uint8), 'RGBA')
    ruta = os.path.join(DEST, nombre)
    im.save(ruta, 'WEBP', quality=q, method=6, alpha_quality=100)
    print('→ %-18s %4d × %-4d %4d KB' % (nombre, im.width, im.height, os.path.getsize(ruta) // 1024))


# ------------------------------------------------------------------ fondo
fondo = Image.open(os.path.join(ORIG, 'e7a384815518b1239a593014a34d9b8b.png')).convert('RGB')
papel = np.array([248, 244, 241], np.float32)
f = np.asarray(fondo, np.float32) * .85 + papel * .15
Image.fromarray(np.clip(f + .5, 0, 255).astype(np.uint8)).save(os.path.join(DEST, 'portada_fondo.jpg'), 'JPEG', quality=82, optimize=True, progressive=True)
print('→ portada_fondo.jpg', fondo.size, os.path.getsize(os.path.join(DEST, 'portada_fondo.jpg')) // 1024, 'KB')

# ------------------------------------------------------------------ sobre
src = np.asarray(Image.open(os.path.join(ORIG, 'f828af9abed1fe0dc24ca2d565bd2130.png')).convert('RGBA'), np.float32)
H, W = src.shape[:2]
y_rec = BORDE - 66                                                   # donde empieza la curva de las esquinas inferiores
solapa_poli = redondear([(x_izq(BISAGRA - 4), BISAGRA - 4), (2 * CX - x_izq(BISAGRA - 4), BISAGRA - 4),
                         (2 * CX - x_izq(y_rec), y_rec), (2 * CX - x_izq(y_rec) - 4, BORDE), (x_izq(y_rec) + 4, BORDE), (x_izq(y_rec), y_rec)],
                        [0, 0, 0, 56, 56, 0])
m_sol = mascara(solapa_poli, W, H) * (src[..., 3] / 255)             # sin salirse del sobre

# Textura del papel (alta frecuencia) para pintar zonas nuevas sin que se vean planas
lum = src[..., :3].mean(-1)
grano = lum - gaussian_filter(lum, 3)

# Bolsillo: borde superior de la pieza inferior (curva suave, «sonrisa») que nace en las esquinas de la solapa
xs = np.arange(W, dtype=np.float32)
xl, xr = x_izq(y_rec) + 2, 2 * CX - x_izq(y_rec) - 2
t = np.clip((xs - xl) / (xr - xl), 0, 1)
y_bolsillo = y_rec - 4 + 34 * np.sin(np.pi * t)                       # baja 34 px en el centro
Y = np.arange(H, dtype=np.float32)[:, None]
dentro_sol = m_sol > .5

# Pliegues laterales del bolsillo (medidos en el PNG): la pieza inferior va entre estas dos curvas
def x_pliegue_der(y):
    return 701 + 33 * np.clip((y - 485) / 240, 0, None) ** .85
xpd = x_pliegue_der(Y)                                                # (H, 1)
xpi = 2 * CX - xpd
entre = (np.arange(W)[None, :] > xpi + 4) & (np.arange(W)[None, :] < xpd - 4)

# Papel «limpio» = color suave de cada columna (filas 600…660, sin pliegues) + grano del propio papel en ese punto
ref = gaussian_filter(src[600:660, :, :3].mean(0), (6, 0))            # (W, 3)
ref = gaussian_filter(ref, (9, 0))
grano_rgb = (src[..., :3] - gaussian_filter(src[..., :3], (3, 3, 0)))
fy = np.clip(Y + 110, 0, H - 1).astype(int)
grano_lejos = grano_rgb[fy, np.arange(W)[None, :]]
papel_bol = ref[None, :, :] + grano_lejos * .9
# Sombra que la solapa dejaba en el cuerpo (bajo su borde): se reemplaza por papel limpio (solo entre los pliegues)
cuerpo = src.copy()
lejos = papel_bol
zona = entre & (Y <= BORDE + 34) & (Y >= y_rec - 30) & (src[..., 3] > 250) & (m_sol < .98)
mezcla = np.clip((BORDE + 34 - Y) / 10, 0, 1) * zona                 # se funde abajo con el original
cuerpo[..., :3] = cuerpo[..., :3] * (1 - mezcla[..., None]) + lejos * mezcla[..., None]

# Interior del sobre (cara interna del frente): más oscuro, con sombra hacia el fondo del bolsillo
interior = np.array([218, 208, 192], np.float32)
prof = np.clip((y_bolsillo[None, :] - Y) / (y_bolsillo[None, :] - BISAGRA), 0, 1)   # 0 junto al bolsillo · 1 arriba
tono = .82 + .14 * prof ** .7                                                       # más oscuro abajo (hondo)
lados = 1 - .10 * (np.exp(-(xs - xl) / 40) + np.exp(-(xr - xs) / 40))[None, :]     # penumbra en los costados
pint = interior[None, None, :] * (tono * lados)[..., None] + grano[..., None] * .6
encima = Y < y_bolsillo[None, :]                                                     # interior: por encima del borde del bolsillo
from scipy.ndimage import binary_dilation
sol_d = binary_dilation(m_sol > .02, iterations=5) & entre
m_int = dentro_sol & encima
m_bol = sol_d & ~encima & (Y <= BORDE + 6)
cuerpo[..., :3] = np.where(m_int[..., None], pint, cuerpo[..., :3])
cuerpo[..., :3] = np.where(m_bol[..., None], papel_bol, cuerpo[..., :3])
# Filo del bolsillo: una línea clara (el canto del papel) y una sombra suave justo encima (sobre el interior)
d = Y - y_bolsillo[None, :]
filo = np.exp(-(d - .8) ** 2 / .9) * dentro_sol
sombra = np.clip(np.exp(-np.clip(-d, 0, None) / 9), 0, 1) * m_int
cuerpo[..., :3] = cuerpo[..., :3] * (1 - .16 * sombra[..., None]) + 18 * filo[..., None]
# Sombra de los costados del bolsillo sobre el interior (los paneles laterales tapan un poco)
cuerpo[..., :3] = np.clip(cuerpo[..., :3], 0, 255)

x0, y0, x1, y1 = MARCO
guardar(cuerpo[y0:y1, x0:x1], 'sobre_cuerpo.webp')

# Solapa exterior: el recorte tal cual (sin el sello, que es otra pieza)
sol = src.copy(); sol[..., 3] = m_sol * 255
guardar(sol[y0:BORDE + 6, x0:x1], 'solapa_frente.webp')

# Solapa interior: reflejo de la exterior sobre la bisagra, más oscura y con el pliegue marcado
dentro = sol[BISAGRA:BORDE + 6].copy()
dentro = dentro[::-1]                                               # bisagra abajo
hh = dentro.shape[0]
yy = np.arange(hh, dtype=np.float32)[:, None]
pliegue = np.exp(-(hh - 1 - yy) / 26)                               # oscuro junto a la bisagra
gr = .90 - .07 * pliegue
dentro[..., :3] = dentro[..., :3] * gr[..., None] * np.array([1.0, .985, .965])[None, None, :]
pad = np.zeros((BISAGRA - y0, x1 - x0, 4), np.float32)              # mismo ancho que el marco; alto = alto de la solapa
guardar(dentro[:, x0:x1], 'solapa_dentro.webp')

# ------------------------------------------------------------------ sello
s = Image.open(os.path.join(ORIG, 'b68c7cd704b3b5da89b24a9d9669fd7a.png')).convert('RGBA')
bb = s.getbbox(); s = s.crop(bb)
s = s.resize((300, round(s.height * 300 / s.width)), Image.LANCZOS)
s.save(os.path.join(DEST, 'sello.webp'), 'WEBP', quality=92, method=6, alpha_quality=100)
print('→ sello.webp', s.size, 'bbox original', bb, os.path.getsize(os.path.join(DEST, 'sello.webp')) // 1024, 'KB')
