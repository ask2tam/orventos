# Cambios

Lo más reciente va primero. **v1.1.0 es el punto de partida**: todo lo construido antes (etapas 3.x, «carril v4» y 1.0.0) está consolidado en `FUNCIONES.md` (qué hace el sistema) y `HISTORIA.md` (por qué es así). Este archivo solo registra lo que cambie **a partir de aquí**.

**Cómo anotar un cambio**
- Título: `## v1.x.y · resumen` (motor) o `## Evento <slug> · resumen` (cambios solo de un evento, sin tocar `v1/`).
- Qué cambia para el invitado, los novios o el administrador; qué archivos; si requiere ejecutar SQL; y si es compatible con los eventos existentes.
- Actualiza también `FUNCIONES.md` si la función es nueva o cambia su forma de configurarse.

---

## v1.3.6 · Plano y mesas siempre sincronizados, «Elige tu mesa» guiado, panel en celular, pantalla en vivo pública

**Motor (`v1/`)** — compatible hacia atrás. **Requiere SQL**: volver a ejecutar `01_esquema.sql` (probado en PostgreSQL 16).
- **Bug corregido (mesa «pegada»)**: si el invitado elegía la mesa 3 y el panel le cambiaba o borraba la mesa (ficha, selección múltiple o
  importación), solo cambiaba `invitados.mesa`; su silla seguía en la mesa 3 del plano y el RSVP le mostraba la mesa antigua. Ahora un
  disparador (`invitados_sillas_upd/_del`) mantiene el plano igual a la columna: libera la silla vieja y lo sienta en la nueva. El RSVP
  vuelve a leer al invitado antes de mostrar «Tu mesa».
- **Elige tu mesa, guiado**: pasos numerados (1 elige mesa · 2 toca tu sitio · 3 guarda), mesas y sitios libres que laten, botón que llama a
  la acción, confeti y tarjeta «¡Sitio separado!». Al cerrar, la tarjeta gira al QR con el sello «✓ Mesa N»; si no separó, un aviso con el
  botón para elegir. «Soltar mi sitio» → «Liberar mi sitio» (con confirmación).
- **Panel**: orden por defecto «Respuesta (luego registro)» y se recuerda; lo que llega en vivo sube arriba (las fechas del tiempo real se
  comparaban como texto). Respuestas del formulario y mensaje en una segunda línea de la lista (botón ☰ para ocultarla). Filtros por
  respuesta (bus, alergias, canciones…). Barra de selección flotante abajo con «Borrar respuestas» (pide confirmación). Celular: cabecera
  en dos filas, indicadores compactos deslizables, filtros en grilla. «Historia» → **Story**. «Novios» → «Anfitriones» en los textos (el rol
  interno no cambia). Exportar Excel: una sola hoja; se retiró la restauración desde Excel (el respaldo está en el simulador).
- **Gestor de Mesas en celular**: lista como hoja inferior deslizable («Por ubicar: N»), aviso «toca una mesa», zoom con dos dedos.
- **Pantalla en vivo pública** `v1/envivo.html?p=<evento>`: solo lectura, sin cerrar, se actualiza cada 2,5 s; sin sesión si el evento activa
  «Pantalla en vivo pública» (Configuración › General). No expone códigos (RPC `envivo_datos`). Recepción abre esa página; sus botones del
  plano y en vivo se ven siempre.
- **Story**: «RSVP de…», «Primer registro en el RSVP», pantalla completa en celular. Emojis que Windows 10 no dibuja se reemplazaron.
- **Configuración**: opciones de la tarjeta QR en una línea; textos sobre el RSVP de la página del evento (`cabTitulo`, `cabTexto`, `cabCierre`).

**recoletaprom2026**: texto sobre el RSVP editable y «Cierra el…» en su propia línea. Simulador: guardar / aplicar solo el plano, llegadas
con cola y N registradores (latencia real de la puerta), alumnos que llegan sin haber respondido.

## v1.3.5 · Llegadas en vivo con zoom y confeti, «Sugerir» usa las mesas del plano, tiempo real confiable en el panel

**Motor (`v1/`)** — compatible hacia atrás; sin cambios de SQL.
- **Pantalla de llegadas en vivo** (recepción › 📺): cada ingreso, uno por uno, lanza confeti, el aviso «¡Bienvenidos!» y abre la mesa en grande
  (zoom) con su sitio resaltado; luego se cierra sola y el sitio queda resaltado en el plano general igual que una búsqueda y el plano se desplaza
  hasta esa mesa. Si llegan muchos a la vez (un bus) cada turno se acorta.
- **Gestor de Mesas › Sugerir**: antes de crear mesas nuevas ocupa las que ya están dibujadas en el plano.
- **Panel en tiempo real**: repintado con temporizador (requestAnimationFrame se congelaba en segundo plano y acumulaba cambios); reconexión
  automática con «puesta al día» (columna `actualizado`), también al volver a la pestaña, al recuperar la red y cada 30 s. Resaltado ámbar de 8 s
  que continúa aunque la lista se repinte. Píldora «● En vivo / Reconectando…».
  *Corrección de la primera entrega de v1.3.5:* la función del resaltado (`dz`) quedó dentro de `refrescar()` y la tabla no la encontraba
  → el panel no mostraba invitados. Ahora es global. Se retiró además la opción experimental `realtime.worker`.
- **Elige tu mesa**: el sitio propio se marca con ✓ (antes ♥).
- Archivos: `assets/mesas.js`, `elegir-mesa.js`, `rsvp.js`, `pyd-config.js` (`VERSION v1.3.5`), `panel-i18n.js`, `panel.html`, `sw-recepcion.js`.

**recoletaprom2026**: sin «Tienes 2 opciones»; dedo índice que toca cada botón; la bola de la cabecera gira sin controles; fondo de bolas fijo a
pantalla completa. Simulador: respaldo (.json), restaurar, borrar el evento por completo (con respaldo previo) y favicon.

## v1.3.4 · «Elige tu mesa» (como en el cine), textos del formulario por evento y opciones en una línea

**Motor (`v1/`)** — compatible hacia atrás: todo lo nuevo se activa por evento y viene apagado. **Requiere SQL**: volver a ejecutar `01_esquema.sql`.
- **Elige tu mesa** (`formulario.elegir_mesa`, Panel › Configuración › Formulario › «Elegir su mesa en el plano»): quien confirmó ve el plano del
  Gestor de Mesas (mesas, espacios y quién ocupa cada silla con «Nombre + primer apellido», sin códigos) y separa tantos sitios como pases
  confirmó. Solo toma sillas libres o mueve/suelta las suyas; nunca las de otro. El primero que llega gana: `rsvp_elegir_asiento` bloquea la fila
  del evento, así dos personas nunca obtienen la misma silla (al segundo le dice «alguien acaba de separar ese sitio»). Cierra con el RSVP
  (`fecha_limite`). Si responde «no», sus sillas se liberan solas; si baja sus pases, se sueltan las sobrantes. El plano se refresca cada 15 s.
  Novios/comité y admin siguen moviendo a todos en el Gestor (que ahora lee el plano al día antes de abrirse). Archivo nuevo `assets/elegir-mesa.js`
  (se carga a pedido desde el RSVP); SQL nuevo: `rsvp_plano`, `rsvp_elegir_asiento`, `_plano_elegir`, `_nombre_corto`, `_quitar_sillas`, `_ajustar_sillas`.
- **Textos del formulario por evento** (`formulario.textos`, Configuración › Formulario › «Textos del formulario»): pregunta de asistencia,
  opciones sí/no, título y destinatario del mensaje y título de la respuesta. Para eventos que no son bodas («¿Vas a la mejor fiesta del año?»).
  Cualquier texto del RSVP se puede cambiar con su clave (p. ej. `bodaDe`, `ariaSi`); un texto simple vale para el español, `{ es, en }` para cada idioma.
- **Configuración › Formulario**: cada opción en **una línea** (texto corto) con el detalle en ⓘ; las opciones que la pantalla no muestra se conservan al guardar.
- **Crédito** `P.credito({ modo: 'discreto', lado: 'izquierda' })`: el corazón en la esquina izquierda (deja la derecha al botón de música).
- `svgMesa(…, { clic: true })` marca cada silla con `data-k` (para tocarla). `BODA.ficha` expuesto.
- Archivos: `assets/elegir-mesa.js` (nuevo), `rsvp.js`, `boda-api.js`, `mesas.js`, `pyd-config.js` (`VERSION v1.3.4`, `RUTAS.elegir`), `panel-i18n.js`, `panel.html` · `01_esquema.sql`.

**Evento nuevo `recoletaprom2026`** (fiesta de promoción): portada propia en HTML/CSS (ticket de 2 cuerpos que se rasga), invitación de Canva con
animaciones, bola girando, cuenta regresiva propia, simulador del evento con botones (ver `recoletaprom2026/_evento/LEEME.md`).

## v1.3.3 · Marca renovada con brillo, selección múltiple en el Gestor de Mesas, impresión en una hoja, guardado en una llamada y simulador con botones

**Motor (`v1/`)** — compatible hacia atrás. **SQL recomendado**: volver a ejecutar `01_esquema.sql` (nueva función `guardar_mesas`). Sin él, el plano se guarda por el camino anterior, ahora en paralelo.
- **Marca**: `favicon.ico` rediseñado con el estilo de `panel_favicon.ico` y `rsvp_favicon.ico` (cuadro turquesa en degradado, sobre claro con lacre de corazón coral; a 16–32 px, versión simplificada) + `favicon_icono.png` y `favicon_icono_180.png`. `logo_parteydetalles.png`: el sobre es el del nuevo icono, letras con la misma forma pero bordes suavizados (sin pixelado) y degradado turquesa; 600 px, 23 KB. Nuevo `logo_parteydetalles_claro.png` (letras blancas) para fondos oscuros (cabecera de recepción).
- **Logo con barrido reluciente** (`PYD.logoCSS` / `PYD.logoHTML()` en `pyd-config.js`, mismo efecto que «toca para abrir» de las invitaciones): panel, Gestor de Mesas, pantalla en vivo y recepción. Respeta «reducir movimiento».
- **Separador** entre el logo y el título (como en el panel) en el Gestor de Mesas, la pantalla en vivo y recepción.
- **Gestor de Mesas · selección múltiple**: arrastrar sobre el plano vacío dibuja un lazo (con el mouse siempre; en pantallas táctiles con «⬚ Seleccionar») y elige mesas y espacios; Mayús/Ctrl + clic suma o quita. Barra de acciones: mover juntos (arrastrando uno, o flechas: 10 px, con Mayús 50 px), **Borrar** (Supr; avisa cuántas personas quedan sin mesa) y Deseleccionar (Esc). Todo se deshace con Ctrl+Z. En pantallas de menos de 1500 px algunos botones muestran solo el icono para que la cabecera quede en una línea.
- **Imprimir el plano**: queda en la hoja 1 junto con la cabecera y la leyenda (antes saltaba a la hoja 2); margen de 12 mm y marco alrededor del plano; sin las marcas de edición.
- **Guardar el plano**: una sola llamada (`guardar_mesas`) en lugar de una petición por mesa + leer y escribir la tarjeta + recargar todos los invitados. El plano pesa ~4–7 KB (21–34 mesas).
- **Historia**: los emojis que flotan son más sutiles (opacidad 0,85 → 0,42). **Video**: 720 × 1280 a 25 fps con ~1,8 Mbps (VP9) o ~2,5 Mbps (H.264/VP8) + audio 128 kbps (antes 5 Mbps a 30 fps); al terminar se muestra el peso del archivo.
- Archivos: `assets/pyd-config.js` (`VERSION v1.3.3`, `RUTAS.logoClaro`, `logoCSS`, `logoHTML`), `mesas.js`, `historia.js`, `panel.html`, `staff.html`, `sw-recepcion.js` (`recepcion-v1.3.3`), `favicon*`, `logo_parteydetalles*.png` · `01_esquema.sql`.

**Demo**: «Joseph & Mary» reajustada a **120 invitaciones y 250 pases** (95 confirman · 184 personas, 21 mesas con pista, DJ, barra y lounge comodín). `simular.mjs` (Node) se reemplaza por **`_demo/simulador_josephymary.html`**: botones para preparar cada escena (sin SQL), el pico de confirmaciones, respuestas sueltas, llegadas en vivo, «avisa que no vendrá… pero llega igual», alguien sin mesa → comodín y reiniciar ingresos (ver `_demo/LEEME_DEMO.md`).

## v1.3.2 · Gestor de Mesas con espacios, «Tu mesa» con compañeros, acompañantes uno a uno, logo invertido y orden de eventos

**Motor (`v1/`)** — compatible hacia atrás. **Requiere SQL**: volver a ejecutar `01_esquema.sql` (`mis_proyectos` ordena por creación; `_mesa_publica` agrega `invitaciones` y `sillas` de la mesa del invitado, sin códigos). Sin el SQL todo funciona como en v1.3.1.
- **Panel**: los eventos del selector van en el **orden en que se crearon** (id), no por nombre.
- **Gestor de Mesas** (antes «Mesa a mesa»): nuevo icono de plano (`PYD.ICONO_PLANO` / `PYD.iconoPlano()`), usado en panel, recepción, RSVP e Historia. **＋ Espacio**: círculos, rectángulos y polígonos libres con nombre (DJ, Pista de baile, Mesa lounge, Barra…), arrastrables y redimensionables, con color; se guardan en `tarjeta.mesas.zonas` (aditivo). Uno puede marcarse **comodín**: allí va quien llega sin lugar en el plano. Las mesas nuevas no se crean encima de un espacio.
- **Respondieron «no»**: conservan nombre e iniciales en el plano con **borde rojo** (antes ✕ tachado). Si igual llegan, ✓ + borde rojo. Recepción indica si conserva su lugar o si va al comodín.
- **Pantalla en vivo**: leyenda de colores (grupos, llegó, por llegar, respondió que no, comodín). El % de avance se mide sobre **todos los asientos asignados en el plano**; los que llegan sin lugar se cuentan aparte («+N → Mesa lounge»).
- **Nombres por asiento** (`personas()`): «Sr. Aldo Barrios y esposa» → Sr. Aldo Barrios / Esposa · «y familia» / «Familia Tam» → Familiar(1)… · «Gino Massa y Sra.» → Sra. de Gino Massa · «y pareja» → Pareja · sin datos → Acompañante / Acompañante(1)… Los acompañantes escritos tienen prioridad y, si faltan, se completa con estas reglas.
- **RSVP › Tu mesa**: mesa en grande con el nombre de cada asiento y la lista «Quiénes se sientan en tu mesa»; se quitó «Tus lugares: 3 y 4» (los asientos no están numerados). Con el RSVP cerrado y abierto por QR: la página gira a la **tarjeta QR** y encima se abre «Tu mesa». Dentro de la invitación (iframe) no se abre sola y el formulario desactivado se mantiene igual.
- **RSVP › Acompañantes**: un campo por acompañante (ya no «separados por comas»). Si los nombres vienen del Excel o de una respuesta anterior: lista con ✓ editable; marcar/desmarcar ajusta «¿Cuántos asistirán?». Se sigue guardando el mismo texto «Nombre, Nombre» (sin cambios en SQL, panel ni Excel).
- **Historia / video**: la cinta de las notas ya no sale cortada (`contain:content` → `layout style`); la cuenta regresiva se graba con el tiempo restante al corte (antes 0).
- **Música**: catálogo + *Caribbean Wedding* y *Celebration* (Alexander Nakarada, CC BY 4.0, 128 kbps). Se retiró «Caja musical» de Configuración (un evento que la tenía se comporta como «Automática»).
- **Marca**: `logo_parteydetalles.png` con colores invertidos (fondo transparente, trazos turquesa, sin círculo: el logo crece). `favicon.ico` nuevo (16–256 px; a 16–32 px versión simplificada) + `favicon_icono.png` y `favicon_icono_180.png`, usados por recepción.
- Archivos: `assets/mesas.js`, `rsvp.js`, `historia.js`, `pyd-config.js` (`VERSION v1.3.2`), `panel-i18n.js`, `panel.html`, `staff.html`, `sw-recepcion.js` (`recepcion-v1.3.2`), `musica/`, logo y favicons · `01_esquema.sql`.

## v1.3.1 · Video fiel, catálogo de música, Mesa a mesa 2.0, «Mi mesa» en el RSVP, búsqueda automática y pantalla de llegadas

**Motor (`v1/`)** — compatible hacia atrás. **Requiere SQL**: volver a ejecutar `01_esquema.sql` (la tarjeta pública ya NO incluye el plano completo; cada invitado recibe solo su mesa en `mesaPlano`).
- **Video de la Historia fiel**: graba las MISMAS láminas (nube de palabras, todas las notas de mensajes con su animación, gráficos, confeti) dibujando el HTML en un lienzo 720 × 1280 con las animaciones congeladas cuadro a cuadro. Dos opciones: **video corto** (≈ 4,5 s por lámina y los 12 mensajes más recientes) o **historia completa**. Si el navegador no permite dibujar HTML en el lienzo, usa el video dibujado de v1.3. El crédito de la pista suena… y se lee al final.
- **Música**: catálogo `v1/musica/catalogo.json` (pista por defecto: *Superepic*, Alexander Nakarada, CC BY 4.0, movida a `v1/musica/`). Configuración › General › «Música de la Historia»: automática (la del evento › la del motor), una pista del catálogo, caja musical o sin música, con botón ▶ Escuchar.
- **Teléfonos**: se retiró el contraste con libphonenumber del panel. La lógica de `telefono.js` se verificó contra la librería de Google (`phonenumbers`): **1 168 / 1 168** coinciden (143 reales + 900 celulares generados de 36 países + 125 sin código). Se agregó: con código de país también se exige el prefijo de celular (salvo Chile). Herramienta reproducible: `_herramientas/contrastar_telefonos.py`. **intl-tel-input** en el campo WhatsApp de la ficha (bandera, búsqueda de país, formato al escribir; opcional por CDN).
- **Logo** `logo_parteydetalles.png`: trazos claros engrosados (más en las líneas finas del sobre y el «&») para que se lean en tamaño pequeño.
- **Mesa a mesa**: logo de la marca; lateral más ancho sin desbordes; «Incluir No asistirá»; **colores por grupo de afinidad** (primera categoría, con leyenda que resalta el grupo) y **arcos** que unen a los que vienen juntos; **vista ampliada de una mesa** con nombres completos (tocar el nombre de la mesa; tocar dos asientos los intercambia; ◀ ▶ entre mesas); **búsqueda persistente** (resalta hasta borrarla) con sección «En el plano» aparte de «Por ubicar» y clic → mesa ampliada; sin la banda que hacía saltar la lista; **Ctrl/⌘ + clic** para elegir varias y llevarlas juntas; **Sugerir** nuevo (pregunta las sillas promedio; llena mesas completas por grupo, completa con otros grupos y consolida mesas casi vacías; demo: 29 mesas de 10 y una de 12, ninguna con menos de 10). Quien cambia a «no» **conserva** su asiento marcado ✕ hasta «Liberar» (el plano no se desordena solo).
- **Recepción › 📺 Pantalla de llegadas en vivo**: plano con ✓ al llegar (animación), contador, últimas llegadas con su mesa y cartel «¡Bienvenidos!». Se actualiza cada 5 s con los ingresos de todos los celulares de recepción.
- **RSVP**: icono **🪑 Mi mesa** (destacado, en la misma fila que los demás) y enlace «Ver mi mesa»: número de mesa, sus lugares resaltados en el dibujo y el mensaje de los novios. Con el RSVP **cerrado**, el QR abre directamente «Tu mesa» encima del formulario (que queda igual, en solo lectura; dentro de la invitación no se abre solo; `?ver=mesa` lo fuerza). **Búsqueda automática** por nombre 1,2 s después de dejar de escribir (≥ 4 letras), con indicador giratorio; el botón «Buscar mi registro» sigue.
- Archivos: `assets/mesas.js`, `historia.js`, `rsvp.js`, `boda-api.js`, `telefono.js`, `pyd-config.js` (`VERSION v1.3.1`, `RUTAS.musica`, `CDN.intlTelInput`), `panel.html`, `staff.html`, `logo_parteydetalles.png`, `musica/` (nuevo) · `01_esquema.sql`.

**Demo / videos**: `simular.mjs rsvp` (pico de confirmaciones en vivo) y `simular.mjs llegadas` (ingresos como recepción); `josephymary_video1_evento.sql` + `invitados_josephymary_lista_inicial.xlsx`, `josephymary_video2_dia.sql`. Guion en `_demo/LEEME_DEMO.md`.

## v1.3.0 · Mesa a mesa, Historia con música, video y llegada en vivo, teléfonos contrastados con libphonenumber

**Motor (`v1/`)** — compatible hacia atrás. **SQL opcional**: `01_esquema.sql` agrega `mesas` a la respuesta de `staff_lista` (solo para ver el *orden* de los asientos en recepción; sin ejecutarlo, recepción arma el plano con la columna Mesa).
- **🪑 Mesa a mesa** (`assets/mesas.js`, nuevo; botón «🪑 Mesas» en la cabecera del panel): plano interactivo a pantalla completa. Mesas redondas, rectangulares o imperiales (2–30 asientos) que se arrastran por el lienzo; las invitaciones se arrastran (o se tocan y luego se toca la mesa) desde «Por ubicar»; una invitación se sienta **completa y en asientos contiguos** (una pareja nunca queda en extremos opuestos); dentro de la mesa se intercambian asientos uno a uno; a otra mesa, se mueve la invitación completa; a «Por ubicar», se le quita la mesa. «✨ Sugerir» ubica a los que faltan agrupándolos por categoría (crea mesas de 10 si hace falta), «Deshacer» (Ctrl+Z), aviso de invitaciones separadas dentro de una mesa, de mesas llenas o con exceso y de quienes dijeron «no» pero conservan mesa; confeti cuando todos los confirmados tienen lugar. **Imprimir**: plano + lista por mesa con el orden de los asientos (A4 horizontal). La mesa de cada invitado sigue en `invitados.mesa` (RSVP, recepción y Excel la ven igual); forma, posición y orden de asientos van en `proyectos.tarjeta.mesas` (aditivo, sin SQL).
- **Asignar mesa en lote**: en la barra de selección de la lista, «🪑 Asignar mesa» (con las mesas existentes y cuántas personas tiene cada una) o «Quitar mesa».
- **Recepción**: botón 🪑 con el plano en solo lectura: buscar un nombre muestra su **mesa y asiento** y marca con ✓ los asientos de quienes ya ingresaron. `sw-recepcion.js` guarda `mesas.js` para usarlo sin señal (VERSION `recepcion-v1.1.0`).
- **Historia**: 🔊 **música** (`/<evento>/assets/musica.mp3` → `PYD.MUSICA_HISTORIA` → «caja musical» generada en el navegador, sin archivo ni derechos de autor; preferencia recordada) · 🎬 **video** para compartir (vertical 720 × 1280, ≈ 1 min, con la música; MP4 si el navegador lo permite, si no WebM; «Compartir» o «Descargar») · lámina **«El gran día, en vivo»**: personas que ya llegaron (anillo), llegadas cada 15 min con la hora punta, últimos en llegar con su mesa, invitaciones por llegar; el día del evento va después de la portada, se queda fija y se refresca sola cada 5 s con los ingresos que llegan por Realtime; después del evento aparece como «Así fue la llegada».
- **Teléfonos** (`telefono.js`): el resultado trae `pais`; el **+1** se separa por código de área (EE. UU., Canadá, Rep. Dominicana, Puerto Rico y el Caribe) en lugar de «EE. UU. / Canadá»; marca dudosos los +1 con código de área o central inexistentes; quita el «1» antiguo de los celulares de México (+52 1 …). Nuevas `PYD_TEL.pais()`, `cargarLib()` y `contrastar()`: **libphonenumber-js** (opcional, se carga a pedido desde la CDN de `PYD.CDN.libphonenumber`) da una segunda opinión en *Revisar teléfonos guardados* («Contrastar con libphonenumber») y en los países de la Historia; sin red todo sigue con las reglas propias. Probado con los 143 teléfonos reales de los respaldos: 0 regresiones.
- **Configuración**: al guardar, la tarjeta conserva los campos aditivos que esa pantalla no maneja (p. ej. `mesas`), leyendo la tarjeta al día.
- `PYD.VERSION = 'v1.3.0'`; `PYD.RUTAS.mesas`, `PYD.CDN`, `PYD.MUSICA_HISTORIA`. Archivos: `panel.html`, `staff.html`, `sw-recepcion.js`, `assets/mesas.js` (nuevo), `assets/historia.js`, `assets/telefono.js`, `assets/pyd-config.js`, `assets/panel-i18n.js` · `v1_doc/_supabase/01_esquema.sql`.

**Herramientas**: `contrastar_telefonos.html` (compara `telefono.js` con libphonenumber-js sobre números pegados, respaldos .xlsx/.csv o el JSON de la demo). **Demo**: `v1_doc/_demo/` con el evento ficticio «Joseph & Mary» (ver `_demo/LEEME_DEMO.md`).

## v1.2.0 · Historia del evento, filtros nuevos y respaldos en CSV
**Motor (`v1/`)** — compatible hacia atrás; **no requiere SQL**.
- **✨ Historia** (`assets/historia.js`, botón en la cabecera del panel): presentación a pantalla completa, tipo historias de Instagram, con los KPI del evento al corte. Láminas: portada con cuenta regresiva · cómo creció la lista · embudo invitaciones → WhatsApp → aperturas → respuestas · tasa de respuesta · «¡dijeron que sí!» con confeti · los que no podrán ir (con lo positivo: pases liberados, avisaron a tiempo, igual dejaron mensaje) · pendientes con acceso directo al filtro · línea de tiempo con picos · ritmo (hora y día favoritos, tiempo típico de respuesta, el más rápido, los primeros) · grupos · países (por el código del teléfono) e idiomas · preguntas del formulario · nube de palabras en forma de corazón con los mensajes · collage de mensajes · curiosidades · cuenta regresiva en vivo · resumen. Cada lámina aparece solo si hay datos. Sin librerías (SVG, canvas y CSS en un Shadow DOM), en español e inglés. Se carga la primera vez que se abre (`PYD.RUTAS.historia`).
- **Historia · ajustes**: se navega tocando la barra superior (cada segmento lleva a su lámina); «Cerrar» y «Ver otra vez» de la última lámina funcionan (las zonas táctiles de avanzar/retroceder quedaban encima de los botones); botón **ES / EN** para ver la historia en el otro idioma sin cerrarla; «Tiempo típico entre abrir y responder» usa solo respuestas del propio invitado (no las registradas desde el panel), mide hasta la PRIMERA respuesta (sin reediciones), descarta respuestas anteriores a la apertura o de más de 7 días y se muestra con 5 casos o más, junto al % que respondió dentro de las 24 h; países por el código del teléfono ya normalizado y contando cada número una sola vez; «Mensajes con cariño» muestra TODOS los mensajes, uno tras otro, del más antiguo al más reciente.
- **Filtros nuevos y agrupados** (Respuesta · Seguimiento · WhatsApp · Detalles) con el número de invitados en cada opción: Respondieron, Confirmaron menos pases, Cambiaron su respuesta (del historial: «sí ↔ no»), Respondieron en las últimas 24 h, Indecisos (abrieron 3+ veces sin responder), WhatsApp enviado y no abrieron, Se registraron desde la invitación, Agregados en los últimos 7 días, WhatsApp enviados, Sin número de WhatsApp, Mensajes sin contestar, Con acompañantes.
- **Corregido «No abrieron» que sí respondieron**: quien responde por el RSVP directo, el QR o porque los novios lo registraron no suma vistas. Ahora «abrió» = tiene vistas **o** ya respondió (filtros, KPI «Abrieron la invitación» e Historia).
- **Corregido «WhatsApp por revisar»**: mezclaba a los que no tienen número; en eventos sin teléfonos mostraba a todos (parecía no filtrar). Ahora solo números dudosos o sin código de país; los vacíos van en «Sin número de WhatsApp».
- **Fecha del evento y cuánto falta** bajo el nombre del evento (de *Tarjeta › Evento para «Agregar al calendario»*; si no, la fecha de texto), y cuántos días quedan para el cierre del RSVP.
- **Columna «Registro»** en la tabla (fecha de alta y origen: Panel / Excel / Invitación), ordenable.
- **Categorías**: la fila se desliza con la rueda del mouse, arrastrando o con flechas ‹ › (antes, en escritorio no había cómo ver las de la derecha); conserva la posición al refrescar.
- **Fondos del RSVP**: la biblioteca queda plegada cuando ya hay una trama elegida (se ve su miniatura en el título); las miniaturas son más oscuras y con el relieve acentuado para distinguirlas (el fondo real no cambia).
- El panel lee el historial del evento en segundo plano (para «Cambiaron su respuesta» y la Historia).
- `PYD.VERSION = 'v1.2.0'`. Archivos: `panel.html`, `assets/historia.js` (nuevo), `assets/pyd-config.js` (RUTAS.historia), `assets/panel-i18n.js`, `fondos/th_*.jpg`.

**Herramientas**: nueva `respaldo_csv.py` (descarga de Supabase con la llave service_role, o convierte respaldos .xlsx/.json existentes, a CSV por evento + `resumen.csv`); `generar_fondos.py` genera miniaturas contrastadas.

---

## v1.1.1 · fondos con filtro de color, colores del formulario e icono del panel
**Motor (`v1/`)** — compatible hacia atrás; **no requiere SQL**.
- **Biblioteca de fondos nueva**: las 15 texturas procedurales (papel, lino, acuarela, mármol, degradado) se reemplazan por **10 texturas reales** ya usadas en eventos (papel de algodón, prensado, de fibras y liso; lino; tela acanalada; mármol; estuco a pincel; relieve botánico; hojas esculpidas), recortadas, sin la iluminación de la foto y en **blanco neutro estándar**. `catalogo.json` versión 2, grupos Papel · Tela · Piedra · Relieve.
- **Filtro de color** en vez de variantes: en cada fondo de tipo imagen se elige un color y su intensidad (0–100 %); el color se multiplica sobre la imagen (página y formulario con `mix-blend-mode: multiply`; la tarjeta, en su lienzo). Se guarda en `tarjeta.fondos.<k>.filtro` y `filtro_fuerza`. Sirve también con «Mi imagen».
- **Sin comprobación de motor**: se retiró la lectura del `rsvp.html` del evento al abrir *Configuración › Tarjeta* (el aviso «El RSVP de este evento carga otro motor…» y el bloqueo de opacidad, zoom, posición y biblioteca). Todos los eventos usan v1, y la comprobación fallaba en pruebas locales o antes de subir. Las opciones de fondo se muestran y se guardan siempre.
- La biblioteca anterior no se traduce: ningún evento la usaba.
- **Colores del formulario**: *Texto* y *Texto suave* ahora pintan también el frente del RSVP (antes fijos `#1c1c1c` / `#7a7066`). Solo si el evento guardó esos colores; si no, se ve como antes.
- **Icono y vista previa del panel**: `assets/panel_favicon.ico` (16–256 px), `panel_icono.png`, `panel_icono_180.png` (iPhone) y `panel_miniatura.jpg` (1200 × 630; etiquetas `og:` del panel con dirección absoluta).
- `PYD.VERSION = 'v1.1.1'`. Archivos: `panel.html`, `assets/rsvp.js`, `assets/panel-i18n.js`, `assets/pyd-config.js`, `fondos/` (reemplazada), iconos nuevos en `assets/`.

**Herramientas**: `generar_fondos.py` reescrito (procesa `fondos_fuente/`); `generar_portada_moaniyjavier.py` recorta el sobre a su parte opaca (575 × 800), deja sólida la bisagra, acepta fuentes ya optimizadas y piezas sueltas.

## Evento moaniyjavier · ajustes de portada
- La carga crítica también trae la **configuración del RSVP** (`BODA.proyecto()` cuando no hay código; con código ya venía en la lectura del invitado): la ventana del RSVP abre configurada al instante.
- **Puertas sin rendija**: piezas del sobre regeneradas sin los ~5 px (izquierda) y ~1,5 px (derecha) semitransparentes del PNG de Canva; marco 575 × 800 y posiciones recalculadas.
- **Margen derecho**: `scrollbar-gutter: stable` reservaba la franja de la barra de desplazamiento aun con la portada bloqueada; ahora se libera mientras se ve la portada.

---

## v1.1.0 · punto de partida
**Motor (`v1/`)** — compatible hacia atrás. **No requiere ejecutar SQL** para funcionar; `01_esquema.sql` cambia el valor por defecto de `proyectos.credito` a `discreto` (opcional: si no se ejecuta, el panel igual crea los eventos nuevos con el crédito discreto).
- **Idioma por invitado en eventos bilingües** (`idioma = es,en`): la Categoría del invitado decide su idioma (`Inglés` / `English` / `EN` o `Español` / `Spanish` / `ES`; sin etiqueta, el idioma principal). Según ese idioma, el panel arma `{link}`, `{link_rsvp}`, el QR de la ficha, `{pases}` y `{fecha_limite}`, y recuerda la última plantilla de WhatsApp por idioma. La ficha y la ventana de WhatsApp muestran el idioma del invitado.
- **Links en inglés** (opcionales, solo administrador) en *Configuración › General* para eventos bilingües: se guardan en `proyectos.tarjeta.enlaces.en = { invitacion, rsvp }`. Sin ellos se usa el link principal con `?lang=en`.
- **Registro de idiomas** (`IDIOMAS` en `panel.html`): nombre, etiquetas de Categoría, formato de fecha y plural de «pase» de cada idioma en un solo lugar; la caja de links por idioma de *Configuración › General* se arma desde ahí. Prepara la incorporación de otros idiomas (ver `FUNCIONES.md` § 6).
- **Plantilla sugerida en inglés** «We're getting married! · English». Las plantillas sugeridas pueden indicar su idioma: se muestran con él y se proponen solas la primera vez para los invitados de ese idioma.
- **Crédito discreto por defecto en eventos nuevos**: el panel crea el evento con `credito = 'discreto'` y en el selector *Discreto* pasa a ser el recomendado. Los eventos existentes no cambian.
- **Importar Excel**: una sección plegable (cerrada por defecto) «Idioma de cada invitado» explica cómo marcar el idioma de cada invitado en la Categoría y avisa si el evento no es bilingüe (en ese caso las etiquetas no cambian los links); la descripción de la columna *Categoría* y la plantilla de Excel (regla + fila de ejemplo «John Smith · Mr. · Amigos novio, Inglés») lo incluyen.
- `PYD.VERSION = 'v1.1.0'`.
- Archivos: `v1/panel.html`, `v1/assets/panel-i18n.js`, `v1/assets/pyd-config.js` · `v1_doc/_supabase/01_esquema.sql`.
- **Eventos de un solo idioma** (`es` o `en`): sin cambios; comprobado con configuraciones de prueba de ambos tipos y con un evento bilingüe sin etiquetas (todos conservan su link actual).

**Herramientas (`v1_doc/_herramientas/`)**
- `optimizar_assets.py` revisa y corrige **todas** las páginas `.html` del evento (antes solo `invitacion.html` e `index.html`) y no reemplaza una imagen si el resultado pesa más.
- Nueva `generar_portada_moaniyjavier.py` (sobre de doble puerta).

**Documentación**
- Historial consolidado: `FUNCIONES.md` (catálogo único de funciones), `HISTORIA.md` (etapas, decisiones y problemas ya resueltos), `AGENTS.md` (reglas y flujo para asistentes de IA). `LEEME.md`, `MAPA_DE_ARCHIVOS.md` y `VERSIONES.md` actualizados.
