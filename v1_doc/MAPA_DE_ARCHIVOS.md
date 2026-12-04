# Mapa de archivos: quién llama a quién

Para un desarrollador que va a **mantener, mover o renombrar** archivos. Responde: ¿qué carga cada página?, ¿qué rutas se calculan solas y cuáles están escritas a mano?, ¿qué nombres son fijos? Para entender el proyecto en general, ver `LEEME.md`.

> `python v1_doc/_herramientas/verificar_rutas.py` comprueba automáticamente buena parte de este mapa (las tablas 2 y 4: que cada llamada apunte a algo que existe, el orden de carga y que una página no mezcle versiones del motor). Úsalo **siempre** después de mover o renombrar algo.

## 1. Estructura y términos
```
/                                    raíz del sitio (SITIO)
├─ v1/                               MOTOR (BASE): lo comparten todos los eventos; estable (solo cambios compatibles hacia atrás)
│   ├─ panel.html  staff.html  sw-recepcion.js
│   ├─ assets/    pyd-config.js  boda-api.js  qr.js  rsvp.js  buscar.js  telefono.js  panel-i18n.js  historia.js
│   │             animacion.js  responsive.js  elegir-mesa.js  logo_parteydetalles.png  logo_parteydetalles_claro.png  favicon.ico  favicon_icono*.png  panel_favicon.ico  panel_icono*.png  panel_miniatura.jpg
│   └─ fondos/    catalogo.json  <id>.jpg  th_<id>.jpg
├─ <evento>/                         un evento (ignacioysuly/, miliyneville/, moaniyjavier/ …)
│   ├─ index.html  invitacion.html  rsvp.html  favicon.ico  miniatura.jpg
│   ├─ (opcional) invitacion_es.html  invitacion_en.html  otras páginas de Canva  miniatura_en.jpg  en/index.html
│   └─ assets/                       imágenes y tipografías del evento (+ rsvp_logo.png, rsvp_fondo_*)
└─ v1_doc/                           documentación, SQL y herramientas (no se sube)
    ├─ _supabase/                    00_reiniciar.sql · 01_esquema.sql · 02_reporte_diario.sql · 03_plantillas_correo.md · functions/
    └─ _herramientas/                generar_sobre.py · generar_fondos.py (+ fondos_fuente/) · generar_portada_*.py · respaldo_csv.py · optimizar_assets.py · verificar_rutas.py
```
- **SITIO** = la carpeta que contiene a los eventos (`https://dominio/`).
- **BASE** = la carpeta del motor (`https://dominio/v1/`).
- **Motor** = cualquier carpeta que contenga `assets/pyd-config.js`. Hoy solo existe `v1/`; con una v2 habría dos.
- Las rutas `../v1/` se escriben desde la carpeta de un evento; las rutas sin prefijo, desde dentro de `v1/`.

## 2. Qué carga cada página (en este orden)
| Página | Etiquetas `<script src>` fijas | Se cargan por código |
|---|---|---|
| `<evento>/index.html` | `../v1/assets/` `pyd-config.js` → `boda-api.js` → `responsive.js` → `animacion.js` | `PYD.ruta('qr')` y `PYD.ruta('rsvp')`, **después** de mostrar el sobre (`qr.js` antes que `rsvp.js`) |
| `<evento>/rsvp.html` | `../v1/assets/` `pyd-config.js` → `boda-api.js` → `qr.js` (defer) → `rsvp.js` (defer) | — |
| `v1/panel.html` | `assets/pyd-config.js` → *(CDN: Tailwind, supabase-js, SheetJS)* → `qr.js` (defer) → `buscar.js` → `telefono.js` → `panel-i18n.js` · a pedido: `historia.js` (`PYD.ruta('historia')`), `mesas.js` (`PYD.ruta('mesas')`), libphonenumber-js (`PYD.CDN.libphonenumber`, opcional) | el catálogo `fondos/catalogo.json` y las miniaturas (`PYD.ruta('fondos')`), el logo (`PYD.ruta('logo')`) |
| `v1/staff.html` | `assets/pyd-config.js` → *(CDN: supabase-js)* → `assets/buscar.js` | a pedido `mesas.js` (`PYD.ruta('mesas')`, también en la caché sin señal); el service worker `sw-recepcion.js` (se registra junto a `staff.html`) y el lector QR (CDN: jsQR) |

**Reglas de orden** (las revisa la herramienta): `pyd-config.js` va **primero**; `boda-api.js` antes que `rsvp.js`; `qr.js` antes que `rsvp.js`; una misma página no mezcla motores de carpetas distintas.

## 3. Rutas que el código deduce solo
`v1/assets/pyd-config.js` las calcula mirando **dónde está él mismo** y las deja en `window.PYD`:

| Valor | Cómo se obtiene | Quién lo usa |
|---|---|---|
| `PYD.BASE` | la carpeta que contiene a `assets/` donde está `pyd-config.js` (`https://sitio/v1/`) | todo lo siguiente |
| `PYD.SITIO` | la carpeta superior de `BASE` (`https://sitio/`) | `rsvp.js` (imágenes del evento: `SITIO/<evento>/assets/…`); el panel (direcciones que muestra «Nuevo evento») |
| `PYD.RUTAS` | registro de archivos que se buscan **por nombre**, relativos a `BASE`: `qr`, `rsvp`, `fondos`, `logo`, `panel`, `staff` | `PYD.ruta(clave)` |
| `PYD.PANEL_URL` / `PYD.STAFF_URL` | `ruta('panel')` / `ruta('staff')` | `staff.html` (enlace al panel) y la redirección del rol staff |
| `PYD.slug` | `?p=` → `window.BODA_PROYECTO` → nombre de la carpeta de la página (acepta `/evento/rsvp.html`, `/evento/rsvp` y `/evento/`) | `boda-api.js`, `rsvp.js` |
| `PYD.VERSION` | texto fijo `v1.2.0` | pie del panel y hoja «Evento» del respaldo en Excel |

Consumidores del registro `PYD.RUTAS`:
- `index.html` → `qr`, `rsvp` (carga diferida).
- `rsvp.js` → `fondos` (biblioteca de fondos predeterminados).
- `panel.html` → `fondos`, `logo`, `rsvp`.
- `pyd-config.js` → `panel`, `staff`.

## 4. Dónde hay rutas escritas a mano (lo que se toca al renombrar o mover)
| Archivo | Qué contiene |
|---|---|
| `<evento>/index.html` (uno por evento) | 4 etiquetas `<script src="../v1/assets/…">` (`pyd-config`, `boda-api`, `responsive`, `animacion`) |
| `<evento>/rsvp.html` (uno por evento) | 4 etiquetas `<script src="../v1/assets/…">` (`pyd-config`, `boda-api`, `qr`, `rsvp`) |
| `v1/panel.html` | 5 etiquetas `<script src="assets/…">` |
| `v1/staff.html` | 2 etiquetas `<script src="assets/…">`, el registro `register('sw-recepcion.js', { scope: './staff.html' })` (v1.3.3: el logo lo arma `PYD.logoHTML()` con `P.RUTAS.logo` y `P.RUTAS.logoClaro`) |
| `v1/sw-recepcion.js` | la lista `PROPIOS` (4 archivos, relativos al propio service worker) y la constante `VERSION` |
| `v1/assets/pyd-config.js` | `PYD.RUTAS` (6 entradas) |
| `v1_doc/_supabase/01_esquema.sql` | los ajustes `url_sitio`, `url_panel` y `remitente` (el enlace «Abrir panel» de los correos del reporte lleva `url_panel`) |
| `<evento>/index.html` | además, la dirección **absoluta** de `og:image` (con dominio) y el `<link rel="preconnect">` a Supabase |
| *Supabase › Redirect URLs* | `https://DOMINIO/v1/panel.html` (fuera del código) |

Las herramientas **no** tienen rutas escritas: localizan la raíz del sitio subiendo desde donde están hasta encontrar una carpeta con un motor, así que funcionan desde cualquier ubicación.

## 5. Nombres que el código espera (renombrarlos exige cambiar también el código)
| Nombre | Por qué es fijo |
|---|---|
| `<BASE>/assets/pyd-config.js` | `BASE` se deduce de que este archivo esté dentro de `<BASE>/assets/` (el *nombre* del archivo puede cambiar; la carpeta `assets/` no). |
| `<evento>/assets/rsvp_logo.png`, `rsvp_fondo_background`, `rsvp_fondo_formulario`, `rsvp_fondo_tarjeta` (`.jpg` o `.png`) | `rsvp.js` los busca por nombre dentro de la carpeta del evento. |
| `<BASE>/fondos/catalogo.json`, `<id>.jpg`, `th_<id>.jpg` | el panel lee el catálogo y construye las rutas con cada `id`. |
| `<evento>/invitacion.html` | lo carga `index.html` (se puede cambiar en `CONFIG.invitacion`; en eventos bilingües es un objeto por idioma, p. ej. `{ es: 'invitacion_es.html', en: 'invitacion_en.html' }`). |
| `<evento>/en/index.html` | página mínima con las etiquetas `og:` en inglés que redirige a `../?lang=en&…`; su dirección se registra en el panel (*Link de la invitación en inglés*, guardado en `proyectos.tarjeta.enlaces.en.invitacion`). |
| `<evento>/assets/musica.mp3` | (v1.3, opcional) música de la Historia del evento; si no existe se usa `PYD.MUSICA_HISTORIA` o la caja musical generada. |
| `<evento>/index.html` → elemento `<div id="rsvp">` | punto de montaje del RSVP (también en `rsvp.html`). |
| `sw-recepcion.js` junto a `staff.html` | un service worker solo controla las páginas de su carpeta. |
| el identificador de un evento = el nombre de su carpeta | `PYD.slug` lo deduce de la dirección; es la clave en la base de datos. |

## 6. Contrato entre las páginas y el motor
Lo que las páginas pueden definir **antes** de cargar el motor, y lo que el motor expone.

| Lo define la página | Efecto |
|---|---|
| `window.BODA_PROYECTO = 'identificador'` | Fuerza el evento (equivale a `?p=`). |
| `window.RSVP_PAGINA = true` | `rsvp.js` dibuja el fondo de **toda** la página (opacidad, zoom, posición). Lo usa `rsvp.html`; `index.html` no. |
| `window.PYD_SIN_CREDITO = true` | Desactiva el crédito «Hecho con amor» en esa página. |
| `window.PYD_CREDITO_OSCURO = true` | Crédito con colores para fondo oscuro. |

| Lo expone el motor | Quién lo define | Para qué |
|---|---|---|
| `window.PYD`, `PYD.ruta()` | `pyd-config.js` | Llaves, rutas, crédito y versión. |
| `window.BODA` | `boda-api.js` | Lectura y escritura del invitado en Supabase (`BODA.invitado`, `BODA.post`, `BODA.proyecto`…). |
| `window.QR` | `qr.js` | Generador del código QR. |
| `window.Responsive`, `window.Animacion` | `responsive.js`, `animacion.js` | Escalado y animaciones del diseño de Canva (los usa `index.html`). |
| `window.PYD_BUSCAR`, `window.PYD_TEL` | `buscar.js`, `telefono.js` | Búsqueda tolerante y normalización de teléfonos (panel y recepción). |
| `window.RSVP_IDIOMA`, `window.RSVP_TARJETA`, `window.RSVP_VERSION` | `rsvp.js` | Cambio de idioma, giro y repintado de la tarjeta, versión del motor. |
| Eventos de `window`: `rsvp:proyecto`, `rsvp:invitado`, `rsvp:idioma`, `rsvp:listo`, `boda:reintento` | `rsvp.js`, `boda-api.js` | Avisan a la página que lo aloja (p. ej. `rsvp.html` quita su pantalla de carga con `rsvp:listo`). |

## 7. Imágenes y tipografías de un evento
Las de `<evento>/assets/` con nombres largos (`7273b59b….jpg`, `….woff2`) las nombra la exportación de Canva; las del sobre (`sobre_*.webp`, `solapa_*.webp`, `tarjeta.webp`, `sello.webp`, `logo_portada_hd.png`, `portada_fondo.jpg`) las usa `index.html`. `optimizar_assets.py` convierte formatos (`.png` → `.webp`/`.jpg`, `.woff` → `.woff2`) y **reescribe esas referencias** en todas las páginas `.html` del evento (salvo `rsvp.html`). Después de usarla, corre `verificar_rutas.py`.
