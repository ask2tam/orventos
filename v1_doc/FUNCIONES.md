# Funciones del sistema · v1.3.0 (punto de partida v1.1.0)

Este documento reúne **todo lo que el sistema sabe hacer hoy**, ordenado por pieza y no por fecha. Reemplaza al historial por versiones (3.x, «carril v4», 1.0.0): cada función aparece una sola vez, en su forma actual, con **dónde se configura** y **qué evento la usa como referencia** para copiarla.

- Para instalar y publicar: `LEEME.md`. · Para saber qué archivo llama a cuál: `MAPA_DE_ARCHIVOS.md`.
- Para saber por qué las cosas son como son: `HISTORIA.md`. · Reglas para asistentes de IA: `AGENTS.md`.

**Contenido**
1. [Mapa rápido](#1-mapa-rápido) · 2. [Invitación web](#2-invitación-web-evento-indexhtml) · 3. [RSVP](#3-rsvp-rsvpjs--rsvphtml) · 4. [Panel](#4-panel-de-invitados-v1panelhtml) · 5. [Recepción](#5-recepción-v1staffhtml) · 6. [Idiomas](#6-idiomas) · 7. [Base de datos](#7-base-de-datos-supabase) · 8. [Herramientas](#8-herramientas-v1_doc_herramientas) · 9. [Límites conocidos](#9-límites-conocidos)

---

## 1. Mapa rápido
| Pieza | Archivos | ¿Compartida o de cada evento? |
|---|---|---|
| Invitación web (sobre + diseño de Canva) | `<evento>/index.html` + exportaciones de Canva (`invitacion*.html`) + `<evento>/assets/` | **de cada evento** (se copia y adapta) |
| Escalado y animaciones del diseño de Canva | `v1/assets/responsive.js`, `v1/assets/animacion.js` | compartida |
| Lectura del invitado y conexión con Supabase | `v1/assets/boda-api.js`, `v1/assets/pyd-config.js` | compartida |
| RSVP (formulario + tarjeta con QR) | `v1/assets/rsvp.js`, `v1/assets/qr.js` + `<evento>/rsvp.html` (plantilla única) | compartida |
| Panel de invitados | `v1/panel.html` (+ `buscar.js`, `telefono.js`, `panel-i18n.js`) | compartida |
| Recepción | `v1/staff.html`, `v1/sw-recepcion.js` | compartida |
| Datos | Supabase (`v1_doc/_supabase/*.sql`) | compartida |

**Eventos de referencia** (cada uno muestra un modelo distinto; para un evento nuevo, copia el más parecido):

| Evento | Idioma | Portada | Después de abrir | RSVP | Extras |
|---|---|---|---|---|---|
| `ignacioysuly` | es / en (bilingüe por navegador) | sobre clásico con solapa «euro flap» | botón «Ver invitación» | **integrado** en una sección de Canva | tarjeta de regalos que gira con cuentas bancarias |
| `miliyneville` | solo inglés | paisaje a pantalla completa + sobre con solapa y **bolsillo** | **automático**: la tarjeta se lee y la cámara entra con ella | página directa `rsvp.html` | música, tarjetas que giran (Optional Activities, 6 FAQs) |
| `moaniyjavier` | es + en (**por invitado**) | sobre de **doble puerta** | botón «Ver invitación» | **en ventana** (`rsvp.html` en un iframe) | guía de la ciudad en ventana (4 páginas de Canva por idioma), sin música |

---

## 2. Invitación web (`<evento>/index.html`)
Todo lo de esta sección vive en el `index.html` de cada evento: se configura en su bloque `CONFIG` (al inicio del script) y en su CSS. El motor solo aporta `responsive.js`, `animacion.js`, `boda-api.js` y `pyd-config.js`.

### 2.1 Carga en dos tiempos («carga rápida real»)
- **Indispensable** (bloquea el anillo de progreso): las piezas del sobre, las 1–3 tipografías de la portada (`document.fonts.load`) y los datos del invitado (`BODA.invitado`, con tope `DATOS_MAX_MS` = 2,5 s; si Supabase tarda, la tarjeta se completa sola cuando llegan).
- **En segundo plano**, con el sobre ya visible: la exportación de Canva, sus 2 primeras secciones de imágenes y sus tipografías. El resto de imágenes va con `loading="lazy"`.
- **A pedido**: lo que solo se usa si el invitado lo abre (RSVP en ventana, guía de la ciudad, `qr.js`/`rsvp.js` cuando el RSVP está integrado).
- El anillo muestra **progreso real** (pesos en `PESO`), dura al menos `MIN_MS` y tiene un tope `LIMITE_MS`.
- Si el invitado toca «Ver invitación» antes de que termine la carga, el botón parpadea y entra apenas está lista; si falla, dice «Reintentar».
- Medición de referencia (ignacioysuly, 4G): sobre visible en 2,3 s con 0,39 MB (antes 12,1 s y 12,1 MB).

### 2.2 Portada a pantalla completa en Shadow DOM
- La portada se monta desde un `<template>` dentro de un **Shadow DOM**: ningún estilo de Canva la alcanza.
- Un «escenario» (`#stage`) del tamaño del lienzo de Canva (p. ej. 485 × 1072) se escala para que **la zona segura** (`CONFIG.sobre.zonaSegura`: título, sobre y pista) nunca se recorte; el fondo (papel o paisaje) cubre toda la pantalla. `maxAnchoPx` limita el tamaño en escritorio.
- Todo se ubica en **% del escenario** (o `cqw`, unidades del contenedor), así queda alineado en cualquier pantalla.
- El «filtro» del fondo de Canva (opacidad sobre un color, velo) se **hornea** en `portada_fondo.jpg` con la herramienta del evento.
- **Las animaciones de la portada se ven siempre**, aunque el sistema pida «reducir movimiento» (decisión de diseño, ver `HISTORIA.md`).

### 2.3 Tres modelos de sobre
| Modelo | Referencia | Piezas (generadas por) | Apertura |
|---|---|---|---|
| Solapa clásica («euro flap») | `ignacioysuly` | `generar_sobre.py` (frente, solapa exterior/reverso, tarjeta, sello, título) | el sello se desplaza, la solapa gira (cambio de cara a 90°), la tarjeta sube, la cámara se acerca |
| Solapa con bolsillo sobre paisaje | `miliyneville` | `generar_portada_miliyneville.py` (paisaje, cuerpo, solapa frente/dentro, sello) | igual, pero la tarjeta va **entre el interior y el bolsillo** (el bolsillo es el mismo cuerpo recortado con `clip-path`) |
| Doble puerta | `moaniyjavier` | `generar_portada_moaniyjavier.py` (puertas exterior/interior, base, tarjeta, adorno, sello, título) | el sello se despega y cae al borde inferior; **las dos puertas giran hacia afuera** dibujadas cuadro a cuadro en JS (cara, luz y sombra); la tarjeta se adelanta |

Comunes a los tres: el sello **late** («lub-dub») mientras espera; «TOCA PARA ABRIR» con un brillo que recorre las letras; tocar el sello, la pista o el sobre abre; los tiempos están en `CONFIG.sobre.tiempos` (o variables CSS `--d-*`/`--t-*`).

**Regla de los giros 3D** (solapas, puertas, tarjetas): la cara se cambia **a los 90°** con `visibility`, sin `backface-visibility` (Safari la ignora en algunos contextos y se ve el contenido en espejo); la cara trasera se refleja con `scaleX(-1)`.

### 2.4 Tarjeta del invitado
- Con `?to=CÓDIGO` se lee el invitado con `BODA.invitado(CÓDIGO)` (**una sola lectura**: también cuenta la «vista» en el panel). Muestra tratamiento (si el nombre no lo incluye ya), nombre y pases («Usted tiene reservado pase para N personas» / «You have a pass reserved for N people»; si ya confirmó: «Confirmaste tu asistencia para…»). Si respondió «no», no muestra pases.
- El nombre **se achica hasta caber en una línea**; si aún no cabe, pasa a dos.
- Sin código, con código inexistente o sin red: tarjeta genérica («Invitado especial», «You're Invited»…).
- `?pase=N` (registro nuevo) muestra N pases.

### 2.5 De la portada a la invitación
- **Con botón** «Ver invitación» (ignacioysuly, moaniyjavier): fundido de `CONFIG.salida.ms`; las animaciones de Canva empiezan en `revelarEn` del fundido.
- **Automático** (miliyneville): la tarjeta se queda `lectura` segundos (tocarla adelanta), y la cámara se acerca **al centro de la tarjeta con sobre y tarjeta juntos** mientras toda la portada se funde: el sobre nunca se ve vacío.

### 2.6 Diseño de Canva dentro de un Shadow DOM
Cada exportación de Canva se lee con `fetch`, se limpia y se monta en un Shadow DOM:
- se quitan los `<script>`, los iframes de terceros y los elementos de `CONFIG.quitar` (p. ej. un RSVP externo invisible sobre un botón);
- el CSS se adapta (`:root`/`html` → `:host`, `body` → `.__body`, y `prefers-reduced-motion` se anula);
- **los `@font-face` se sacan del Shadow DOM** y se escriben en el documento (Chrome los ignora dentro), y se **unen** por archivo (Canva declara un `@font-face` por peso apuntando al mismo archivo: el navegador lo bajaba hasta 11 veces);
- se quita `crossorigin` de las imágenes (evita descargarlas dos veces);
- se marca `lang` y `translate="no"` en la raíz (dentro del Shadow DOM no se heredan del `<html>`).
- **Las clases CSS de Canva cambian en cada exportación**: `CONFIG.canva.selectorPagina` y `selectorTexto` (se leen con el inspector).
- Una página abierta como archivo (`file://`) no puede leer la exportación: hay que probar con un servidor local (`LEEME.md` § 12).

### 2.7 Escalado (`responsive.js`)
`Responsive.montar(raiz, { anchoOriginal, anchoMaximo, modo, selectorPaginaCanva })` → `{ reajustar() }`. Modos: `ancho` (invitación: escala por ancho y la altura es la suma de las secciones), `contener` y `cubrir` (portadas de Canva).

### 2.8 Animaciones (`animacion.js`)
`Animacion.montar(raiz, opciones)` con listas de ids por efecto: `abajoArriba`, `arribaAbajo`, `izquierdaADerecha`, `derechaAIzquierda`, `fundido`, `zoom`, `alejar` (cámara que se aleja lentamente; foto inicial y final) y `textos` (`{ id, tipo: 'letras' | 'palabras', velocidad }`). Parámetros: `duracion`, `umbral`, `alejarZoom`, `alejarDuracion`, `alejarUmbral`, `selectorTexto`, `cuandoVisible`.
- **Criterio que se usa en los eventos** (natural, no al azar): primero sube la tarjeta o fondo de cada bloque, después su título (letra por letra) y su texto (palabra por palabra); los íconos se acercan (`zoom`); los adornos entran desde su lado; los botones al final; las fotos grandes con `fundido` o `alejar`. Los fondos de papel no se animan.
- Cada elemento termina en **su opacidad original de Canva** (no en 1).
- Si un id no existe, la consola avisa; `Animacion.listarIds(raiz)` imprime los ids con su texto. En eventos con dos exportaciones (es/en), las listas se filtran a los ids que existen en cada una.
- Se anima siempre, aunque el sistema pida «reducir movimiento».

### 2.9 Cuenta regresiva propia
Reemplaza el iframe de Canva/tickcounter (sin marca ni publicidad): se dibuja dentro del recuadro que Canva reservó (800 × 200 px escalados), con la tipografía del diseño, «:» entre grupos y etiquetas en el idioma (DÍAS · HORAS · MINUTOS · SEGUNDOS / DAYS · HOURS · MINUTES · SECONDS). Configuración: `CONFIG.contador = { id, fecha }` (fecha con zona horaria, p. ej. `-05:00`). Lleva `translate="no"` (Chrome la traducía a medias).

### 2.10 Tarjetas que giran
Regalos con cuentas bancarias (ignacioysuly), Optional Activities y FAQs (miliyneville). Se giran con un toque o arrastrando: la superficie sigue al dedo como un objeto rígido, también desde el reverso; un gesto rápido completa el giro.
- **Zoom con dos dedos**: `touch-action: pan-y pinch-zoom`; un segundo dedo cancela el giro; con la página ampliada, arrastrar mueve la vista y un toque sigue girando.
- Etiqueta «Volver»/«Back» del reverso opcional por tarjeta (`volver: false`).

### 2.11 Tres formas de mostrar el RSVP
| Forma | Referencia | Cómo |
|---|---|---|
| Integrado en la invitación | `ignacioysuly` | `CONFIG.seccionRsvp`: una sección de Canva se reemplaza por `<div id="rsvp">` y se cargan `qr.js` + `rsvp.js` |
| En ventana | `moaniyjavier` | el botón de Canva abre `rsvp.html?to=…&lang=…` en un iframe; `rsvp.html` reutiliza la conexión de la página que lo abre (la vista se cuenta una vez) y la ventana oculta su selector de idioma y su crédito |
| Página directa | todos | `rsvp.html` (destino del QR de la tarjeta) |

### 2.12 Ventanas (modales)
Patrón de `moaniyjavier`: velo con desenfoque, caja a pantalla completa en celular y centrada en escritorio, botón cerrar, `Esc` y el botón «atrás» del celular cierran (`history.pushState`), bloqueo del scroll de fondo. La **guía de la ciudad** (4 exportaciones de Canva por idioma) carga cada página la primera vez que se pide, retira el menú de Canva (venía desalineado) y lo reemplaza por una barra propia; las páginas se deslizan entre sí y «Inicio» lleva a la primera.

### 2.13 Otros detalles de la invitación
- **Botones de Canva → acciones** (`CONFIG.enlaces`): un id (texto y píldora de fondo) abre una URL, el RSVP o una ventana.
- **Gesto «Desliza» / «Scroll»** una sola vez al abrir la invitación; se va al desplazarse o a los 16 s.
- **Crédito «Hecho con amor ♥ por Parte y Detalles»** (de `pyd-config.js`): **discreto por defecto en eventos nuevos**, o flotante (corazón; a la izquierda en moaniyjavier), solo al llegar al final y se oculta al subir. El panel puede ocultarlo por evento.
- **Música** opcional (miliyneville): botón con barras animadas, silenciable desde el inicio.
- **Vista previa al compartir**: `og:title`, `og:description`, `og:image` (`miniatura.jpg`, 1200 × 630, URL **absoluta**). Por idioma: ver § 6.

---

## 3. RSVP (`rsvp.js` · `rsvp.html`)
- **Formulario**: asistencia, pases (si se preguntan), acompañantes (nombres), mensaje a los novios, **preguntas adicionales** (texto, opción, múltiple; obligatorias y «solo si asiste»). Escala de letra 50–200 %.
- **Reconocimiento del invitado**: por código (`?to=`) o escribiendo su nombre (búsqueda tolerante; si hay uno solo se reconoce directo, si no se sugieren hasta 5).
- **Registro nuevo** con `?pase=N` si el evento lo permite.
- **Tarjeta «Save the Date» con QR** (lleva de vuelta a `rsvp.html?to=…`): se puede guardar, imprimir, compartir y agregar al calendario; textos y colores por estado (pendiente / sí / no), tamaño de letra y de QR. Se voltea con el dedo o con el botón «Voltear tarjeta» (opcional; se puede desactivar el giro).
- **Fondos** de página, formulario y tarjeta: color o imagen (propia del evento o de la biblioteca `v1/fondos/`: 10 texturas reales en blanco neutro), **filtro de color** sobre la imagen (color + intensidad; se multiplica sobre la textura), opacidad, zoom y posición.
- **Colores**: *Texto* y *Texto suave* del panel pintan el formulario y la tarjeta (desde v1.1.1 también el frente; antes era fijo).
- **Idioma**: es, en o bilingüe (botón ES/EN). Prioridad: `?lang=` → el elegido en la sesión → idioma del navegador → el principal.
- **Sin parpadeo**: una pantalla de carga tapa la página hasta que configuración, fondo, logo y tipografías están listos (evento `rsvp:listo`, tope 7 s).
- Evento **desactivado** o **fecha límite** vencida: solo lectura con aviso.
- Mensajes al guardar formales y sin emoticones, en el color de acento del evento.
- Eventos de `window` para la página anfitriona: `rsvp:proyecto`, `rsvp:invitado`, `rsvp:idioma`, `rsvp:listo`.

## 4. Panel de invitados (`v1/panel.html`)
- **Lista** en tabla o tarjetas, **búsqueda tolerante** (orden, tildes, fonética, errores de tipeo; reglas en `LEEME.md` § 10.3), orden por relevancia, nombre, categoría, mesa, fechas (columna «Registro»); indicadores y totales por categoría (fila deslizable con rueda, arrastre o flechas).
- **Filtros agrupados con contador** (`SEGMENTOS` en `panel.html`): Respuesta (respondieron, sí, no, pendientes, confirmaron menos pases, cambiaron su respuesta, últimas 24 h) · Seguimiento (abrieron sin responder, indecisos, no abrieron, WhatsApp enviado y no abrieron, se registraron desde la invitación, agregados en 7 días) · WhatsApp (enviados, sin enviar, sin número, por revisar) · Detalles (con mensaje, mensajes sin contestar, con acompañantes, sin mesa, ya ingresaron). «Abrió» = tiene vistas o ya respondió. Se combinan con la categoría.
- **Cabecera**: fecha del evento con cuánto falta y días para el cierre del RSVP.
- **✨ Historia** (`assets/historia.js`): presentación animada con los KPI al corte (ver § 4.1).
- **Categoría** = etiquetas internas separadas por comas («Familia novia, Inglés»). El invitado no la ve. Desde v1.1 también **decide el idioma del invitado** (§ 6).
- **Agregar / editar / eliminar** invitados; ficha con enlaces, QR, historial de respuestas.
- **Excel**: plantilla (con una fila de ejemplo en inglés), importar (detecta la hoja y la fila de títulos solo, columnas por sinónimos; el modal explica, en una sección plegable, cómo marcar el idioma de cada invitado y avisa si el evento no es bilingüe), exportar = **respaldo completo** que se puede **restaurar** (`LEEME.md` § 10.2).
- **WhatsApp**: elegir el mensaje por invitado (predeterminado, sugeridas, 5 «Mis plantillas»), vista previa, aviso si falta `{link}`, teléfonos normalizados con el país del evento, marca «enviado». Variables: `{tratamiento} {nombre} {pases} {link} {link_rsvp} {codigo} {mesa} {fecha_limite} {novios}`. «Redactar con IA» opcional.
- **Configuración**: General (nombre, links, fecha límite, pases máximos, registros nuevos, idioma, país de teléfonos, activo, crédito; **links en inglés** para eventos bilingües), Formulario RSVP, Tarjeta (textos, colores, fondos, QR, evento de calendario), WhatsApp, Reporte diario, Accesos.
- **Accesos**: roles administrador / novios / staff; enlaces de registro con usos y vigencia (`?alta=TOKEN`).
- **Reporte diario por correo** (Resend + cron) solo los días con cambios.
- Panel en español e inglés (`panel-i18n.js`); lo que escribe el usuario no se traduce.
- **Icono y vista previa propios** (`assets/panel_favicon.ico`, `panel_icono*.png`, `panel_miniatura.jpg`): lista con check y corazón sobre el turquesa de la marca, distinto del logo (que identifica a las invitaciones).

### 4.1 Historia del evento (`assets/historia.js`)
`PYD_HISTORIA.abrir({ proyecto, invitados, historial, idioma, ir })` · `PYD_HISTORIA.calcular(…)` (solo métricas). La abre el panel; se carga la primera vez (`PYD.RUTAS.historia`). Shadow DOM, sin librerías; avanza sola (≈ 8 s por lámina), tocar a la derecha/izquierda o ← →, tocar la barra superior para saltar a una lámina, mantener = pausa, Esc = cerrar, botón ES/EN para cambiar de idioma. Láminas condicionales (solo con datos): portada · comienzo · embudo de difusión · tasa de respuesta · sí (confeti) · no (con lo positivo) · pendientes (botón al filtro) · línea de tiempo con picos · ritmo (hora/día favoritos, mediana abrir→responder, el más rápido, los primeros) · grupos · países e idiomas · preguntas · nube de palabras en corazón · collage de mensajes · curiosidades · cuenta regresiva en vivo · resumen. Métricas solo de los datos del panel (invitados + historial); para agregar una lámina: una llamada `add(fondo, html, { dur, confeti })` en `laminas()`.
- **v1.3 · En vivo**: con `fuente: () => invitados` la lámina «El gran día, en vivo» (ingresos de recepción, llegadas cada 15 min, hora punta, últimos en llegar) se refresca cada 5 s. «En vivo» = de 8 h antes a 16 h después del inicio del evento (*Tarjeta › Agregar al calendario*) o un ingreso en las últimas 3 h; entonces va después de la portada y no avanza sola. Después del evento: «Así fue la llegada», antes del resumen.
- **v1.3 · Música** 🔊: `/<evento>/assets/musica.mp3` → `PYD.MUSICA_HISTORIA` → «caja musical» generada con Web Audio (Do–Sol–Lam–Fa, sin archivo ni derechos). Todo pasa por un `GainNode` que también alimenta el video.
- **v1.3 · Video** 🎬: la historia es HTML/SVG animado (no se puede filmar), así que el video se dibuja aparte en un lienzo 720 × 1280 con las mismas cifras (13 escenas, ≈ 65 s) y se graba en tiempo real con `MediaRecorder` + la pista de música. MP4 (Safari, Chrome reciente) o WebM; «Compartir» (`navigator.share`) o «Descargar». `PYD_HISTORIA.video.{escenas, dibujar, tipo}` para pruebas.

### 4.1b Elige tu mesa (`assets/elegir-mesa.js`, v1.3.4)
`formulario.elegir_mesa = true`. Desde el RSVP («Elige tu mesa» / «Cambiar de sitio»): plano completo → una mesa en grande → tocar sitios libres → «Separar aquí».
Servidor: `rsvp_plano(slug, código)` y `rsvp_elegir_asiento(slug, código, mesa, índices[])` (el primero que llega gana; cierra con `fecha_limite`).

### 4.2 Gestor de Mesas (`assets/mesas.js`, v1.3; antes «Mesa a mesa»)
**v1.3.3**: selección múltiple con lazo (mover, borrar, flechas, Supr, Esc), impresión del plano en la hoja 1 con margen, guardado en una llamada (`guardar_mesas`).
**v1.3.2**: espacios reservados (`tarjeta.mesas.zonas`: círculo, rectángulo, polígono; uno puede ser *comodín*), borde rojo para quien respondió «no», leyenda y % sobre asientos asignados en la pantalla en vivo, reglas de nombres por asiento (ver `CAMBIOS.md`).

`PYD_MESAS.abrir({ proyecto, invitados, idioma, soloLectura, guardar })`. Botón «🪑 Mesas» del panel (edición) y 🪑 de recepción (solo lectura). Plano en Shadow DOM, sin librerías, con pointer events (mouse y dedo) o «tocar para elegir y tocar el destino».
- **Datos**: la mesa de cada invitado sigue en `invitados.mesa`; el plano va en `proyectos.tarjeta.mesas = { v: 1, mesas: [{ id, nombre, forma: redonda|rectangular|imperial, asientos, x, y }], orden: { <mesa>: ['CÓDIGO.k' | null, …] }, actualizado }` (sentido horario). Al abrir se concilia: mesas que aparecen en `invitados.mesa` y no están en el plano se crean solas (10 asientos); asientos de quien ya no está en esa mesa se liberan; quien está en la mesa y no tiene asiento se sienta en el primer hueco contiguo.
- **Asientos**: una invitación ocupa tantos asientos como pases confirmados (o asignados si aún no responde); cada asiento se nombra con el nombre que corresponda («Sr. Juan Pérez y Sra. Ana Ruiz» → dos nombres; si no, «Acompañante 1…»).
- **Reglas**: una invitación va completa en una mesa y contigua; intercambio de asientos dentro de la mesa; mover un asiento a otra mesa mueve la invitación (o intercambia con otra del mismo tamaño); «Sugerir» por categoría; «Deshacer»; avisos de separados, llenas, exceso y «no asistirán con mesa»; imprimir plano + lista.
- **Guardar** (panel): actualiza `invitados.mesa` de los que cambiaron y reemplaza solo `tarjeta.mesas` leyendo la tarjeta al día.
- **Asignar mesa en lote**: barra de selección › «🪑 Asignar mesa» / «Quitar mesa».

## 5. Recepción (`v1/staff.html`)
Búsqueda tolerante y lector de QR para registrar cuántos ingresaron. **🪑 Plano** (v1.3, solo lectura): buscar un nombre muestra su mesa y asiento; los asientos de quienes ya ingresaron llevan ✓ (el orden de asientos requiere el `staff_lista` de v1.3; sin él se arma con la columna Mesa). **Funciona sin señal**: abre con la última lista guardada, encola los ingresos con su hora real y los envía al volver la conexión (gana el registro más reciente). La lista guardada vence a los 4 días.

---

## 6. Idiomas
| Nivel | Cómo se decide | Dónde |
|---|---|---|
| Evento | `proyectos.idioma`: `es`, `en` o `es,en` (bilingüe; el primero es el principal) | Panel › Configuración › General |
| Invitado (desde v1.1, solo eventos bilingües) | etiqueta en su **Categoría**: `Inglés` / `English` / `EN` → inglés; `Español` / `Spanish` / `ES` → español; sin etiqueta → idioma principal | Panel (ficha, Excel) |
| Página | `?lang=en` (la invitación y el RSVP lo respetan) | URL |

**Qué cambia según el idioma del invitado** (panel): `{link}`, `{link_rsvp}`, el QR de su ficha, `{pases}` («2 seats»), `{fecha_limite}` («April 1») y la memoria de la última plantilla de WhatsApp (una por idioma). En eventos de un solo idioma nada cambia.

**Vista previa al compartir en inglés.** WhatsApp lee las etiquetas `og:` de la URL **exacta** sin ejecutar JavaScript, así que `?lang=en` no basta. Solución de `moaniyjavier`: una página mínima `<evento>/en/index.html` con sus propias etiquetas `og:` (y `miniatura_en.jpg`) que redirige al instante a `../?lang=en&to=…`. Se registra en *Configuración › General › Link de la invitación en inglés* (`https://…/evento/en/`); el panel la usa sola para los invitados en inglés. Sin ese link, el panel usa el principal con `?lang=en` (la página sale en inglés, pero la vista previa en el idioma principal).

**Plantillas sugeridas por idioma.** Cada plantilla sugerida puede llevar `idioma` (por defecto `es`); en la lista aparece con su idioma («We're getting married! · English») y, la primera vez que se envía a un invitado de ese idioma, el panel la propone sola. Después recuerda la última elegida para cada idioma. Si el tratamiento está en español («Señor»), en un mensaje en inglés conviene dejarlo vacío o escribirlo en inglés («Mr.»).

**Agregar un idioma nuevo (alemán, francés…).** El sistema está preparado para que cada capa se amplíe sin tocar las demás. Hoy solo `es` y `en` están completos; para un tercero hay que hacer, una sola vez:

| Capa | Qué agregar | ¿Rompe algo? |
|---|---|---|
| Panel (`v1/panel.html`) | una entrada en el registro `IDIOMAS` (nombre, etiquetas de Categoría, formato de fecha, singular/plural de «pase»); de ahí salen solos la detección por Categoría, los links por idioma, `{pases}`, `{fecha_limite}` y la caja de links en Configuración. Plantillas sugeridas con `idioma: 'de'`. Ampliar el selector *Idioma del RSVP* para combinar idiomas. | No (aditivo) |
| Base de datos | relajar la restricción de `proyectos.idioma` (hoy `es`, `en`, `es,en`) a una lista de códigos (`es,en,de`), con una migración que solo **amplía** los valores permitidos. | No: los valores actuales siguen siendo válidos |
| RSVP (`v1/assets/rsvp.js`) | el diccionario `TXT.de` (unas 40 frases) y, si hay más de dos idiomas, el selector ES / EN / DE de `rsvp.html` | No: un idioma sin textos se ignora |
| Evento (`<evento>/`) | su exportación de Canva (`invitacion_de.html` y páginas extra), los textos de la portada (`TXT.de`), las etiquetas de la cuenta regresiva y, para la vista previa al compartir, `de/index.html` + `miniatura_de.jpg` | Solo afecta a ese evento |

Recomendación: hacerlo como **v1.2** cuando llegue el primer evento que lo necesite, con el diseño de Canva en ese idioma ya disponible (así se prueban las cuatro capas juntas).

**Contra la traducción automática**: `translate="no"`, clase `notranslate` y `<meta name="google" content="notranslate">` en la página, la portada, la raíz de Canva y la cuenta regresiva.

## 7. Base de datos (Supabase)
- **Tablas**: `proyectos` (eventos y su configuración; `formulario` y `tarjeta` son JSON), `invitados`, `historial`, `miembros` (accesos y roles), `enlaces_alta`, `_ajustes`, `_proyecto_secreto`.
- **Funciones para el invitado** (sin sesión): `rsvp_publico`, `rsvp_obtener`, `rsvp_buscar`, `rsvp_guardar`. **Recepción**: `staff_lista`, `staff_ingreso`. **Administración**: `admin_importar`, `admin_respaldo`, `admin_borrar_todo`, enlaces de alta (`admin_crear_enlace`, `canjear_alta`…), reporte (`admin_reporte_*`).
- **Seguridad**: RLS; la llave publicable no es secreta. Los links, el nombre, el estado y el crédito del evento solo los cambia el administrador (trigger). Los códigos se derivan del nombre con un secreto por evento (estables).
- **Configuración nueva = campos aditivos** en los JSON existentes (`tarjeta`, `formulario`): un motor anterior los ignora. Ejemplo: `tarjeta.enlaces = { en: { invitacion, rsvp } }` (v1.1, sin cambios de SQL).

## 8. Herramientas (`v1_doc/_herramientas/`)
| Herramienta | Para qué |
|---|---|
| `verificar_rutas.py` | Que toda llamada entre archivos apunte a algo que exista; orden de carga; que una página no mezcle motores. Antes de cada subida. |
| `optimizar_assets.py <evento>` | Aligera imágenes y tipografías (PNG→JPG/WebP, recorte a lo que se ve, woff→woff2 latino) y **corrige las referencias en todas las páginas `.html` del evento** (salvo `rsvp.html`). No reemplaza un archivo si el resultado pesa más. moaniyjavier: 43,8 MB → 14,7 MB. |
| `generar_sobre.py` | Piezas del sobre clásico (ignacioysuly). |
| `generar_portada_miliyneville.py` | Piezas de la portada con paisaje y bolsillo. |
| `generar_portada_moaniyjavier.py` | Piezas del sobre de doble puerta. Plantilla para otros sobres «tipo puerta». |
| `contrastar_telefonos.html` | (v1.3) Compara `telefono.js` con libphonenumber-js sobre números pegados, respaldos del panel o el JSON de la demo. Se abre con un servidor local. |
| `../_demo/generar_demo_josephymary.py` | (v1.3) Evento de demostración «Joseph & Mary»: 200 invitaciones ficticias con un RSVP de 3 meses; SQL + respaldo Excel + historial. |
| `generar_fondos.py` | Biblioteca de fondos `v1/fondos/`: procesa las fotos de `fondos_fuente/` (recorte, sin iluminación, gris neutro estándar, 1200 × 1600 sin costuras) y miniaturas contrastadas para el panel. |
| `respaldo_csv.py` | Respaldos en CSV de todos los eventos: `descargar` (Supabase, llave service_role), `convertir` (respaldos .xlsx del panel o .json de admin_respaldo) y `resumen` (una fila por evento). Salida en `v1_doc/_backups/AAAAMMDD-HHMM/`. |

## 9. Límites conocidos
- La exportación de Canva **no se puede leer desde `file://`**; probar con un servidor local.
- La vista previa al compartir depende de la URL exacta y WhatsApp la guarda en caché; para probar cambios usa una URL nueva.
- Cada re-exportación de Canva cambia clases CSS y puede cambiar ids: revisar `CONFIG.canva` y `CONFIG.anim`.
- Las piezas WebP requieren Safari/iOS 14 o más nuevo.
- El respaldo automático con GitHub de etapas anteriores no forma parte del paquete (queda `admin_respaldo` y el Excel).
