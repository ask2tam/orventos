# Versiones: qué se congela, qué no, y cómo nacerá una v2

Este documento explica **por qué el motor está versionado**, **qué se puede editar y qué no**, y **cómo se crea una versión nueva** sin romper los eventos que ya funcionan. Para el panorama general del proyecto, ver `LEEME.md`; para saber qué archivo llama a cuál, `MAPA_DE_ARCHIVOS.md`.

## 1. El problema y la idea
Todos los eventos comparten **un motor** (panel, recepción, RSVP y los JavaScript que los hacen funcionar). Si ese motor cambiara «un poco» para atender a un evento nuevo, cambiaría también para todos los que ya están publicados, y un invitado que hoy ve funcionar su invitación podría ver otra cosa mañana.

La solución es **publicar el motor en una carpeta con número de versión** (`v1/`) y **estabilizarla**: lo que ya funciona no cambia de comportamiento. Dentro de `v1/` solo entran mejoras **compatibles hacia atrás** (v1.1, v1.2…: con su valor por defecto, un evento existente se comporta igual que antes). Lo que rompa esa compatibilidad va a una carpeta nueva (`v2/`), y cada evento decide cuándo pasarse a ella.

## 2. Una versión son dos carpetas
| Carpeta | Contiene | ¿Se sube al hosting? |
|---|---|---|
| `vN/` | el **motor**: `panel.html`, `staff.html`, `sw-recepcion.js`, `assets/` (todos los JS) y `fondos/` | **Sí** |
| `vN_doc/` | la **documentación**, el **SQL** (`_supabase/`) y las **herramientas** (`_herramientas/`) de esa versión | No |

Hoy existe `v1/` + `v1_doc/`. Las carpetas de los eventos (`ignacioysuly/`, `miliyneville/`, `moaniyjavier/`) **no pertenecen a ninguna versión**: solo *usan* un motor.

| | Motor estable (`vN/`) | Es de cada evento (`/<evento>/`) |
|---|---|---|
| Qué | `panel.html`, `staff.html`, `sw-recepcion.js`, los JS de `assets/`, `fondos/` | `index.html` (con su bloque `CONFIG`), las exportaciones de Canva (`invitacion*.html` y otras páginas), `rsvp.html`, `assets/` |
| ¿Se edita? | Solo con cambios compatibles hacia atrás (ver 3) | Sí, libremente |
| ¿Qué lo conecta con el motor? | Las rutas `../vN/…` de las etiquetas `<script>` de las páginas del evento | — |

**Lo que cambia de un evento a otro va a configuración, no al JavaScript compartido.** Por ejemplo: las clases CSS de Canva (`CONFIG.canva` en cada `index.html`), los ids de los elementos a animar (`CONFIG.anim`), las cuentas bancarias, la fecha de la cuenta regresiva y los tiempos del sobre. Si algo de un evento obliga a editar un JS del motor, es señal de que **falta un parámetro**: se agrega (con un valor por defecto que reproduzca el comportamiento actual) en la versión siguiente.

## 3. Reglas
1. **`v1/` solo admite cambios compatibles hacia atrás** (correcciones y mejoras aditivas). Prueba de compatibilidad: con la configuración que ya tienen, *todos* los eventos existentes se comportan igual. Cada cambio sube `PYD.VERSION` (v1.1.0 → v1.2.0; una corrección: v1.1.1), se verifica con `verificar_rutas.py` y se anota en `CAMBIOS.md` y, si es una función nueva, en `FUNCIONES.md`.
2. **Lo incompatible va a la versión siguiente** (v2, v3…). Una versión nueva es una carpeta nueva; las anteriores no se tocan.
3. **La base de datos no se bifurca.** Todas las versiones usan el mismo Supabase. La configuración nueva se guarda dentro de las columnas JSON que ya existen (`proyectos.tarjeta`, `proyectos.formulario`) con campos **solo aditivos**: un motor viejo ignora lo que no conoce. Ejemplo: v1.1 guarda los links en inglés en `tarjeta.enlaces` sin tocar el SQL.
4. **Un evento cambia de versión solo si se decide.** Se editan las etiquetas `<script>` de sus páginas (ver 5), se sube y se prueba. Nada cambia de versión «por accidente».

## 4. Cómo saber en qué versión está un evento
Abre el `rsvp.html` (o el `index.html`) del evento y mira las rutas de los `<script>`: `../v1/assets/rsvp.js` significa que ese evento usa la versión 1.

## 5. Crear la v2 (cuando toque)
1. **Copia** `v1/` a `v2/` y `v1_doc/` a `v2_doc/`. Trabaja **solo** en las copias.
2. En `v2/`: sube `VERSION` en `assets/pyd-config.js`, `RSVP_VERSION` en `assets/rsvp.js` y `VERSION` en `sw-recepcion.js`.
3. En Supabase › *Authentication › URL Configuration › Redirect URLs* agrega `https://TU-DOMINIO/v2/panel.html`. En `v2_doc/_supabase/01_esquema.sql` deja `url_panel` apuntando a la versión que quieras que lleven los correos.
4. **Cambios de caché de la recepción** (ver el aviso de abajo): en `v2/sw-recepcion.js` usa otro prefijo de caché (`recepcion-v2-…`) y haz que su limpieza solo borre cachés de ese prefijo.
5. **Pasar un evento a v2** = cambiar `../v1/` por `../v2/` en las etiquetas `<script>` de sus páginas: 4 en `rsvp.html` (`pyd-config`, `boda-api`, `qr`, `rsvp`) y 4 en `index.html` (`pyd-config`, `boda-api`, `responsive`, `animacion`; `qr` y `rsvp` se cargan solos con `PYD.ruta(...)`). Después, `python v2_doc/_herramientas/verificar_rutas.py` (revisa todas las versiones a la vez).
6. **Documenta** la versión: actualiza `v2_doc/CAMBIOS.md` con lo nuevo y `MAPA_DE_ARCHIVOS.md` si cambian rutas.

### ⚠ Dos cuidados al convivir v1 y v2
- **El SQL se ejecuta siempre en su versión más reciente, nunca el de una versión anterior encima.** `01_esquema.sql` usa `create or replace function`: si se vuelve a ejecutar el de `v1_doc` después de haber ejecutado el de `v2_doc`, **sobrescribiría con la definición antigua** las funciones que v2 haya mejorado. Por eso el SQL de cada versión debe ser **compatible hacia atrás** (solo añadir), de modo que la v1 siga funcionando con la base ya actualizada por v2.
- **Caché de la recepción sin señal.** Hoy `sw-recepcion.js` borra, al activarse, cualquier caché cuyo nombre empiece por `recepcion-` y no sea el suyo. Si v1 y v2 coexisten en el mismo dominio, cada una borraría el caché de la otra. En v2 se resuelve con el prefijo propio (paso 4); el efecto residual sobre v1, que está congelada, es solo que un celular tenga que abrir `staff.html` una vez con señal para volver a guardar su lista.

### ⚠ Cada evento se administra en el panel de su versión
Abrir en el panel `v1` un evento que ya está en `v2` y **guardar la configuración** puede borrar opciones que existen solo en v2: el panel v1 reescribe la configuración con los campos que conoce. Regla práctica: **dale a los novios solo el enlace del panel de su versión** (`…/v1/panel.html` o `…/v2/panel.html`).
