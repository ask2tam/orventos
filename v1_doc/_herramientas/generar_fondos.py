#!/usr/bin/env python3
"""generar_fondos.py — Biblioteca de fondos predeterminados del RSVP (Panel › Configuración › Tarjeta › Fondos del RSVP).

Desde v1.1 la biblioteca se arma con TEXTURAS REALES ya usadas en eventos (no procedurales), todas en un blanco neutro estándar:
el color lo pone después el «filtro de color» que se elige en el panel (se multiplica sobre la imagen). Así una sola textura sirve
para cualquier paleta y no hacen falta variantes por color.

Uso:   pip install numpy pillow scipy
       python v1_doc/_herramientas/generar_fondos.py [carpeta_salida] [id ...]
       Por defecto lee de v1_doc/_herramientas/fondos_fuente/ y escribe en <raíz del sitio>/v1/fondos (v1_doc → v1). Con ids, solo esas.
Salida: <id>.jpg (1200 × 1600, 3:4) · th_<id>.jpg (miniatura 150 × 200, más oscura y contrastada para reconocerla) · catalogo.json (lo lee el panel)

Qué hace con cada imagen fuente (fondos_fuente/<id>.<jpg|png>):
  1. Recorta los márgenes que no son textura (bordes transparentes o de otro color).
  2. Quita la iluminación desigual de la foto (degradados, viñetas): se resta un desenfoque grande y queda solo el relieve.
  3. Pasa a escala de grises NEUTRA con el fondo en BLANCO_BASE y el relieve con una intensidad máxima (CONTRASTE_MAX[id]):
     claras y de bajo contraste a propósito, para que el texto oscuro del formulario y de la tarjeta se siga leyendo.
  4. Rellena 1200 × 1600: si con una ampliación pequeña (≤ la permitida para esa textura) alcanza, se amplía y se recorta al centro;
     si no, se conserva su escala natural, se hace continua (sin costuras) y se repite.
Para agregar una textura: copia el archivo a fondos_fuente/ con su id como nombre, agrégala a CATALOGO y ejecuta el script.
"""
import json, os, re, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

W, H = 1200, 1600
BLANCO_BASE = 246          # gris del papel (0-255): el «blanco» de todas las texturas
AMPLIAR_MAX = 1.35
MINI_BASE, MINI_CONTRASTE = 214, 3.2    # miniaturas del panel: más oscuras y con el relieve acentuado (solo para reconocerlas)


def localizar_sitio(desde):
    d = os.path.abspath(desde)
    for _ in range(6):
        if os.path.isdir(d) and any(os.path.isfile(os.path.join(d, n, 'assets', 'pyd-config.js')) for n in os.listdir(d)): return d
        d = os.path.dirname(d)
    return None


AQUI = os.path.dirname(os.path.abspath(__file__))
SITIO = localizar_sitio(AQUI) or os.path.abspath(os.path.join(AQUI, '..', '..'))
FUENTE = os.path.join(AQUI, 'fondos_fuente')
_m = re.match(r'^(v\d+)_doc$', os.path.basename(os.path.dirname(AQUI)))
SALIDA = sys.argv[1] if len(sys.argv) > 1 else os.path.join(SITIO, _m.group(1) if _m else 'v1', 'fondos')

# (id, nombre, grupo, contraste máximo (desviación del relieve, en niveles de gris), ampliación máxima permitida para cubrir sin repetir)
# Texturas suaves (mármol) aguantan más ampliación; las de grano fino se repiten sin costuras en vez de ampliarse.
CATALOGO = [
    ('papel-algodon',    'Papel de algodón',  'Papel',   7.0, 1.35),
    ('papel-prensado',   'Papel prensado',    'Papel',   4.5, 1.35),
    ('papel-fibras',     'Papel de fibras',   'Papel',   5.0, 1.35),
    ('papel-liso',       'Papel liso',        'Papel',   3.0, 1.35),
    ('lino',             'Lino',              'Tela',    5.0, 1.35),
    ('tela-acanalada',   'Tela acanalada',    'Tela',    4.0, 1.35),
    ('marmol',           'Mármol',            'Piedra',  6.0, 2.4),
    ('estuco',           'Estuco a pincel',   'Relieve', 8.0, 1.35),
    ('relieve-botanico', 'Relieve botánico',  'Relieve', 7.0, 1.35),
    ('hojas-esculpidas', 'Hojas esculpidas',  'Relieve', 11.0, 1.35),
]


def leer(id_):
    for ext in ('.png', '.jpg', '.jpeg', '.webp'):
        p = os.path.join(FUENTE, id_ + ext)
        if os.path.exists(p): break
    else:
        raise SystemExit('Falta la imagen fuente ' + os.path.join(FUENTE, id_ + '.(jpg|png)'))
    im = Image.open(p)
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); a = np.asarray(im)[..., 3]
        bb = Image.fromarray(np.where(a > 250, 255, 0).astype(np.uint8)).getbbox()      # solo lo totalmente opaco
        im = im.crop(bb)
    return np.asarray(im.convert('RGB'), np.float32)


def recortar_bordes(rgb, umbral=10.0):
    """Quita franjas de borde cuyo color medio se aparta del cuerpo de la textura (marcos, márgenes de escaneo)."""
    l = rgb.mean(-1); cuerpo = np.median(l); h, w = l.shape
    y0, y1, x0, x1 = 0, h, 0, w
    while y1 - y0 > h * .6 and abs(l[y0].mean() - cuerpo) > umbral: y0 += 1
    while y1 - y0 > h * .6 and abs(l[y1 - 1].mean() - cuerpo) > umbral: y1 -= 1
    while x1 - x0 > w * .6 and abs(l[:, x0].mean() - cuerpo) > umbral: x0 += 1
    while x1 - x0 > w * .6 and abs(l[:, x1 - 1].mean() - cuerpo) > umbral: x1 -= 1
    m = 2                                                                                   # y un margen de seguridad
    return rgb[y0 + m:y1 - m, x0 + m:x1 - m]


def relieve(rgb, sigma):
    """Luminosidad sin la iluminación de la foto: L − desenfoque(L) (alta frecuencia), media 0."""
    l = rgb @ np.array([.299, .587, .114], np.float32)
    r = l - gaussian_filter(l, sigma, mode='reflect')
    return r - r.mean()


def continua(t):
    """Textura sin costuras: se mezcla con su versión desplazada medio tamaño, con un peso que vale 0 en los bordes."""
    h, w = t.shape
    wy = np.sin(np.linspace(0, np.pi, h))[:, None] ** 2; wx = np.sin(np.linspace(0, np.pi, w))[None, :] ** 2
    m = np.clip(wy * wx * 4, 0, 1)                                                          # 1 en el centro, 0 en los bordes
    d = np.roll(np.roll(t, h // 2, 0), w // 2, 1)
    # mezcla «de varianza constante» (no aclara el relieve donde se mezcla)
    a, b = np.sqrt(m), np.sqrt(1 - m)
    return (t * a + d * b)


def rellenar(t, escala, ampliar_max=AMPLIAR_MAX):
    h, w = t.shape
    cubre = max(W / w, H / h)                                                               # ampliación que haría falta para cubrir sin repetir
    e = escala * (cubre if 1 < cubre <= ampliar_max else 1.0)
    if abs(e - 1) > .01:
        t = np.asarray(Image.fromarray(t.astype(np.float32), 'F').resize((round(w * e), round(h * e)), Image.LANCZOS), np.float32)
        h, w = t.shape
    if w >= W and h >= H:                                                                   # alcanza: recorte centrado
        y, x = (h - H) // 2, (w - W) // 2
        return t[y:y + H, x:x + W]
    c = continua(t)                                                                         # no alcanza: mosaico continuo
    reps = (int(np.ceil(H / h)) + 1, int(np.ceil(W / w)) + 1)
    return np.tile(c, reps)[:H, :W]


def generar(id_, nombre, grupo, contraste, ampliar_max):
    rgb = recortar_bordes(leer(id_))
    t = relieve(rgb, sigma=max(rgb.shape[:2]) / 18)
    t = rellenar(t, 1.0, ampliar_max)
    t = t - gaussian_filter(t, 90, mode='wrap') * .9                                       # sin manchas grandes después del mosaico
    s = t.std(); t = t * (min(1.0, contraste / s) if s > 1e-6 else 1)
    t = np.clip(BLANCO_BASE + t, 200, 255)
    img = Image.fromarray(np.clip(t + .5, 0, 255).astype(np.uint8), 'L').convert('RGB')    # gris NEUTRO: el filtro de color lo tiñe
    os.makedirs(SALIDA, exist_ok=True)
    ruta = os.path.join(SALIDA, id_ + '.jpg')
    img.save(ruta, 'JPEG', quality=84, optimize=True, progressive=True, subsampling=2)
    # Miniatura para el panel: el relieve real es tenue a propósito (deja leer el texto encima), pero en 150 px no se distingue.
    # Se dibuja más oscura y con el relieve × MINI_CONTRASTE para que cada textura se reconozca al elegirla (no afecta al fondo real).
    th = np.asarray(img.convert('L').resize((150, 200), Image.LANCZOS), np.float32)
    th = np.clip(MINI_BASE + (th - BLANCO_BASE) * MINI_CONTRASTE, 0, 255)
    Image.fromarray((th + .5).astype(np.uint8), 'L').convert('RGB').save(os.path.join(SALIDA, 'th_' + id_ + '.jpg'), 'JPEG', quality=86, optimize=True)
    print('→ %-18s %4d KB · relieve σ=%.1f' % (id_, os.path.getsize(ruta) // 1024, float(np.asarray(img.convert('L'), np.float32).std())), flush=True)


if __name__ == '__main__':
    solo = set(sys.argv[2:])
    for id_, nombre, grupo, c, e in CATALOGO:
        if not solo or id_ in solo: generar(id_, nombre, grupo, c, e)
    json.dump({'version': 2, 'tamano': [W, H], 'base': 'neutro',
               'nota': 'Texturas en blanco neutro: el color se aplica con el filtro (fondos.<k>.filtro / filtro_fuerza).',
               'imagenes': [{'id': i, 'nombre': n, 'grupo': g} for i, n, g, _, _ in CATALOGO]},
              open(os.path.join(SALIDA, 'catalogo.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('catalogo.json:', len(CATALOGO), 'imágenes →', SALIDA)
