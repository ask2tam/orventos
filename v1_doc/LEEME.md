# Parte y Detalles · Invitaciones de boda con RSVP y panel de invitados

**Versión del motor: v1.3.1 (estable; solo admite cambios compatibles hacia atrás).** Este archivo es la puerta de entrada: explica qué es el proyecto, cómo está organizado, cómo instalarlo, publicarlo y mantenerlo. No hace falta conocer el proyecto de antes.

> **¿Eres un asistente de IA o llegas sin contexto?** Empieza por `AGENTS.md` (reglas y flujo) y `FUNCIONES.md` (todo lo que el sistema sabe hacer, con dónde se configura).

**Contenido**
1. [¿Qué es?](#1-qué-es) · 2. [Vocabulario](#2-vocabulario) · 3. [Cómo se conectan las piezas](#3-cómo-se-conectan-las-piezas) · 4. [Qué hay en cada carpeta](#4-qué-hay-en-cada-carpeta) · 5. [Qué leer según lo que necesites](#5-qué-leer-según-lo-que-necesites) · 6. [Requisitos](#6-requisitos) · 7. [Instalación desde cero](#7-instalación-desde-cero) · 8. [Publicar y actualizar](#8-publicar-y-actualizar) · 9. [Tareas frecuentes](#9-tareas-frecuentes) · 10. [Funciones para novios y administradores](#10-funciones-para-novios-y-administradores) · 11. [Herramientas](#11-herramientas) · 12. [Si algo falla](#12-si-algo-falla) · 13. [Lo que esta documentación no cubre](#13-lo-que-esta-documentación-no-cubre)

---

## 1. ¿Qué es?
Un sistema para ofrecer **invitaciones de boda digitales** y gestionar las respuestas de los invitados (RSVP). Tiene cuatro partes:

| Parte | Quién la usa | Qué hace |
|---|---|---|
| **Invitación web** (`/<evento>/`) | el invitado, desde el celular | Muestra un sobre animado con sello de lacre; al abrirlo aparece el diseño de la invitación (exportado de Canva), con cuenta regresiva, datos del evento y el formulario de confirmación. |
| **RSVP y tarjeta** (`/<evento>/rsvp.html`) | el invitado | Formulario de asistencia y una tarjeta «Save the Date» con código QR que se puede guardar, imprimir, compartir o agregar al calendario. El QR lleva de vuelta a esta página. |
| **Panel de invitados** (`/v1/panel.html`) | novios y administrador | Lista de invitados, indicadores, importar/exportar Excel, envío de invitaciones por WhatsApp, configuración del formulario y de la tarjeta, reporte diario por correo, accesos. |
| **Recepción** (`/v1/staff.html`) | personal del evento | El día de la boda busca invitados o escanea su QR y registra cuántos ingresaron; funciona aunque se pierda la señal. |

Es un sitio **estático** (HTML y JavaScript, sin compilar nada) que guarda los datos en **Supabase** (base de datos en la nube). Un solo Supabase y un solo «motor» (la carpeta `v1/`) sirven a **todos los eventos**; cada evento es una carpeta aparte.

**Estado actual del paquete:** el motor `v1` está completo. Hay tres eventos de referencia, cada uno con un modelo distinto (detalle en `FUNCIONES.md` § 1): `ignacioysuly` (sobre clásico, RSVP integrado, tarjeta de regalos), `miliyneville` (portada con paisaje a pantalla completa, tarjeta que sube del sobre, música y tarjetas que giran; todo en inglés) y `moaniyjavier` (bilingüe por invitado, sobre de doble puerta, RSVP y guía de la ciudad en ventanas).

---

## 2. Vocabulario
| Término | Significado |
|---|---|
| **Evento** | Una boda. Tiene su carpeta (`ignacioysuly/`), sus invitados y su configuración. |
| **Identificador** (*slug*) | Nombre corto del evento en minúsculas, números y guiones (`ignacioysuly`). **Es el nombre de su carpeta** y se usa como clave en la base de datos. No se cambia después de enviar invitaciones. |
| **Invitado / código** | Cada invitado tiene un código corto (4 caracteres, p. ej. `YZCD`) que va en su enlace personal: `?to=YZCD`. |
| **Novios** | Rol de las personas que gestionan su evento desde el panel. |
| **Staff** | Rol de quien solo usa la recepción (búsqueda y registro de ingreso). |
| **Administrador** | Rol transversal: ve todos los eventos y puede crearlos y dar accesos. |
| **Motor** | La carpeta versionada `v1/`: panel, recepción, todos los JavaScript y la biblioteca de fondos. Lo comparten todos los eventos y es **estable**: solo admite cambios compatibles hacia atrás (ver `VERSIONES.md`). |
| **BASE / SITIO** | `BASE` es la carpeta del motor (`https://dominio/v1/`); `SITIO` es la carpeta que contiene a los eventos (`https://dominio/`). El código las deduce solo. |
| **Canva** | Herramienta de diseño donde se crea la invitación. Su exportación a HTML es `invitacion.html` de cada evento (o una por idioma, `invitacion_es.html` / `invitacion_en.html`, y páginas extra como la guía de la ciudad). |
| **RSVP** | Confirmación de asistencia («répondez s'il vous plaît»). |
| **Supabase / Resend** | Base de datos y autenticación / servicio de envío de correos. |

---

## 3. Cómo se conectan las piezas
```
 Invitado ──► https://DOMINIO/<evento>/?to=CÓDIGO ──────┐
 Invitado ──► https://DOMINIO/<evento>/rsvp.html?to=… ───┤   cargan los JavaScript del motor
 Novios   ──► https://DOMINIO/v1/panel.html ─────────────┼──►  /v1/assets/*.js  ──►  Supabase
 Staff    ──► https://DOMINIO/v1/staff.html ─────────────┘     (datos, accesos, correos)
```

**Enlaces y parámetros**
| Enlace | Para qué |
|---|---|
| `/<evento>/?to=CÓDIGO` | Invitación personalizada (saluda al invitado y le muestra sus pases). |
| `/<evento>/` | Invitación genérica: el invitado escribe su nombre para buscar su registro. |
| `/<evento>/rsvp.html?to=CÓDIGO` | RSVP directo (es el destino del código QR de la tarjeta). |
| `?lang=en` | Idioma de la invitación y del RSVP, si el evento lo ofrece (es, en o bilingüe). Sin este parámetro, cada evento decide (el RSVP usa el idioma del navegador; `moaniyjavier`, español). |
| `/<evento>/en/?to=CÓDIGO` | Enlace en inglés con **vista previa al compartir en inglés** (eventos bilingües que tienen esa página; ver 10.10). |
| `?pase=N` | Entrada para un invitado **nuevo** con N pases (solo si el evento permite registros nuevos). |
| `?p=<identificador>` | Fuerza el evento cuando no se puede deducir de la carpeta. |
| `/v1/panel.html?alta=TOKEN` | Enlace de registro: la persona crea su cuenta y recibe el acceso. |

---

## 4. Qué hay en cada carpeta
```
/                                    raíz del sitio = lo que se sube al hosting
├─ v1/                               MOTOR (estable)                                     ← SE SUBE
│   ├─ panel.html  staff.html  sw-recepcion.js
│   ├─ assets/                       todos los JavaScript y el logo del panel
│   │     pyd-config.js              ← único archivo a editar: llaves de Supabase y registro de rutas
│   │     boda-api.js  qr.js  rsvp.js  buscar.js  telefono.js  panel-i18n.js  animacion.js  responsive.js
│   │     logo_parteydetalles.png  favicon.ico
│   └─ fondos/                       biblioteca de fondos predeterminados (jpg + miniaturas + catalogo.json)
├─ ignacioysuly/ miliyneville/ moaniyjavier/   UNA CARPETA POR EVENTO                   ← SE SUBE
│   ├─ index.html                    invitación: portada del sobre + diseño de Canva (+ RSVP integrado o en ventana)
│   ├─ invitacion.html               exportación de Canva (o invitacion_es.html / invitacion_en.html y páginas extra)
│   ├─ en/index.html                 (opcional, eventos bilingües) vista previa en inglés que redirige a ../?lang=en
│   ├─ rsvp.html                     RSVP directo (plantilla única, igual en todos los eventos)
│   ├─ favicon.ico  miniatura.jpg    icono y vista previa al compartir el enlace
│   └─ assets/                       imágenes y tipografías del evento (+ rsvp_logo.png y rsvp_fondo_*.jpg opcionales)
└─ v1_doc/                           DOCUMENTACIÓN, SQL Y HERRAMIENTAS DE v1               ← NO SE SUBE
    ├─ LEEME.md  AGENTS.md  FUNCIONES.md  HISTORIA.md  MAPA_DE_ARCHIVOS.md  VERSIONES.md  CAMBIOS.md
    ├─ _supabase/                    00_reiniciar.sql · 01_esquema.sql · 02_reporte_diario.sql · 03_plantillas_correo.md
    │    └─ functions/generar-mensaje/index.ts      (función de IA, opcional)
    └─ _herramientas/                generar_sobre.py · generar_portada_*.py · generar_fondos.py · optimizar_assets.py · verificar_rutas.py
```
**Una versión = dos carpetas hermanas**: el motor `vN/` (que se sube) y su `vN_doc/` (que no). Cuando exista una v2 habrá `v2/` y `v2_doc/`; la `v1` seguirá intacta (ver `VERSIONES.md`).

**Dentro de la carpeta de un evento, no subir:** `notas.txt` (notas internas con datos sensibles) ni las carpetas `<evento>_originales/` que crea `optimizar_assets.py` como copia de seguridad.

---

## 5. Qué leer según lo que necesites
| Necesito… | Leer |
|---|---|
| Entender el proyecto, instalarlo, publicarlo, crear un evento | este archivo |
| Saber **todo lo que el sistema hace** y dónde se configura cada cosa | `FUNCIONES.md` |
| Saber **por qué** las cosas son como son y qué problemas ya se resolvieron | `HISTORIA.md` |
| Trabajar con un **asistente de IA** (o llegar sin contexto): reglas y flujo | `AGENTS.md` |
| Saber **qué archivo llama a cuál**, qué rutas están escritas a mano y qué tocar si muevo o renombro algo | `MAPA_DE_ARCHIVOS.md` |
| Saber **qué se puede editar y qué no**, y cómo se crea una v2 sin romper lo existente | `VERSIONES.md` |
| Ver **qué cambió** desde el punto de partida v1.1.0 | `CAMBIOS.md` |

---

## 6. Requisitos
- **Supabase**: una cuenta y un proyecto (base de datos + autenticación).
- **Hosting estático con HTTPS** (por ejemplo GitHub Pages, Netlify o el de tu dominio). HTTPS es necesario para la recepción sin señal y para copiar al portapapeles. Funciona en un dominio propio o en una subcarpeta (`usuario.github.io/repo/`): las rutas se calculan solas.
- **Resend** (opcional): envía los correos de acceso al panel y el reporte diario.
- **Google AI Studio** (opcional): clave para «Redactar con IA» los mensajes de WhatsApp.
- **Python 3** (solo para las herramientas; cada una indica sus librerías).
- **Conexión a Internet en el navegador**: las páginas cargan de CDN Tailwind (panel), supabase-js, SheetJS (Excel), jsQR (recepción) y la tipografía Montserrat (Google Fonts).

---

## 7. Instalación desde cero
Las rutas `v1_doc/…` son relativas a la raíz del sitio.

1. **Crea un proyecto en Supabase.**
2. **Base de datos** (Supabase › SQL Editor):
   1. Si el proyecto ya tuvo una instalación anterior, ejecuta primero `v1_doc/_supabase/00_reiniciar.sql` (**borra** todo lo de este sistema).
   2. **Antes de ejecutar `01_esquema.sql`**, revisa su tabla `_ajustes` (cerca del inicio). Trae la dirección de Parte y Detalles; cámbiala si tu dominio es otro:
      - `url_sitio` → `https://TU-DOMINIO`
      - `url_panel` → `https://TU-DOMINIO/v1/panel.html` (es el botón «Abrir panel» de los correos del reporte)
      - `remitente` → el remitente verificado en Resend

      Estos valores solo se guardan la primera vez; para cambiarlos después: `update public._ajustes set valor = '…' where clave = 'url_sitio';` (y lo mismo con las otras claves).
   3. Ejecuta `01_esquema.sql`. Prueba: `select public._codigo_de((select id from proyectos where slug='ignacioysuly'), 'Juan Pérez', 0);` debe devolver **YZCD**.
   4. Supabase › *Integrations → Cron* → **Enable**. Luego ejecuta `02_reporte_diario.sql`.
3. **Llaves** → edita `v1/assets/pyd-config.js`:
   - `SUPABASE_URL` = *Project URL* y `SUPABASE_ANON` = *Publishable key* (`sb_publishable_…`), en *Project Settings → API Keys*. También sirve la clave «anon» antigua (`eyJ…`). Esta clave **no es secreta** (cualquier navegador la ve): la seguridad la dan las reglas de acceso (RLS) del SQL.
   - Los datos del crédito «Hecho con amor» (`WEB`, `INSTAGRAM`, `TIKTOK`, `WHATSAPP`) están en el mismo archivo.
   - En el `index.html` de cada evento, cambia también `<link rel="preconnect">` por tu *Project URL*.
4. **Correo (Resend)**: verifica tu dominio, crea una API key y:
   - *Authentication → Emails → SMTP Settings*: host `smtp.resend.com`, puerto `465` (o `587`), usuario `resend`, contraseña = la API key, remitente `no-reply@TU-DOMINIO`.
   - En el SQL Editor: `select vault.create_secret('re_TU_API_KEY', 'resend_api_key');` (lo usa el reporte diario).
   - Pega las plantillas de `03_plantillas_correo.md` en *Authentication → Emails → Templates*.
5. **Autenticación** (*Authentication → URL Configuration*): *Site URL* = `https://TU-DOMINIO` y, en *Redirect URLs*, `https://TU-DOMINIO/v1/panel.html`. En *Sign In / Providers* **activa «Allow new users to sign up»** (lo usan los enlaces de registro; una cuenta sin enlace no obtiene ningún permiso). Opcional: desactiva *Confirm email* para que las cuentas queden listas al instante; si lo dejas activo, pega también la plantilla *Confirm signup*.
6. **Tu usuario administrador**: *Authentication → Users → Add user* (marca *Auto Confirm*) y en el SQL Editor:
   `insert into public.miembros (email, proyecto_id, rol) values ('tu-correo@…', null, 'admin');`
7. **IA (opcional)**: crea una API key en Google AI Studio → Supabase › *Edge Functions → Deploy new function → Via Editor* con nombre `generar-mensaje` (pega `v1_doc/_supabase/functions/generar-mensaje/index.ts`) → *Secrets*: `AI_API_KEY` (y, opcional, `AI_MODELS` con la lista de modelos en orden de preferencia).
8. **Verifica y sube** (sección 8).
9. **Prueba rápida:** abre `https://TU-DOMINIO/v1/panel.html` e ingresa con tu usuario; abre `https://TU-DOMINIO/ignacioysuly/rsvp.html` y comprueba que aparece el formulario sin avisos de error (ver sección 12 si aparece alguno).

---

## 8. Publicar y actualizar
1. **Comprueba las rutas** (tarda un segundo y no necesita instalar nada): `python v1_doc/_herramientas/verificar_rutas.py` debe terminar en **«✓ Todas las referencias existen»**. Hazlo antes de cada subida y siempre que muevas o renombres algo.
2. **Sube a la raíz del hosting**: la carpeta `v1/` y las carpetas de los eventos. **No subas** `v1_doc/`, `notas.txt` ni `*_originales/`.
3. **Si cambió el SQL**, vuelve a ejecutar `01_esquema.sql`: es idempotente (puedes repetirlo; no borra datos). Ejecuta siempre el de la **versión más reciente**, nunca el de una anterior encima (ver `VERSIONES.md`).
4. **Recepción sin señal**: si cambias la lista de archivos de `v1/sw-recepcion.js`, sube su número `VERSION`; así los celulares descargan la lista nueva.
5. **No edites `v1/`** para ajustar un evento. Lo propio de cada evento va en su carpeta (su `index.html` y su `CONFIG`). Si un cambio exige tocar el motor, se hace en la versión siguiente (`VERSIONES.md`).

---

## 9. Tareas frecuentes

### 9.1 Crear un evento nuevo
1. En el panel (`/v1/panel.html`): selector de evento → **＋ Nuevo evento**. El *identificador* será el nombre de la carpeta.
2. *Configuración › Accesos › Enlaces de registro*: crea un enlace **Novios** y envíaselo (cada persona crea su cuenta con él). Los novios pueden crear después enlaces **Staff** para su recepción.
3. Crea la carpeta `/<identificador>/` en el sitio con:
   - `rsvp.html`: cópialo **tal cual** del de otro evento (plantilla única; ya apunta a `../v1/…`).
   - `index.html`: copia el de `ignacioysuly` y adapta: el `<title>`, las etiquetas `og:title`, `og:description` y `og:image` (son la vista previa al compartir el enlace; `og:image` lleva la dirección **absoluta** de `miniatura.jpg` con tu dominio y el identificador del evento) y su bloque `CONFIG` (ver 9.2). Las rutas al motor (`../v1/assets/…`) no cambian.
   - `invitacion.html` (exportación de Canva) y `assets/` con sus imágenes y tipografías. Opcionales: `rsvp_logo.png` y `rsvp_fondo_*.jpg`.
4. `python v1_doc/_herramientas/verificar_rutas.py`.

### 9.2 Diseño de Canva nuevo o re-exportado
Cada exportación de Canva cambia los nombres de clases CSS y puede cambiar los ids de los elementos. En el `index.html` del evento (bloque `CONFIG`):
- `canva: { selectorPagina, selectorTexto }` → las dos clases CSS de *esa* exportación (se leen con el inspector del navegador).
- `anim` → qué elementos se animan y cómo. Está dividido en dos mitades (`a`: antes de la sección del RSVP; `b`: después) y cada una tiene listas de ids por efecto (`fundido`, `zoom`, `izquierdaADerecha`, `alejar`…) y la lista `textos` (aparición letra por letra o palabra por palabra). Si un id ya no existe, la consola del navegador avisa («[animacion] N id(s) no existen…») y, desde la consola, `Animacion.listarIds(<raíz>)` imprime los ids disponibles con su texto.
- `seccionRsvp`, `contador`, `regalos`, `enlaces`, `sobre`: la sección de Canva que se reemplaza por el RSVP, la fecha de la cuenta regresiva, la tarjeta de regalos (con las cuentas bancarias), los enlaces de los botones y los tiempos del sobre; todos propios de cada diseño.
Después, `python v1_doc/_herramientas/optimizar_assets.py <evento>` (ver 11) y `verificar_rutas.py`.

### 9.3 Fondos del RSVP (Panel › Configuración › Tarjeta › Fondos del RSVP)
Tres fondos: **página** (`rsvp.html`), **formulario** y **tarjeta**. Cada uno acepta:

| Opción | Valores | Notas |
|---|---|---|
| Tipo | Color · Imagen · Transparente | |
| **Opacidad** | 0–100 % | del color o de la imagen; deja ver lo que hay detrás |
| **Imagen** | «Mi imagen» (`/<evento>/assets/rsvp_fondo_background`, `rsvp_fondo_formulario` o `rsvp_fondo_tarjeta`, en `.jpg` o `.png`) o una de la **biblioteca** (`v1/fondos/`, 10 texturas reales en blanco neutro: papeles, telas, mármol y relieves) | |
| **Filtro de color** (solo imagen) | color + intensidad 0–100 % | tiñe la imagen multiplicando el color sobre ella: con 100 % el blanco toma el color elegido y el relieve se conserva. 0 % = la imagen tal cual. Así una textura sirve para cualquier paleta |
| **Zoom** | 100–300 % | 100 % = cubre todo el recuadro |
| **Horizontal / Vertical** | 0–100 % | 50 = centrado; elige qué parte se ve; el zoom crece desde ese punto |

Se guarda en `tarjeta.fondos.<pagina|formulario|tarjeta>` = `{ tipo, color, opacidad, origen: 'evento'|'preset', preset, zoom, pos_x, pos_y, filtro, filtro_fuerza }`; el color de la tarjeta va en `tarjeta.colores.papel`. Con opacidad menor a 100 %, la imagen de la tarjeta que se descarga o comparte se guarda sobre blanco.
**Imágenes propias de cada evento** (`/<evento>/assets/`): `rsvp_logo.png` (PNG transparente, ~600 px de ancho), `rsvp_fondo_background` (vertical, 1080×1920), `rsvp_fondo_formulario` y `rsvp_fondo_tarjeta` (proporción 5×7, p. ej. 1000×1400). **Esos nombres son fijos**: el motor los busca por nombre.
**Biblioteca**: `v1/fondos/<id>.jpg` (1200×1600) + `th_<id>.jpg` (miniatura) + `catalogo.json`; se genera con `generar_fondos.py` a partir de las fotos de `v1_doc/_herramientas/fondos_fuente/` y una imagen agregada al catálogo aparece sola en el panel.

**Colores del formulario**: *Texto* y *Texto suave* (Tarjeta › Colores) pintan también el frente del RSVP (preguntas, ayudas, contador, fechas), no solo la tarjeta.

### 9.4 Renombrar o mover archivos sin romper nada
El motor sabe dónde está porque `pyd-config.js` mira su propia ubicación (deduce `BASE` y `SITIO`).
1. Mueve o renombra lo que quieras.
2. `python v1_doc/_herramientas/verificar_rutas.py` → muestra, con archivo y número de línea, cada llamada que ya no apunta a nada.
3. Corrige esas líneas. Dónde puede haber rutas escritas a mano: `MAPA_DE_ARCHIVOS.md` § 4.
4. Si renombraste algo que el código busca **por nombre** (`qr.js`, `rsvp.js`, `fondos/`, el logo, `panel.html`, `staff.html`), cámbialo también en `pyd-config.js › P.RUTAS` (es el único registro).
5. Si cambiaste el nombre de la **carpeta del motor** (`v1`): actualiza *Redirect URLs* de Supabase, el ajuste `url_panel` de `_supabase/01_esquema.sql` (y ejecútalo) y sube `VERSION` de `sw-recepcion.js`.
6. Abre en el navegador un evento, su `rsvp.html` y el panel.

---

## 10. Funciones para novios y administradores

### 10.1 El panel
Pestañas de *Configuración* del evento: **General** (nombre del evento, identificador, enlaces de la invitación y del RSVP directo —y sus versiones en inglés en eventos bilingües—, fecha límite del RSVP, pases máximos por invitado, si se permiten registros nuevos sin código, idioma es/en/bilingüe, país por defecto de los teléfonos, evento activo y crédito; el nombre, los enlaces, el identificador, el estado y el crédito solo los cambia el administrador), **Formulario RSVP** (preguntas adicionales, qué se pregunta —pases, acompañantes, mensaje—, logo, tamaño de letra, mostrar o no las fechas de respuesta, tarjeta con QR y botón «Voltear tarjeta»), **Tarjeta** (textos, colores, fondos, código QR, evento para «Agregar al calendario»), **WhatsApp** (mensaje predeterminado, plantillas, redacción con IA), **Reporte diario** y **Accesos**.
Además, la lista principal permite buscar, filtrar (filtros agrupados con contador), ver indicadores, la fecha del evento con cuánto falta, la **✨ Historia** del evento (presentación animada con los KPI), agregar, editar y eliminar invitados, importar y exportar Excel y enviar la invitación por WhatsApp. El panel está en español y en inglés (lo que escribe el usuario no se traduce).

### 10.2 Excel como respaldo (exportar → importar)
**Exportar** baja el respaldo de **todos** los invitados (con un filtro activo, el panel pregunta si exportar todos o solo los visibles). El archivo tiene tres hojas: **Invitados** (para leer y editar), **Evento** (datos del respaldo) y **Respaldo** (técnica: todos los datos de cada invitado).
**Importar** detecta el respaldo y ofrece **Restaurar**: muestra una vista previa de cuántos invitados son nuevos, se actualizan (campo por campo) o ya están iguales, y las filas con error.
- Se restaura, por invitado: nombre, tratamiento, código (los enlaces siguen funcionando), categoría, asistencia, pases asignados y confirmados, acompañantes, respuestas del formulario, mensaje a los novios, respuesta de los novios, mesa, WhatsApp, WhatsApp enviado, ingresos de recepción, vistas y fechas (con hora exacta), ediciones y origen.
- **Descargar antes un respaldo del estado actual** (marcado por defecto) guarda `…_antes_de_restaurar_….xlsx` por si hay que volver atrás.
- **Dejar el evento exactamente como el respaldo** (solo respaldos *completos*) además elimina los invitados que no estén en el archivo; exige la copia previa y se desactiva si hay filas con error.
- **Importar solo la hoja Invitados** es el flujo clásico de edición en Excel (mesas, teléfonos, categorías…). Úsalo si **editaste** esa hoja: la restauración lee la hoja Respaldo.
- Un respaldo se puede restaurar en otro evento (avisa; los códigos se conservan). Si dos invitados intercambian nombre o código, la base lo rechaza y esa fila se informa.
- **No incluye**: el historial de cambios (queda en la base y alimenta el reporte), la configuración del evento ni los accesos. Para un respaldo completo en JSON existe la función SQL `admin_respaldo` (se ejecuta desde el SQL Editor). El respaldo diario automático con GitHub de versiones anteriores **no forma parte de este paquete**.

### 10.3 Reglas de búsqueda (panel y recepción)
1. Cada palabra escrita debe aparecer en algún campo, en cualquier orden («Martin Picasso» = «Picasso Martin»). Si ningún invitado las tiene todas, se muestran los que tienen al menos la mitad y se avisa «coincidencias parciales».
2. Por palabra vale la mejor coincidencia: exacta › inicio de palabra › nombre sin espacios (Delacruz, Ekon) › fonética (v/b, z/s/ce, ll/y, h muda, qu/k) › error de tipeo (1 letra desde 4 letras, 2 desde 7). Se ignoran tildes, mayúsculas, guiones y apóstrofos.
3. Peso del campo: nombre › acompañantes › categoría › respuestas del formulario (también por su pregunta: «alergias» lista a quienes la respondieron) › mensajes. Código exacto y mesa exacta («mesa 5») van primero; el teléfono se busca por sus dígitos (desde 4).
4. A igualdad: nombre idéntico › mismas palabras en otro orden › nombre que empieza igual › palabras en el mismo orden › todas en el nombre › nombre más corto › alfabético.
5. Si la coincidencia no está en el nombre, la fila muestra dónde se encontró (p. ej. *Acompañantes: Ana Ruiz*).
6. En el RSVP del invitado se aplica la misma lógica solo sobre el nombre: si hay un único invitado que coincide, se le reconoce directamente; si no, se sugieren hasta 5 nombres (si el evento permite sugerencias).

### 10.4 WhatsApp y «Mis plantillas»
Al pulsar el icono de WhatsApp de un invitado se elige el mensaje (el predeterminado, una plantilla sugerida o una de *Mis plantillas*) y se ve su vista previa con el nombre, el enlace y los pases de ese invitado. En eventos bilingües, el enlace, los pases y la fecha van **en el idioma del invitado** y el panel recuerda la última plantilla elegida **por idioma** (ver 10.10). **Mis plantillas** son 5 espacios fijos: *guardar* el mensaje actual, *usar* (lo carga en el editor) y *vaciar*; se guardan al instante. «Redactar con IA» necesita la función opcional de la sección 7.

### 10.5 Reporte diario por correo
Si se activa (pestaña *Reporte diario*), envía un resumen a los destinatarios elegidos a la hora indicada, **solo los días en que algún invitado respondió, cambió su respuesta o dejó un mensaje**. Requiere Resend y el cron de Supabase (sección 7).

### 10.6 Accesos y enlaces de registro
El administrador crea enlaces **Novios**; los novios crean enlaces **Staff** para su evento. La persona abre el enlace (`/v1/panel.html?alta=TOKEN`), crea su cuenta con correo y contraseña y recibe el acceso automáticamente. Cada enlace tiene un número de usos y una vigencia.

### 10.7 Crédito «Hecho con amor ♥ por Parte y Detalles»
*Configuración › General* (solo administrador):

| Modo | Comportamiento |
|---|---|
| **Discreto** (por defecto en eventos nuevos) | Un corazón pequeño en la esquina, solo al llegar al final; al tocarlo muestra el crédito (una línea) y se cierra solo. |
| **Flotante** | Píldora de una línea abajo: aparece solo al llegar al final del scroll y desaparece al subir (hasta volver a bajar). |
| **Al final de la página** | Línea estática después del contenido. |
| **No mostrar** | Sin crédito. |

Desde v1.1 los eventos **nuevos** nacen con el modo *Discreto* (el panel lo envía al crear el evento y es el valor por defecto de la columna); los eventos existentes conservan el modo que tenían. Una página puede desactivarlo con `window.PYD_SIN_CREDITO = true`. En el panel y en recepción siempre va al final.

### 10.8 Recepción sin señal
- La primera vez debe abrirse **con señal** (descarga la página, las librerías y la lista). Después abre aunque no haya Internet.
- Arriba se ve el estado: *En línea*, *Sin conexión · datos de las 19:42* o *N ingresos por enviar* (los ingresos guardados muestran ⏳).
- Los ingresos sin señal quedan en cola con su hora real y se envían solos al volver la conexión; si dos celulares registran al mismo invitado, gana el registro más reciente.
- Si la sesión venció sin señal, el acceso ofrece **Usar la lista guardada**.
- Cerrar sesión borra la lista y la cola del celular (avisa si quedan ingresos sin enviar). La lista guardada vence a los 4 días.

### 10.9 Evento desactivado
*Configuración › General › Evento activo* (solo administrador). Desactivado, el RSVP sigue mostrando nombres, datos del invitado y su tarjeta, pero queda en solo lectura con el aviso «Las confirmaciones para este evento ya están cerradas».

### 10.10 Eventos bilingües: idioma de cada invitado
1. *Configuración › General › Idioma del RSVP* = **Bilingüe**. El primer idioma es el principal (español).
2. A los invitados en inglés agrégales la categoría **Inglés** (el modal *Importar* lo explica y la plantilla de Excel trae una fila de ejemplo) (también valen `English` o `EN`; en Excel, en la columna *Categoría*: «Amigos, Inglés»). Sin etiqueta, el invitado va en el idioma principal. La categoría sigue sirviendo para filtrar: el filtro «Inglés» lista a todos.
3. Con eso, su `{link}`, su `{link_rsvp}`, el QR de su ficha, `{pases}` («2 seats») y `{fecha_limite}` salen en inglés. La ficha y la ventana de WhatsApp muestran el idioma del invitado.
4. **Vista previa en inglés al compartir** (opcional, administrador): si el evento tiene la página `/<evento>/en/`, escribe su dirección en *Link de la invitación en inglés* (p. ej. `https://bodas.parteydetalles.com/moaniyjavier/en/`). Sin ese link se usa el principal con `?lang=en`: la invitación se ve en inglés, pero la vista previa de WhatsApp sale en el idioma principal (WhatsApp no ejecuta JavaScript).
5. Para el mensaje en inglés usa la sugerida **«We're getting married! · English»** (el panel la propone sola para los invitados en inglés) o guarda una propia en *Mis plantillas*; el panel recuerda la última elegida para cada idioma. Si el invitado tiene tratamiento en español («Señor»), déjalo vacío o escríbelo en inglés («Mr.»).
6. Otros idiomas (alemán, francés…): ver `FUNCIONES.md` § 6, «Agregar un idioma nuevo».

---

## 11. Herramientas
Están en `v1_doc/_herramientas/`, **no se suben al hosting** y encuentran solas la raíz del sitio, así que se pueden ejecutar desde cualquier carpeta. Ejemplos desde la raíz:

| Herramienta | Para qué | Librerías |
|---|---|---|
| `verificar_rutas.py` | Comprueba que todas las llamadas entre archivos apunten a algo que existe (ver 8 y 9.4). | ninguna |
| `optimizar_assets.py <evento>` | Aligera las imágenes y tipografías de un evento sin cambiar su aspecto. | `pillow numpy scipy fonttools brotli beautifulsoup4 lxml` |
| `generar_sobre.py [pieza …]` | Dibuja las piezas del sobre y el título de la portada. | `numpy pillow scipy` |
| `generar_portada_miliyneville.py <originales> <assets>` | Piezas de la portada de `miliyneville` (paisaje, cuerpo del sobre, solapa exterior e interior, sello) a partir de los PNG de Canva. | numpy pillow scipy |
| `generar_portada_moaniyjavier.py <originales> <assets> [pieza …]` | Piezas del sobre de **doble puerta** de `moaniyjavier` (puertas exterior e interior, interior del sobre, tarjeta, adorno, sello, título, fondo). Plantilla para otros sobres «tipo puerta». | numpy pillow scipy |
| `generar_fondos.py` | Regenera la biblioteca de fondos predeterminados. | `numpy pillow scipy` |
| `contrastar_telefonos.py` | (v1.3.1) Verifica `telefono.js` contra libphonenumber de Google. | `phonenumbers openpyxl` + Node |
| `../_demo/generar_demo_josephymary.py` | (v1.3.3) Genera el evento de demostración «Joseph & Mary» (120 invitaciones, 250 pases) y `simulador_josephymary.html` (simulador con botones; ver `_demo/LEEME_DEMO.md`). | `openpyxl` |
| `respaldo_csv.py descargar \| convertir \| resumen` | Respaldos en CSV de todos los eventos (ver abajo). | ninguna (openpyxl para convertir .xlsx) |

**`optimizar_assets.py`** (≈ 1,5 min): hace una copia en `<evento>_originales/`, convierte lo que corresponda (PNG opacos → JPG; PNG con transparencia y textura → WebP; iconos de línea → PNG de 256 colores sin pérdida; imágenes mayores de lo que se llega a ver → a su escala; tipografías → woff2 solo con letras latinas), **corrige las referencias** en todas las páginas `.html` del evento (salvo `rsvp.html`) y escribe en `index.html` las tipografías de la portada (entre `@@FUENTES-PORTADA@@`). Cada conversión se mide (PSNR/SSIM) y, si no cumple o el resultado pesa más, el archivo se deja como estaba. Es repetible: ejecútalo cada vez que re-exportes Canva o regeneres el sobre. No toca `logo_portada*` ni `rsvp_logo*`. Las piezas del sobre pasan de PNG a **WebP**, que requiere Safari/iOS 14 o más nuevo; si prefieres PNG, no lo ejecutes sobre esas piezas (el sobre vuelve a pesar unos 2,4 MB). Umbrales al inicio del script: `PSNR_WEBP`, `SSIM_PNG_A_JPG`, `ESCALERA_JPG`, `Q_WEBP`.

**`generar_sobre.py`**: lee de `ignacioysuly/assets/` (otro evento: `ASSETS=<ruta>/assets python generar_sobre.py`) y escribe en `v1_doc/_herramientas/salida/`; copia luego las piezas al `assets/` del evento. Sin argumentos genera todo (~1 minuto); con nombres (`fondo`, `frente`, `solapa_frontal`, `solapa_reverso`, `tarjeta`, `sello`, `logo_portada`) solo esas.
- **Título:** reemplaza `logo_portada.png` (tinta oscura sobre fondo liso) y ejecuta `generar_sobre.py logo_portada`. El texto alternativo sale de `CONFIG.sobre.nombres` y de `TXT.cab`.
- **Colores o forma:** `PALETA` y la geometría están al inicio del script. Si cambias la altura de la solapa (`FH`), cambia también `top` y `height` de `.solapa` y `.solapa-rev` en `index.html` (FH / 556 = 73 %); si cambias la tarjeta (`CARD_W`, `CARD_H`), mantén su proporción en `.tarjeta`.

**`respaldo_csv.py`** (herramienta interna del administrador): `descargar [slug …]` baja de Supabase proyectos, invitados, historial, miembros y enlaces con la llave **service_role** (variables `SUPABASE_URL` y `SUPABASE_SERVICE_KEY`, o un archivo `.env` junto al script; esa llave es secreta y nunca va en el sitio). `convertir archivo.xlsx|.json …` hace lo mismo a partir de los respaldos que exporta el panel o de `admin_respaldo`, sin conexión. `resumen [carpeta]` recalcula la tabla por evento. Salida en `v1_doc/_backups/AAAAMMDD-HHMM/`: `resumen.csv` y, por evento, `invitados.csv`, `historial.csv`, `proyecto.json` (UTF-8 con BOM: Excel lo abre bien). **`v1_doc/_backups/` contiene datos personales: no se sube.**

**`generar_fondos.py [carpeta_salida] [id …]`**: lee las fotos de `fondos_fuente/<id>.jpg|png` y escribe en `v1/fondos/`. A cada una le recorta los márgenes, le quita la iluminación desigual de la foto, la pasa a **gris neutro** con el mismo blanco de base (`BLANCO_BASE`) y un relieve tenue (contraste máximo por textura), y la lleva a 1200 × 1600 (ampliando poco o repitiéndola sin costuras). El color lo pone luego el filtro del panel. Para agregar una textura: copia la foto a `fondos_fuente/` con su id como nombre, agrégala a `CATALOGO` en el script y ejecútalo. Para regenerar solo algunas, indica también la carpeta de salida.

---

## 12. Si algo falla
**El RSVP no carga.** Debajo del aviso aparece el motivo técnico entre paréntesis (y en la consola del navegador):

| Mensaje | Causa |
|---|---|
| falta configurar … pyd-config.js | No se editaron `SUPABASE_URL` / `SUPABASE_ANON`. |
| Supabase rechazó la llave | La llave no es la *Publishable key* del proyecto. |
| no existe la función rsvp | Falta ejecutar `01_esquema.sql`. |
| evento «x» no encontrado | La carpeta no coincide con el identificador del evento. Usa `?p=identificador` o `window.BODA_PROYECTO`. |

**Otros síntomas**
| Síntoma | Qué revisar |
|---|---|
| `verificar_rutas.py` lista referencias rotas | Corrige esas líneas (9.4). Si el aviso es «mezcla motores», una página carga JavaScript de dos versiones distintas. |
| El enlace de un correo de acceso no abre el panel | La dirección del panel debe estar en *Authentication › URL Configuration › Redirect URLs* (sección 7, paso 5). |
| Un correo no llega o falla | Supabase › *Logs → Auth* muestra el error exacto; revisa también la configuración de Resend (paso 4). |
| «Este correo no tiene acceso al panel» | La persona no tiene fila en `miembros`: debe usar un enlace de registro o que el administrador le dé acceso (10.6). |
| El reporte diario no se envía | Falta la clave `resend_api_key`, el cron habilitado, o no hubo cambios ese día (10.5). |
| «Redactar con IA» no responde | Falta desplegar la función `generar-mensaje` o su secreto `AI_API_KEY`. |
| Sale «Reintentar» y la invitación no carga | La página se abrió como archivo (`file:///…`): el navegador bloquea la lectura de la exportación de Canva. Prueba con un servidor local (`python -m http.server 8000` en la raíz y `http://localhost:8000/<evento>/`). En el hosting: revisa en la consola si la exportación da 404 (no se subió). |
| El link de un invitado en inglés muestra la vista previa en español | Falta la etiqueta *Inglés* en su categoría, el evento no es bilingüe o falta el *Link de la invitación en inglés* (10.10). WhatsApp guarda la vista previa de cada URL: prueba con un link nuevo. |
| Imágenes del evento no aparecen tras optimizar | Ejecuta `verificar_rutas.py`: suele ser una extensión cambiada (`.png` → `.webp`/`.jpg`) sin su referencia. |

---

## 13. Lo que esta documentación no cubre
- **Cómo exportar el diseño desde Canva** hasta dejar `invitacion.html` y `assets/` (el evento `ignacioysuly` conserva unas notas de trabajo con ese procedimiento en `notas.txt`, que no es documentación y no debe publicarse).
- **Costos y límites de los planes** de Supabase, Resend y del hosting.
- **El respaldo diario automático con GitHub** que existía en versiones anteriores: no está en este paquete.
