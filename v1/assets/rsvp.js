/* rsvp.js — Componente RSVP + Tarjeta (Save the Date / Pase) · Parte y Detalles · v1
 * Autosuficiente: dibuja su propio HTML/CSS dentro de <div id="rsvp"></div> (Shadow DOM).
 * Lo usan la invitación (index.html) y la página directa rsvp.html (destino del QR).
 * Todo lo configurable (preguntas, textos, colores, fondos, idioma) viene del proyecto en Supabase.
 * Requiere (en este orden): pyd-config.js + boda-api.js (en el <head>, sin defer) y qr.js (antes que este archivo).
 *
 * URL:  ?to=AB12   invitado con código     ·  ?pase=2  invitado nuevo con 2 pases  ·  ?lang=en  idioma
 * Eventos en window: 'rsvp:proyecto' · 'rsvp:invitado' · 'rsvp:idioma'
 * API: window.RSVP_IDIOMA = { actual(), disponibles(), cambiar('es'|'en') } · window.RSVP_TARJETA = { girar, repintar }
 * Variable CSS en el host: --rsvp-zoom (p. ej. .85 dentro de un diseño de Canva)
 *
 * FONDOS (página, formulario y tarjeta): color o imagen con opacidad (0–100 %), zoom (100–300 % sobre «cover») y posición (% horizontal y vertical).
 * La imagen puede ser propia del evento (/<evento>/assets/rsvp_fondo_*.jpg|png) o de la biblioteca de fondos (PYD.ruta('fondos') + <id>.jpg).
 * El fondo de TODA la página lo dibuja este archivo si la página define window.RSVP_PAGINA = true (rsvp.html); index.html no lo usa.
 */
(function () {
  'use strict';
  if (window.__rsvpIniciado) return;
  var HOST = document.getElementById('rsvp');
  var API = window.BODA, PYD = window.PYD || {};
  if (!HOST) return;
  if (!API) { console.warn('[RSVP] Falta boda-api.js (debe cargarse antes, en el <head>)'); return; }
  window.__rsvpIniciado = true;
  window.RSVP_VERSION = 'v1';
  /* Biblioteca de fondos predeterminados: PYD.ruta('fondos') + <id>.jpg (la carpeta se define una sola vez, en pyd-config.js › RUTAS) */
  var FONDOS_URL = PYD.ruta ? PYD.ruta('fondos') : '';

  /* ================================================================ TEXTOS (es / en) */
  var TXT = {
    es: {
      loc: 'es-PE', frenteAria: 'Confirmación de asistencia', reversoAria: 'Tu tarjeta', accionesAria: 'Acciones de la tarjeta',
      nombreLbl: '*Nombre completo:', buscar: 'Buscar mi registro', cambiar: 'No soy yo / cambiar nombre',
      asisLbl: '*¿Asistirás a nuestra boda?', selOpcion: 'Selecciona una opción', si: 'Sí, asistiré', no: 'No podré asistir',
      pasesLbl: '*¿Cuántos asistirán?', acompLbl: '*Nombres de tus acompañantes', acompPh: 'Nombre Apellido, Nombre Apellido',
      msgLbl: 'Déjanos un mensajito', opcional: '(opcional)', msgAria: 'Mensaje para los novios', respNovios: 'Respuesta de los novios',
      enviar: 'Enviar', actualizar: 'Actualizar', voltear: 'Voltear tarjeta', confirmar: 'Confirmar asistencia',
      volver: 'Volver al formulario', cal: 'Agregar al calendario', compartir: 'Compartir', copiar: 'Guardar o copiar imagen', imprimir: 'Imprimir',
      calIcs: 'Apple / Outlook / otros (.ics)',
      soloYo: '1 (solo yo)', yoMas: function (v) { return v.n + ' (yo + ' + v.k + (v.k === 1 ? ' acompañante)' : ' acompañantes)'); },
      pasesRes: function (v) { return v.n + (v.n === 1 ? ' pase reservado' : ' pases reservados'); },
      pasesConf: function (v) { return v.n + (v.n === 1 ? ' pase confirmado' : ' pases confirmados'); },
      elegirMesa: 'Elige tu mesa', cambiarMesa: 'Cambiar de sitio', sinSitio: 'Aún no separaste tu sitio en el plano.', tienes: 'Tienes {p}.', mesa: 'Mesa', miMesa: 'Mi mesa', verMesa: 'Ver mi mesa', tuMesa: 'Tu mesa', tusAsientos: 'Tus lugares: {a}', tuAsiento: 'Tu lugar: {a}', asientoN: 'asiento', mesaNota: 'Los lugares resaltados son los tuyos. Si tienes dudas el día del evento, pregunta en la recepción.', mesaPend: 'Los novios aún están organizando las mesas. Vuelve a mirar más cerca de la fecha.', cerrarMesa: 'Cerrar', buscandoAuto: 'Buscando tu nombre…', bienvenida: '¡Nos hará felices contar contigo!',
      primera: 'Primera respuesta', ultima: 'Última modificación', ediciones: 'Ediciones',
      plazo: 'Confirma antes del {f} h', cerrado: 'La confirmación cerró el {f} h. Si necesitas cambiar algo, escríbenos directamente.', inactivo: 'Las confirmaciones para este evento ya están cerradas. Si necesitas cambiar algo, escríbenos directamente.',
      acomp1: 'Escribe el nombre de tu acompañante', acompN: 'Escribe el nombre de cada uno de tus {n} acompañantes', deN: '{k} de {n}',
      acompMarca: 'Marca quiénes irán contigo. Puedes corregir un nombre o cambiarlo por otra persona.', acompPhK: 'Nombre y apellido · acompañante {k}', acompPh1: 'Nombre y apellido',
      enTuMesa: 'Quiénes se sientan en tu mesa', tu: 'tú', mesaNota2: '{m} son tus lugares. Los asientos no están numerados: así queda la mesa y quiénes te acompañan alrededor.',
      min3: 'Escribe al menos 3 letras de tu nombre.', buscando: 'Buscando…', encontrado: 'Encontramos tu registro. Puedes revisarlo y actualizarlo.',
      candidatos: 'No hay un registro exacto. ¿Eres alguno de estos?',
      noNombreNuevo: 'No encontramos ese nombre. Si es tu primera vez, completa el formulario y crearemos tu registro. ',
      noNombre: 'No encontramos ese nombre en la lista. Revisa cómo está escrito o escríbenos.',
      errBuscar: 'No pudimos buscar en este momento. Intenta de nuevo en unos segundos.',
      hintDup: 'Si hay otra persona con tu mismo nombre, agrega tu apellido o el parentesco entre paréntesis, por ejemplo: Pérez (Padre).',
      obligatorios: 'Por favor completa los campos obligatorios (*).', guardando: 'Guardando…', yaGuardada: 'Tu respuesta ya estaba guardada.',
      actualizada: 'Actualizamos tu respuesta.', recibida: 'Gracias. Recibimos tu respuesta.', dupNombre: 'Ese nombre ya está registrado. ',
      noRegistro: 'No encontramos tu registro. Vuelve a buscarlo por nombre.',
      sinRegistro: 'No encontramos tu nombre en la lista de invitados. Revisa cómo está escrito o escríbenos.',
      errGuardar: 'No pudimos guardar. Revisa tu conexión e inténtalo de nuevo.', cargando: 'Cargando tu invitación…', reintento: '(reintento {i} de {n})',
      intro: 'Escribe tu nombre completo. Si ya respondiste antes, pulsa "Buscar mi registro" para ver o cambiar tu respuesta.',
      noCodigo: 'No encontramos tu código. Escribe tu nombre para buscar tu registro o crear uno nuevo. ',
      errDatos: 'No pudimos cargar tus datos. Escribe tu nombre para continuar.',
      noProyecto: 'No encontramos esta invitación. Revisa el link que recibiste.', errForm: 'No pudimos cargar el formulario. Revisa tu conexión.',
      siCorto: 'Sí', noCorto: 'No', copiada: 'Imagen copiada.', descargada: 'Imagen descargada.', errImagen: 'No se pudo generar la imagen.',
      errCompartir: 'No se pudo compartir.', errImprimir: 'No se pudo preparar la impresión.',
      etqPend: 'Save the date', etqSi: 'Te esperamos', etqNo: 'Gracias',
      msgPend: 'Confirma tu asistencia antes del {fecha_limite}', msgSi: '¡Gracias por confirmar! Nos hace muy felices celebrar este día contigo.',
      msgNo: 'Gracias por avisarnos. Te tendremos presente en nuestro día.', msgEscanear: 'Confirma tu asistencia escaneando el código',
      ariaSi: 'Tu pase para la boda de {t}', ariaNo: 'Mensaje de agradecimiento', ariaPend: 'Save the Date de {t}',
      bodaDe: 'Boda de {t}', tuInv: 'Tu invitación: ', confirmaCal: 'Confirma tu asistencia', antesDel: ' antes del {f}'
    },
    en: {
      loc: 'en-US', frenteAria: 'RSVP', reversoAria: 'Your card', accionesAria: 'Card actions',
      nombreLbl: '*Full name:', buscar: 'Find my RSVP', cambiar: 'Not me / change name',
      asisLbl: '*Will you attend our wedding?', selOpcion: 'Select an option', si: 'Yes, I’ll be there', no: 'Sorry, I can’t make it',
      pasesLbl: '*How many will attend?', acompLbl: '*Names of your guests', acompPh: 'First Last, First Last',
      msgLbl: 'Leave us a message', opcional: '(optional)', msgAria: 'Message for the couple', respNovios: 'A note from the couple',
      enviar: 'Send', actualizar: 'Update', voltear: 'Flip card', confirmar: 'RSVP now',
      volver: 'Back to the form', cal: 'Add to calendar', compartir: 'Share', copiar: 'Save or copy image', imprimir: 'Print',
      calIcs: 'Apple / Outlook / other (.ics)',
      soloYo: '1 (just me)', yoMas: function (v) { return v.n + ' (me + ' + v.k + (v.k === 1 ? ' guest)' : ' guests)'); },
      pasesRes: function (v) { return v.n + (v.n === 1 ? ' seat reserved' : ' seats reserved'); },
      pasesConf: function (v) { return v.n + (v.n === 1 ? ' seat confirmed' : ' seats confirmed'); },
      elegirMesa: 'Pick your table', cambiarMesa: 'Change seat', sinSitio: 'You haven’t saved your seat on the plan yet.', tienes: 'You have {p}.', mesa: 'Table', miMesa: 'My table', verMesa: 'See my table', tuMesa: 'Your table', tusAsientos: 'Your seats: {a}', tuAsiento: 'Your seat: {a}', asientoN: 'seat', mesaNota: 'Your seats are highlighted. If in doubt on the day, ask at the reception desk.', mesaPend: 'The couple is still arranging the tables. Check again closer to the date.', cerrarMesa: 'Close', buscandoAuto: 'Looking for your name…', bienvenida: 'We’d love to celebrate with you!',
      primera: 'First reply', ultima: 'Last updated', ediciones: 'Edits',
      plazo: 'Please reply by {f}', cerrado: 'RSVP closed on {f}. If you need to change anything, please contact us directly.', inactivo: 'RSVP for this event is now closed. If you need to change anything, please contact us directly.',
      acomp1: 'Write your guest’s name', acompN: 'Write the name of each of your {n} guests', deN: '{k} of {n}',
      acompMarca: 'Tick who is coming with you. You can fix a name or replace someone.', acompPhK: 'First and last name · guest {k}', acompPh1: 'First and last name',
      enTuMesa: 'Who is sitting at your table', tu: 'you', mesaNota2: '{m} are your seats. Seats are not numbered: this is how the table is set and who is around you.',
      min3: 'Type at least 3 letters of your name.', buscando: 'Searching…', encontrado: 'We found your RSVP. You can review and update it.',
      candidatos: 'No exact match. Are you one of these?',
      noNombreNuevo: 'We couldn’t find that name. If this is your first time, fill in the form and we’ll create your RSVP. ',
      noNombre: 'We couldn’t find that name on the guest list. Check the spelling or contact us.',
      errBuscar: 'We couldn’t search right now. Please try again in a few seconds.',
      hintDup: 'If someone else has your same name, add your surname or relationship in brackets, e.g. Smith (Father).',
      obligatorios: 'Please complete the required fields (*).', guardando: 'Saving…', yaGuardada: 'Your reply was already saved.',
      actualizada: 'We updated your reply.', recibida: 'Thank you. We received your reply.', dupNombre: 'That name is already registered. ',
      noRegistro: 'We couldn’t find your RSVP. Please search for it by name again.',
      sinRegistro: 'We couldn’t find your name on the guest list. Check the spelling or contact us.',
      errGuardar: 'We couldn’t save. Check your connection and try again.', cargando: 'Loading your invitation…', reintento: '(retry {i} of {n})',
      intro: 'Type your full name. If you already replied, tap "Find my RSVP" to view or change your answer.',
      noCodigo: 'We couldn’t find your code. Type your name to find your RSVP or create a new one. ',
      errDatos: 'We couldn’t load your details. Type your name to continue.',
      noProyecto: 'We couldn’t find this invitation. Please check the link you received.', errForm: 'We couldn’t load the form. Check your connection.',
      siCorto: 'Yes', noCorto: 'No', copiada: 'Image copied.', descargada: 'Image downloaded.', errImagen: 'Couldn’t create the image.',
      errCompartir: 'Couldn’t share.', errImprimir: 'Couldn’t prepare printing.',
      etqPend: 'Save the date', etqSi: 'See you there', etqNo: 'Thank you',
      msgPend: 'Please RSVP by {fecha_limite}', msgSi: 'Thank you for confirming! We’re so happy to celebrate this day with you.',
      msgNo: 'Thank you for letting us know. We’ll keep you in our hearts on our day.', msgEscanear: 'Scan the code to RSVP',
      ariaSi: 'Your pass for the wedding of {t}', ariaNo: 'Thank-you note', ariaPend: 'Save the Date for {t}',
      bodaDe: 'Wedding of {t}', tuInv: 'Your invitation: ', confirmaCal: 'Please RSVP', antesDel: ' by {f}'
    }
  };
  var lang = 'es';
  /* v1.3.4 · Textos propios del evento (Panel › Configuración › Formulario › Textos): formulario.textos = { asisLbl: '¿Vas a la mejor fiesta
     del año?', si: '…', no: '…', msgLbl: '…', … }. Un texto simple vale para el español; { es: '…', en: '…' } para cada idioma. Vacío = el de siempre. */
  function textoPropio(k) {
    var o = typeof cfg !== 'undefined' && cfg.form && cfg.form.textos && cfg.form.textos[k];
    if (!o) return null;
    if (typeof o === 'object') return o[lang] || null;
    return lang === 'es' ? String(o) : null;
  }
  function T(k, v) {
    var s = textoPropio(k); if (s == null) s = (TXT[lang] || TXT.es)[k]; if (s == null) s = TXT.es[k]; if (s == null) return k;
    if (typeof s === 'function') return s(v || {});
    return v ? s.replace(/\{(\w+)\}/g, function (m, x) { return v[x] != null ? v[x] : m; }) : s;
  }
  /* Textos de la tarjeta: si el valor guardado es el predeterminado en español (o vacío), se usa el del idioma actual */
  var DEF_ES = { etiqueta_pendiente: 'etqPend', etiqueta_si: 'etqSi', etiqueta_no: 'etqNo', mensaje_pendiente: 'msgPend', mensaje_si: 'msgSi', mensaje_no: 'msgNo' };
  function textoTarjeta(k) { var v = (cfg.tarjeta.textos || {})[k]; return !v || v === TXT.es[DEF_ES[k]] ? T(DEF_ES[k]) : v; }

  /* ================================================================ valores por defecto */
  var DEF_FORM = { preguntar_pases: true, permitir_mensaje: true, pedir_acompanantes: false, mostrar_saludo: true, mostrar_nombre_codigo: true,
                   mostrar_fechas: true, mostrar_voltear: true, permitir_giro: true,
                   sugerir_nombres: true, logo: { mostrar: false, ancho: 140 }, escala_fuente: 100, preguntas: [] };
  var DEF_TARJETA = {
    titulo: '', fecha: '', lugar: '', logo_qr: '',
    colores: { papel: '#FBF8F3', tinta: '#2B2622', acento: '#B08D57', suave: '#8A7F75', campo: '#F9F5F2' }, campo_alfa: 100, escala_texto: 100,
    qr: { estilo: 'redondeado', color: '', logo_forma: 'circulo', logo_fondo: '', logo_texto: '#FFFFFF', escala: 100 },
    fondos: { pagina: { tipo: 'color', color: '', opacidad: 100, origen: 'evento', preset: '', zoom: 100, pos_x: 50, pos_y: 50 },
              formulario: { tipo: 'color', color: '#FFFFFF', opacidad: 100, origen: 'evento', preset: '', zoom: 100, pos_x: 50, pos_y: 50 },
              tarjeta: { tipo: 'color', opacidad: 100, origen: 'evento', preset: '', zoom: 100, pos_x: 50, pos_y: 50 } },
    textos: {}, evento: { titulo: '', inicio: '', fin: '', lugar: '', detalle: '' }
  };
  var FUENTES = { titulo: '"Titulo Boda", "Snell Roundhand", Georgia, serif', texto: 'Georgia, "Times New Roman", serif' };
  var GIRO = { umbral: 90, duracion: 650, autoGirar: true };
  function fusionar(base, extra) {
    var r = {}; Object.keys(base).forEach(function (k) { r[k] = base[k]; });
    Object.keys(extra || {}).forEach(function (k) {
      var v = extra[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) r[k] = fusionar(base[k], v);
      else if (v !== '' && v != null) r[k] = v;
    });
    return r;
  }
  /* Imágenes propias del evento: /<evento>/assets/rsvp_fondo_*.jpg|png y rsvp_logo.png */
  function urlEvento(archivo) {
    return PYD.SITIO && PYD.slug ? PYD.SITIO + PYD.slug + '/assets/' + archivo : new URL('assets/' + archivo, location.href).href;
  }
  /* Fondos. Origen «preset»: imagen de la biblioteca (FONDOS_URL + <id>.jpg). Origen «evento» (por defecto): /<evento>/assets/rsvp_fondo_<k>.jpg y, si no existe, .png.
     Se resuelve una sola vez por fondo. */
  var _fondos = {}, _fondosImg = [];
  function fondoCfg(k) { return ((cfg.tarjeta || {}).fondos || {})[k] || {}; }
  /* Filtro de color sobre la imagen (v1.1): el color se MULTIPLICA sobre la textura (blanco → el color elegido; el relieve se conserva).
     fondos.<k>.filtro = '#RRGGBB' · filtro_fuerza = 0–100 (0 o vacío = sin filtro). Solo aplica a fondos de tipo imagen. */
  function filtroFondo(f) {
    var c = /^#[0-9a-f]{6}$/i.test(f.filtro || '') ? f.filtro : '', k = num(f.filtro_fuerza, c ? 100 : 0, 0, 100) / 100;
    return c && k > 0 ? { color: c, fuerza: k } : null;
  }
  function resolverFondo(k) {
    var f = fondoCfg(k), preset = f.origen === 'preset' && /^[a-z0-9-]{1,40}$/.test(f.preset || '') && FONDOS_URL, clave = k + '|' + (preset ? f.preset : 'evento');
    if (!_fondos[clave]) _fondos[clave] = preset ? Promise.resolve(FONDOS_URL + f.preset + '.jpg') : new Promise(function (ok) {
      var nom = 'rsvp_fondo_' + (k === 'pagina' ? 'background' : k), im = new Image(), j = urlEvento(nom + '.jpg');   /* página → rsvp_fondo_background */
      im.onload = function () { _fondosImg.push(im); ok(j); }; im.onerror = function () { ok(urlEvento(nom + '.png')); }; im.src = j;   /* se conserva: el fondo CSS reutiliza esta descarga */
    });
    return _fondos[clave];
  }
  /* Opciones de cada fondo: opacidad 0–100 · zoom 100–300 % sobre «cover» · posición 0–100 % (50 = centrado) */
  function num(v, d, mn, mx) { var n = parseFloat(v); return isFinite(n) ? Math.max(mn, Math.min(mx, n)) : d; }
  function opacidadFondo(f) { return num(f.opacidad, 100, 0, 100) / 100; }
  function ajusteFondo(f) { return { z: num(f.zoom, 100, 100, 300) / 100, x: num(f.pos_x, 50, 0, 100), y: num(f.pos_y, 50, 0, 100) }; }
  /* Capa de fondo (formulario y página): color o imagen con opacidad, zoom y posición. host contiene <i class="fc-c"> (color) y <img class="fc-i"> (imagen).
     Devuelve una promesa que se cumple cuando la imagen ya cargó. */
  function pintarCapa(host, k, base) {
    var f = fondoCfg(k), tipo = f.tipo || 'color', c = host.querySelector('.fc-c'), im = host.querySelector('.fc-i'), a = ajusteFondo(f);
    var fl = host.querySelector('.fc-f');                     /* capa del filtro de color (multiplica sobre la imagen) */
    if (!fl) { fl = document.createElement('i'); fl.className = 'fc-f'; fl.style.cssText = 'position:absolute;inset:0;mix-blend-mode:multiply;pointer-events:none'; host.appendChild(fl); }
    var filtro = tipo === 'imagen' ? filtroFondo(f) : null;
    fl.hidden = !filtro; if (filtro) { fl.style.background = filtro.color; fl.style.opacity = String(filtro.fuerza); }
    host.style.opacity = tipo === 'transparente' ? '0' : String(opacidadFondo(f));
    host.style.isolation = 'isolate';                         /* el filtro solo tiñe la imagen de esta capa, no lo que hay detrás */
    c.style.background = tipo === 'color' ? (f.color || base || 'transparent') : 'transparent';
    if (tipo !== 'imagen') { im.hidden = true; return Promise.resolve(); }
    return resolverFondo(k).then(function (u) {
      /* object-position fija qué parte se ve a 100 %; el zoom crece desde ese mismo punto (equivale a background-size/position de CSS) */
      im.style.objectPosition = a.x + '% ' + a.y + '%'; im.style.transformOrigin = a.x + '% ' + a.y + '%'; im.style.transform = a.z > 1 ? 'scale(' + a.z + ')' : '';
      return new Promise(function (ok) { im.onload = im.onerror = ok; im.hidden = false; if (im.getAttribute('src') !== u) im.src = u; if (im.complete && im.naturalWidth) ok(); });
    });
  }
  /* Fondo de TODA la página (rsvp.html): capa fija detrás del contenido. Solo si la página define window.RSVP_PAGINA = true
     (index.html, que lleva el RSVP dentro de una invitación, no la usa). */
  function aplicarFondoPagina() {
    if (!window.RSVP_PAGINA) return;
    var host = document.getElementById('rsvp-pagina');
    if (!host) {
      host = document.createElement('div'); host.id = 'rsvp-pagina'; host.setAttribute('aria-hidden', 'true');
      host.style.cssText = 'position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden';
      host.innerHTML = '<i class="fc-c" style="position:absolute;inset:0"></i><img class="fc-i" alt="" hidden style="position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block">';
      document.body.insertBefore(host, document.body.firstChild);
    }
    if (fondoCfg('pagina').tipo === 'transparente') document.documentElement.style.setProperty('--fondo', 'transparent');
    window.RSVP_PAGINA_LISTA = pintarCapa(host, 'pagina', '');
  }
  /* Porcentaje (50–200) → factor. Vacío o inválido = 100 % */
  function escala(v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? Math.max(.5, Math.min(2, n / 100)) : 1; }
  function rgba(hex, alfa) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex;
    var n = parseInt(m[1], 16), a = Math.max(0, Math.min(100, alfa == null ? 100 : +alfa)) / 100;
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  /* ================================================================ HTML + CSS */
  var ESTILOS = '\
:host{display:block}\
.rsvp-raiz{all:initial;display:block;box-sizing:border-box;width:100%;--sombra:0 10px 32px rgba(0,0,0,.16);--campo:#f9f5f2;--boton:#b9966f;--boton-osc:#a3825c;\
 --texto:#1c1c1c;--suave:#7a7066;--error:#b3402f;--ok:#7a6240;position:relative;opacity:0;transition:opacity .45s ease;padding:var(--rsvp-relleno,0 22px 40px);\
 font-family:Montserrat,system-ui,-apple-system,"Segoe UI",sans-serif;font-size:16px;line-height:1.4;color:var(--texto);text-align:left;-webkit-text-size-adjust:100%;text-size-adjust:100%;-webkit-tap-highlight-color:transparent}\
.rsvp-raiz.listo{opacity:1}\
.rsvp-raiz *,.rsvp-raiz *::before,.rsvp-raiz *::after{box-sizing:border-box}.rsvp-raiz [hidden]{display:none!important}\
.escena{position:relative;touch-action:pan-y}.escena.arrastrando{cursor:grabbing;-webkit-user-select:none;user-select:none}\
.giro{display:grid;align-items:start}\
.cara{grid-area:1/1;position:relative;min-width:0;display:flex;flex-direction:column;--shade:0;transform-origin:50% 50%;will-change:transform}\
.reverso{visibility:hidden}\
.cara::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:8px;background:linear-gradient(90deg,rgba(0,0,0,.22),rgba(0,0,0,0) 65%);opacity:var(--shade)}\
.caja{position:relative;isolation:isolate;flex:1;zoom:var(--rsvp-zoom,1);width:100%;max-width:420px;margin:0 auto;background:#fff;border-radius:8px;padding:26px 24px;display:flex;flex-direction:column;justify-content:center;background-size:cover;background-position:50% 50%;background-repeat:no-repeat;box-shadow:var(--sombra);-webkit-user-select:text;user-select:text}\
.fondo-caja{position:absolute;inset:0;border-radius:inherit;overflow:hidden;z-index:-1;pointer-events:none}.fondo-caja .fc-c{position:absolute;inset:0}.fondo-caja .fc-i{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:cover;display:block}\
.saludo{margin:0 0 18px;padding-bottom:14px;border-bottom:1px solid rgba(0,0,0,.08);text-align:center}\
.saludo .nombres{font:400 calc(30px*var(--fz,1))/1.1 "Titulo Boda","Snell Roundhand","Brush Script MT",cursive;margin:0}\
.saludo .linea{margin:6px 0 0;font-size:calc(12px*var(--fz,1));letter-spacing:.06em;color:var(--suave)}\
.plazo{margin:0 0 18px;text-align:center;font-size:calc(12.5px*var(--fz,1));color:var(--suave)}\
.aviso-cierre{margin:0 0 18px;padding:12px 14px;border-radius:12px;background:#f6eeee;color:#7a3328;font-size:calc(13px*var(--fz,1));line-height:1.45;text-align:center}\
form{margin:0;padding:0}label,.lbl{display:block;margin:0 0 9px;font-weight:700;font-size:calc(16px*var(--fz,1));line-height:1.25}\
.campo{margin-bottom:22px}\
input[type=text],select,textarea{display:block;width:100%;margin:0;border:1px solid transparent;border-radius:14px;background-color:var(--campo);font:500 calc(16px*var(--fz,1))/1.3 Montserrat,system-ui,sans-serif;color:var(--texto);padding:0 14px;height:calc(42px*var(--fz,1));outline:none;box-shadow:none;transition:border-color .2s,box-shadow .2s;-webkit-appearance:none;appearance:none}\
select{padding-right:38px;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'14\' height=\'9\' viewBox=\'0 0 14 9\'%3E%3Cpath d=\'M1 1l6 6 6-6\' fill=\'none\' stroke=\'%237a7066\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 15px center}\
textarea{height:calc(96px*var(--fz,1));padding:12px 14px;resize:vertical}textarea.corto{height:calc(70px*var(--fz,1))}\
input:focus,select:focus,textarea:focus{border-color:var(--boton);box-shadow:0 0 0 3px color-mix(in srgb,var(--boton) 25%,transparent)}\
input[readonly]{color:color-mix(in srgb,var(--texto) 72%,transparent);cursor:not-allowed;filter:brightness(.97)}\
.logo-rsvp{display:block;margin:0 auto 18px;max-width:100%;height:auto}:disabled{opacity:.7;cursor:not-allowed}\
.invalido{border-color:var(--error)!important}.grupo.invalido{border:1px solid var(--error);border-radius:14px;padding:6px}\
.opciones{display:flex;flex-wrap:wrap;gap:8px}\
.opciones label{display:inline-flex;align-items:center;gap:8px;margin:0;padding:9px 14px;border-radius:999px;background:var(--campo);font-weight:500;font-size:calc(14px*var(--fz,1));cursor:pointer;border:1px solid transparent}\
.opciones input{accent-color:var(--boton);width:calc(16px*var(--fz,1));height:calc(16px*var(--fz,1));margin:0}\
.opciones label:has(input:checked){border-color:var(--boton);background:color-mix(in srgb,var(--boton) 12%,#fff)}\
details.mensaje{display:block;margin:0 0 22px}\
details.mensaje>summary{list-style:none;cursor:pointer;font-weight:700;font-size:calc(16px*var(--fz,1));line-height:1.25;display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:9px;-webkit-user-select:none;user-select:none}\
details.mensaje>summary::-webkit-details-marker{display:none}details.mensaje>summary::marker{content:""}\
details.mensaje>summary .opc{font-weight:500;font-size:calc(12px*var(--fz,1));color:var(--suave)}\
details.mensaje>summary::after{content:"";width:9px;height:9px;border-right:2px solid var(--suave);border-bottom:2px solid var(--suave);transform:rotate(45deg);transition:transform .2s;margin:-4px 4px 0 auto;flex:none}\
details.mensaje[open]>summary::after{transform:rotate(-135deg);margin-top:4px}\
.contador{margin-top:5px;text-align:right;font-size:calc(11px*var(--fz,1));color:var(--suave)}\
.ayuda{margin:8px 2px 0;font-size:calc(12.5px*var(--fz,1));line-height:1.45;color:var(--suave)}.ayuda.error{color:var(--error)}\
.acomp-lista{display:grid;gap:8px}.acomp-fila{display:flex;align-items:center;gap:10px;margin:0;font-weight:500}\
.acomp-fila input[type=checkbox]{flex:none;width:calc(20px*var(--fz,1));height:calc(20px*var(--fz,1));margin:0;accent-color:var(--boton);cursor:pointer}\
.acomp-fila input[type=text]{flex:1;min-width:0}.acomp-fila.fuera input[type=text]{opacity:.55}.acomp-fila.fuera input[type=text]:not(:placeholder-shown){text-decoration:line-through}\
.acciones-nombre{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px 16px}\
.enlace{background:none;border:0;padding:0;margin:0;cursor:pointer;font:600 calc(12.5px*var(--fz,1))/1.4 Montserrat,sans-serif;color:var(--boton-osc);text-decoration:underline;text-underline-offset:3px}\
.candidatos{margin-top:8px;display:grid;gap:6px}\
.candidatos button{display:block;width:100%;text-align:left;border:1px solid #eadfd5;background:#fff;border-radius:12px;padding:9px 12px;color:var(--texto);font:500 calc(13px*var(--fz,1))/1.3 Montserrat,sans-serif;cursor:pointer}\
.resp-novios{margin:0 0 22px;padding:14px 16px;border-radius:14px;background:#fbf6ea;border:1px solid #efe3c6}\
.resp-novios .t{margin:0 0 6px;font-weight:700;font-size:calc(13px*var(--fz,1));letter-spacing:.04em;color:var(--boton-osc)}\
.resp-novios .c{margin:0;font-size:calc(14px*var(--fz,1));line-height:1.5;white-space:pre-wrap}\
.enviar-fila{display:flex;justify-content:center}\
.btn-enviar{width:min(100%,calc(216px*var(--fz,1)));height:calc(38px*var(--fz,1));border:0;border-radius:999px;background:var(--boton);color:#fff;cursor:pointer;font:500 calc(14.5px*var(--fz,1))/1 Montserrat,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;transition:background .2s,transform .15s}\
.btn-enviar:hover{background:var(--boton-osc)}.btn-enviar:active{transform:scale(.98)}.btn-enviar:disabled{opacity:.6;cursor:wait}\
.estado{margin:14px 0 0;min-height:1.4em;text-align:center;font-size:calc(13px*var(--fz,1));line-height:1.45}.estado.ok{color:var(--ok);font-weight:600}.estado.error{color:var(--error)}\
.meta{margin:12px 0 0;text-align:center;font-size:calc(11.5px*var(--fz,1));line-height:1.6;color:var(--suave)}\
.ver-tarjeta{display:flex;justify-content:center;margin-top:14px}.ver-tarjeta .enlace{display:inline-flex;align-items:center;gap:6px;text-decoration:none}\
.trampa{position:absolute;left:0;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);opacity:0;pointer-events:none}\
button:focus-visible,summary:focus-visible{outline:2px solid var(--boton-osc);outline-offset:3px}\
.std{flex:1;zoom:var(--rsvp-zoom,1);width:100%;max-width:420px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:12px;position:relative}\
.sello-mesa{position:absolute;left:50%;top:38%;z-index:5;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;padding:16px 26px;border-radius:20px;background:#15803d;color:#fff;font:800 30px/1.1 Montserrat,system-ui,sans-serif;box-shadow:0 18px 45px rgba(0,0,0,.3);pointer-events:none;white-space:nowrap;animation:sello 3.6s cubic-bezier(.3,1.4,.5,1) forwards}\
.sello-mesa small{font-size:12px;letter-spacing:.18em;text-transform:uppercase;opacity:.85;font-weight:700}\
@keyframes sello{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.06)}20%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(.95)}}\
.icono.llama-mesa{animation:pulso-mesa 1.2s ease-out 5}\
.aviso-mesa{display:flex;align-items:center;gap:10px;margin:0 0 14px;padding:11px 14px;border-radius:14px;background:#fef3c7;color:#78350f;font-size:13.5px;font-weight:600;line-height:1.35}\
.aviso-mesa button{all:unset;cursor:pointer;flex:none;padding:7px 12px;border-radius:999px;background:var(--boton);color:#fff;font-weight:700;font-size:13px}\
.std canvas{display:block;width:100%;height:auto;aspect-ratio:5/7;border-radius:8px;box-shadow:var(--sombra);background:#fbf8f3}\
.iconos{display:flex;justify-content:center;flex-wrap:nowrap;gap:clamp(6px,2.2vw,10px);width:100%}\
.icono{flex:0 1 48px;min-width:36px;aspect-ratio:1;height:auto;border-radius:50%;border:1.5px solid var(--boton-osc);background:#fff;color:var(--boton-osc);display:grid;place-items:center;cursor:pointer;padding:0}\
.icono.principal{background:var(--boton);border-color:var(--boton);color:#fff}\
.icono.destacado{position:relative;border-width:2px;box-shadow:0 0 0 0 color-mix(in srgb,var(--boton) 55%,transparent);animation:pulso-mesa 2.4s ease-out 4}\
@keyframes pulso-mesa{70%{box-shadow:0 0 0 12px transparent}}\
.con-ico{position:relative}.con-ico input{padding-right:40px}\
.busca-ico{position:absolute;right:12px;top:50%;width:18px;height:18px;margin-top:-9px;border-radius:50%;border:2px solid color-mix(in srgb,var(--boton) 30%,transparent);border-top-color:var(--boton-osc);animation:gira-busca .8s linear infinite}\
@keyframes gira-busca{to{transform:rotate(360deg)}}\
.ver-tarjeta{gap:18px;flex-wrap:wrap}\
.mi-mesa{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;background:rgba(30,24,20,.5);animation:aparece-mesa .3s ease}\
@keyframes aparece-mesa{from{opacity:0}}\
.mi-mesa .hoja{width:min(100%,560px);max-height:100%;overflow:auto;background:#fff;border-radius:22px;padding:20px 18px 18px;box-shadow:0 30px 80px rgba(0,0,0,.35);text-align:center;font-family:Montserrat,system-ui,sans-serif;color:var(--texto)}\
.mi-mesa .eti{margin:0;font-size:11.5px;letter-spacing:.2em;text-transform:uppercase;color:var(--suave)}\
.mi-mesa h3{margin:4px 0 2px;font:italic 700 44px/1.05 Georgia,serif;color:var(--boton-osc)}\
.mi-mesa .asi{margin:0 0 6px;font-weight:600;font-size:14px}\
.mi-mesa .dib{margin:6px auto 4px;max-width:100%}\
.mi-mesa .junto{margin:12px 0 0;padding:12px 14px;border-radius:14px;background:#faf7f3;text-align:left}\
.mi-mesa .junto p{margin:0 0 6px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--suave)}\
.mi-mesa .junto ol{margin:0;padding:0;list-style:none;display:grid;gap:5px;font-size:13.5px;line-height:1.35}\
.mi-mesa .junto li{display:flex;gap:8px;align-items:baseline}.mi-mesa .junto li i{flex:none;width:9px;height:9px;border-radius:50%;background:#b9aea3;transform:translateY(-1px)}\
.mi-mesa .junto li.tuya{font-weight:700}.mi-mesa .junto li.tuya i{background:var(--acento,var(--boton))}\
.mi-mesa .nota{margin:6px 0 0;font-size:12px;line-height:1.5;color:var(--suave)}\
.mi-mesa .resp-novios{text-align:left;margin:14px 0 0}\
.mi-mesa .cerrar{margin-top:16px;border:0;border-radius:999px;background:var(--boton);color:#fff;padding:11px 26px;cursor:pointer;font:600 13px/1 Montserrat,sans-serif;letter-spacing:.06em;text-transform:uppercase}\
.icono svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.icono:active{transform:scale(.94)}\
.btn-confirmar{border:0;border-radius:999px;background:var(--boton);color:#fff;padding:11px 22px;cursor:pointer;font:600 13px/1 Montserrat,sans-serif;letter-spacing:.06em;text-transform:uppercase}\
.menu-cal{display:grid;gap:8px;width:100%;max-width:300px;padding:12px;background:#fff;border-radius:14px;box-shadow:var(--sombra)}\
.menu-cal button{border:1px solid #eadfd5;background:#fff;border-radius:12px;padding:11px 12px;cursor:pointer;font:600 13px/1.2 Montserrat,sans-serif;color:var(--texto);text-align:left}\
.aviso-std{min-height:1.3em;margin:0;text-align:center;font-size:13px;color:var(--ok)}\
'; /* sin @media (prefers-reduced-motion): las animaciones corren siempre */

  var I = {
    giro: '<path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M12 13v5M9.5 15.5h5"/>',
    compartir: '<path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
    copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    imprimir: '<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/>',
    mesa: (window.PYD && window.PYD.ICONO_PLANO) || '<circle cx="12" cy="12" r="4.2"/><circle cx="12" cy="3.6" r="1.6"/><circle cx="12" cy="20.4" r="1.6"/><circle cx="3.6" cy="12" r="1.6"/><circle cx="20.4" cy="12" r="1.6"/><circle cx="6.1" cy="6.1" r="1.4"/><circle cx="17.9" cy="17.9" r="1.4"/>'
  };
  var svg = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>'; };
  var ib = function (id, k, t, cls, extra) { return '<button type="button" class="icono' + (cls ? ' ' + cls : '') + '" id="' + id + '" data-ta="' + t + '"' + (extra || '') + '>' + svg(k) + '</button>'; };
  var HTML = '<style>' + ESTILOS + '</style><div class="rsvp-raiz"><div class="escena" id="escena"><div class="giro" id="giro">' +
    '<section class="cara frente" id="frente" data-ta="frenteAria"><div class="caja" id="caja"><div class="fondo-caja" id="fondo-caja" aria-hidden="true"><i class="fc-c"></i><img class="fc-i" alt="" hidden></div>' +
      '<img class="logo-rsvp" id="logo-rsvp" alt="" hidden>' +
      '<header class="saludo" id="saludo" hidden><p class="nombres" id="saludo-nombre"></p><p class="linea" id="saludo-linea"></p></header>' +
      '<p class="plazo" id="plazo" hidden></p><p class="aviso-cierre" id="aviso-cierre" hidden></p>' +
      '<form id="form" novalidate autocomplete="off">' +
        '<div class="campo" id="campo-nombre"><label for="nombre" data-t="nombreLbl"></label><div class="con-ico"><input type="text" id="nombre" maxlength="80" autocomplete="name" required><i class="busca-ico" id="busca-ico" aria-hidden="true" hidden></i></div>' +
          '<p class="ayuda" id="ayuda-nombre" hidden></p><div class="candidatos" id="candidatos" hidden></div>' +
          '<div class="acciones-nombre"><button type="button" class="enlace" id="btn-buscar" data-t="buscar" hidden></button>' +
          '<button type="button" class="enlace" id="btn-cambiar" data-t="cambiar" hidden></button></div></div>' +
        '<div class="campo"><label for="asistencia" data-t="asisLbl"></label><select id="asistencia" required>' +
          '<option value="" data-t="selOpcion"></option><option value="si" data-t="si"></option><option value="no" data-t="no"></option></select></div>' +
        '<div class="campo" id="campo-pases" hidden><label for="pases" data-t="pasesLbl"></label><select id="pases"></select><p class="ayuda" id="ayuda-pases"></p></div>' +
        '<div class="campo" id="campo-acomp" hidden><p class="lbl" data-t="acompLbl"></p>' +
          '<div class="acomp-lista" id="acomp-lista"></div><textarea id="acompanantes" class="corto" maxlength="500" data-tph="acompPh" hidden tabindex="-1" aria-hidden="true"></textarea><p class="ayuda" id="ayuda-acomp"></p></div>' +
        '<div id="extras"></div>' +
        '<details class="mensaje" id="det-mensaje"><summary><span data-t="msgLbl"></span> <span class="opc" data-t="opcional"></span></summary>' +
          '<textarea id="mensaje" maxlength="1000" data-ta="msgAria"></textarea><div class="contador"><span id="contador">0</span>/1000</div></details>' +
        '<section class="resp-novios" id="resp-novios" hidden><p class="t">\ud83d\udc8c <span data-t="respNovios"></span></p><p class="c" id="resp-novios-txt"></p></section>' +
        '<div class="trampa" aria-hidden="true"><label>- <input type="text" id="web" tabindex="-1" autocomplete="off"></label></div>' +
        '<div class="enviar-fila"><button type="submit" class="btn-enviar" id="btn-enviar"></button></div>' +
        '<p class="estado" id="estado" role="status" aria-live="polite"></p><p class="meta" id="meta" hidden></p>' +
      '</form>' +
      '<div class="ver-tarjeta"><button type="button" class="enlace" id="btn-ver-mesa" hidden><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' + I.mesa + '</svg><span data-t="verMesa"></span></button><button type="button" class="enlace" id="btn-ver-tarjeta"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I.giro + '</svg><span data-t="voltear"></span></button></div>' +
    '</div></section>' +
    '<section class="cara reverso" id="reverso" data-ta="reversoAria" inert aria-hidden="true"><div class="std">' +
      '<canvas id="tarjeta" width="1200" height="1680" role="img"></canvas>' +
      '<button type="button" class="btn-confirmar" id="btn-confirmar" data-t="confirmar" hidden></button>' +
      '<div class="iconos" role="toolbar" data-ta="accionesAria">' +
        ib('btn-volver', 'giro', 'volver', 'principal') + ib('btn-mesa', 'mesa', 'miMesa', 'destacado', ' hidden') + ib('btn-cal', 'cal', 'cal', '', ' aria-expanded="false"') +
        ib('btn-compartir', 'compartir', 'compartir', '', ' hidden') + ib('btn-copiar', 'copiar', 'copiar') + ib('btn-imprimir', 'imprimir', 'imprimir') + '</div>' +
      '<div class="menu-cal" id="menu-cal" hidden><button type="button" id="cal-ics" data-t="calIcs"></button><button type="button" id="cal-google">Google Calendar</button></div>' +
      '<p class="aviso-std" id="aviso-std" role="status" aria-live="polite"></p>' +
    '</div></section></div></div></div>';

  var RAIZ = HOST.shadowRoot || (HOST.attachShadow ? HOST.attachShadow({ mode: 'open' }) : HOST);
  RAIZ.innerHTML = HTML;
  if (!document.getElementById('rsvp-fuentes')) {
    var lf = document.createElement('link'); lf.id = 'rsvp-fuentes'; lf.rel = 'stylesheet';
    lf.href = 'https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap';
    (document.head || document.documentElement).appendChild(lf);
  }
  var $ = function (id) { return RAIZ.getElementById ? RAIZ.getElementById(id) : RAIZ.querySelector('#' + id); };
  var el = {};
  ['form', 'logo-rsvp', 'campo-nombre', 'nombre', 'asistencia', 'pases', 'mensaje', 'det-mensaje', 'contador', 'saludo', 'saludo-nombre', 'saludo-linea',
   'ayuda-nombre', 'candidatos', 'btn-buscar', 'btn-cambiar', 'btn-enviar', 'estado', 'meta', 'resp-novios', 'resp-novios-txt',
   'web', 'campo-pases', 'ayuda-pases', 'campo-acomp', 'acompanantes', 'acomp-lista', 'ayuda-acomp', 'extras', 'plazo', 'aviso-cierre', 'caja', 'fondo-caja',
   'escena', 'giro', 'frente', 'reverso', 'tarjeta', 'btn-ver-tarjeta', 'btn-volver', 'btn-cal', 'menu-cal', 'cal-ics',
   'cal-google', 'btn-compartir', 'btn-copiar', 'btn-imprimir', 'btn-confirmar', 'aviso-std', 'btn-mesa', 'btn-ver-mesa', 'busca-ico']
    .forEach(function (id) { el[id.replace(/-(\w)/g, function (_, c) { return c.toUpperCase(); })] = $(id); });

  /* ================================================================ estado */
  var q = new URLSearchParams(location.search);
  var CODIGO_URL = (q.get('to') || q.get('codigo') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  var PASE_URL = q.get('pase') || q.get('pases');
  var LANG_URL = (q.get('lang') || '').toLowerCase().slice(0, 2);
  var cfg = { form: DEF_FORM, tarjeta: DEF_TARJETA, nombre: '', urlRsvp: '', urlInvitacion: '', pasesMax: 10, idiomas: ['es'] };
  var estado = { listo: false, modo: 'nuevo', codigo: '', pases: 1, existente: false, tratamiento: '', g: null,
                 abierto: true, fechaLimite: null, permitirNuevos: true };
  estado.pases = Math.max(1, Math.min(10, parseInt(PASE_URL, 10) || 1));

  /* ================================================================ utilidades */
  function fechaLarga(iso) { var d = iso ? new Date(iso) : null; return d && !isNaN(d) ? d.toLocaleString(T('loc'), { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: lang === 'en' ? 'h12' : 'h23' }) : ''; }
  function fechaCorta(iso) { var d = iso ? new Date(iso) : null; return d && !isNaN(d) ? d.toLocaleDateString(T('loc'), { day: 'numeric', month: 'long' }) : ''; }
  function conTrato(g) { var t = (g.tratamiento || '').trim(), n = g.nombre || ''; return t && n.toLowerCase().indexOf(t.toLowerCase()) !== 0 ? t + ' ' + n : n; }
  function mensajeEstado(txt, tipo) { el.estado.textContent = txt || ''; el.estado.className = 'estado' + (tipo ? ' ' + tipo : ''); }
  function ayuda(txt, error) { el.ayudaNombre.hidden = !txt; el.ayudaNombre.textContent = txt || ''; el.ayudaNombre.className = 'ayuda' + (error ? ' error' : ''); }
  var avisoT;
  function avisoStd(txt) { el.avisoStd.textContent = txt; clearTimeout(avisoT); avisoT = setTimeout(function () { el.avisoStd.textContent = ''; }, 4000); }
  function actualizarContador() { el.contador.textContent = el.mensaje.value.length; }
  function emitir(n, d) { try { window.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} }
  function oscurecer(hex, f) { var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex; var n = parseInt(m[1], 16);
    var c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(v * (1 - f)); }); return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
  function conTo(base, cod) { var u; try { u = new URL(base || location.href, location.href); } catch (e) { u = new URL(location.href); }
    if (!base) { u.search = ''; } u.hash = ''; u.searchParams.delete('to'); if (cod) u.searchParams.set('to', cod); return u.toString(); }
  function nombres(t) { return String(t || '').split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean); }

  /* ================================================================ idioma */
  function aplicarTextos() {
    RAIZ.querySelectorAll('[data-t]').forEach(function (n) { n.textContent = T(n.dataset.t); });
    RAIZ.querySelectorAll('[data-tph]').forEach(function (n) { n.placeholder = T(n.dataset.tph); });
    RAIZ.querySelectorAll('[data-ta]').forEach(function (n) { n.setAttribute('aria-label', T(n.dataset.ta)); if (n.tagName === 'BUTTON') n.title = T(n.dataset.ta); });
    el.btnEnviar.textContent = estado.g && estado.g.primera ? T('actualizar') : T('enviar');
  }
  function elegirIdioma() {
    var disp = cfg.idiomas, guardado = '';
    try { guardado = sessionStorage.getItem('pyd.lang.' + PYD.slug) || ''; } catch (e) {}
    if (disp.indexOf(LANG_URL) >= 0) return LANG_URL;
    if (disp.indexOf(guardado) >= 0) return guardado;
    if (disp.length > 1) return /^en/i.test(navigator.language || '') ? 'en' : disp[0];
    return disp[0] || 'es';
  }
  function cambiarIdioma(l, recordar) {
    if (!TXT[l]) return;
    if (recordar) { try { sessionStorage.setItem('pyd.lang.' + PYD.slug, l); } catch (e) {} }
    var resp = estado.listo ? leerRespuestas() : null;
    lang = l; HOST.setAttribute('lang', l);
    aplicarTextos();
    if (estado.listo) {
      renderPreguntas(); if (resp) cargarRespuestas({ respuestas: resp, acompanantes: el.acompanantes.value });
      llenarPases(estado.pases, parseInt(el.pases.value, 10) || estado.pases);
      actualizarCondicionales(); pintarSaludo(); pintarMeta(estado.g); pintarCierre(); mensajeEstado('');
      pintarTarjeta();
    }
    ponerCredito();
    emitir('rsvp:idioma', l);
  }
  window.RSVP_IDIOMA = { actual: function () { return lang; }, disponibles: function () { return cfg.idiomas.slice(); }, cambiar: function (l) { cambiarIdioma(l, true); } };
  lang = TXT[LANG_URL] ? LANG_URL : 'es';
  aplicarTextos();

  /* ================================================================ revelado (sin parpadeo)
     Mientras llega la configuración del evento el formulario está oculto (opacity 0): así no se ve primero la versión «genérica» y luego
     el cambio de colores, fondo, logo, idioma y preguntas. Se muestra cuando la configuración, el fondo del formulario, el logo y las
     tipografías están listos (tope de 3 s) y avisa con el evento 'rsvp:listo' (rsvp.html lo usa para quitar su pantalla de carga). */
  var revelado = false;
  function imgLista(im) { return new Promise(function (ok) { if (!im || !im.getAttribute('src') || im.hidden || im.complete) return ok(); im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }); }
  function fuentesListas() {
    var l = document.getElementById('rsvp-fuentes'), p = l && !l.sheet ? new Promise(function (ok) { l.addEventListener('load', ok, { once: true }); l.addEventListener('error', ok, { once: true }); }) : Promise.resolve();
    return p.then(function () { return document.fonts && document.fonts.load ? Promise.all([document.fonts.load('500 16px Montserrat'), document.fonts.load('700 16px Montserrat')]).catch(function () {}) : null; });
  }
  function esperarRecursos() {
    var ps = [fuentesListas()], fo = (cfg.tarjeta.fondos || {}).formulario || {};
    if (fo.tipo === 'imagen') ps.push(resolverFondo('formulario').then(function (u) { return new Promise(function (ok) { var im = new Image(); im.onload = im.onerror = ok; im.src = u; }); }));
    if (cfg.form.logo && cfg.form.logo.mostrar) ps.push(imgLista(el.logoRsvp));
    if (window.RSVP_PAGINA_LISTA) ps.push(window.RSVP_PAGINA_LISTA);
    return Promise.race([Promise.all(ps), new Promise(function (ok) { setTimeout(ok, 3000); })]);
  }
  function revelarForm() {
    if (revelado) return; revelado = true;
    requestAnimationFrame(function () { RAIZ.querySelector('.rsvp-raiz').classList.add('listo'); emitir('rsvp:listo'); });
  }
  setTimeout(revelarForm, 7000);   /* red de seguridad: nunca queda oculto */

  /* ================================================================ configuración del proyecto */
  /* Crédito "Hecho con amor" (modo configurable por evento). La página anfitriona puede desactivarlo con window.PYD_SIN_CREDITO = true */
  function ponerCredito() { if (window.PYD_SIN_CREDITO || !PYD.credito || !cfg.credito) return; PYD.credito({ modo: cfg.credito, lang: lang, oscuro: !!window.PYD_CREDITO_OSCURO }); }
  function aplicarFondos() {
    var F = cfg.tarjeta.fondos, fo = F.formulario || {}, ft = F.tarjeta || {}, caja = el.caja;
    caja.style.backgroundColor = 'transparent'; caja.style.backgroundImage = 'none';       /* el fondo lo pinta la capa .fondo-caja (con opacidad, zoom y posición) */
    pintarCapa(el.fondoCaja, 'formulario', '#fff');
    caja.style.boxShadow = fo.tipo === 'transparente' ? 'none' : '';
    el.tarjeta.style.background = 'transparent';                                           /* la tarjeta dibuja su propio fondo en el lienzo */
    el.tarjeta.style.boxShadow = ft.tipo === 'transparente' ? 'none' : '';
    RAIZ.querySelector('.rsvp-raiz').style.setProperty('--campo', rgba(cfg.tarjeta.colores.campo || '#F9F5F2', cfg.tarjeta.campo_alfa));
    RAIZ.querySelector('.rsvp-raiz').style.setProperty('--fz', escala(cfg.form.escala_fuente));   /* tamaño de todas las letras del formulario (50–200 %) */
    var L = cfg.form.logo || {};
    el.logoRsvp.hidden = !L.mostrar;
    if (L.mostrar) {
      el.logoRsvp.style.width = Math.max(40, Math.min(360, parseInt(L.ancho, 10) || 140)) + 'px';
      el.logoRsvp.onerror = function () { el.logoRsvp.hidden = true; };
      if (el.logoRsvp.getAttribute('src') !== urlEvento('rsvp_logo.png')) el.logoRsvp.src = urlEvento('rsvp_logo.png');
    }
  }
  function aplicarProyecto(p) {
    if (!p) return revelarForm();
    cfg.nombre = p.nombre || ''; cfg.urlRsvp = p.urlRsvp || ''; cfg.urlInvitacion = p.urlInvitacion || '';
    cfg.pasesMax = p.pasesMax || 10;
    cfg.idiomas = String(p.idioma || 'es').split(',').filter(function (x) { return TXT[x]; });
    if (!cfg.idiomas.length) cfg.idiomas = ['es'];
    cfg.form = fusionar(DEF_FORM, p.formulario || {});
    cfg.form.preguntas = Array.isArray((p.formulario || {}).preguntas) ? p.formulario.preguntas : [];
    cfg.tarjeta = fusionar(DEF_TARJETA, p.tarjeta || {});
    cfg.tarjeta.textos = (p.tarjeta || {}).textos || {};
    estado.fechaLimite = p.fechaLimite || null; estado.abierto = p.abierto !== false; estado.inactivo = p.activo === false; estado.permitirNuevos = p.permitirNuevos !== false;
    if (!estado.existente) estado.pases = Math.max(1, Math.min(cfg.pasesMax, parseInt(PASE_URL, 10) || 1));
    var raiz = RAIZ.querySelector('.rsvp-raiz'), ac = cfg.tarjeta.colores.acento;
    /* Texto y Texto suave del panel también pintan el formulario (preguntas, ayudas, contador, fechas…), igual que la tarjeta */
    var C0 = (p.tarjeta || {}).colores || {};                 /* solo si el evento los guardó: sin colores guardados, el formulario se ve como siempre */
    if (/^#[0-9a-f]{6}$/i.test(C0.tinta || '')) raiz.style.setProperty('--texto', C0.tinta);
    if (/^#[0-9a-f]{6}$/i.test(C0.suave || '')) raiz.style.setProperty('--suave', C0.suave);
    raiz.style.setProperty('--boton', ac); raiz.style.setProperty('--boton-osc', oscurecer(ac, .14)); raiz.style.setProperty('--ok', oscurecer(ac, .3));   /* avisos «ok»: el acento del evento, más oscuro para que se lea */
    el.detMensaje.hidden = !cfg.form.permitir_mensaje;
    aplicarGiro();
    aplicarFondos(); aplicarFondoPagina();
    lang = elegirIdioma(); HOST.setAttribute('lang', lang); aplicarTextos();
    renderPreguntas();
    if (!estado.existente) llenarPases(estado.pases, estado.pases);
    estado.listo = true; el.btnEnviar.disabled = false;
    actualizarCondicionales(); pintarCierre(); pintarSaludo(); bloquearNombre(el.nombre.readOnly);
    if (estado.g) cargarRespuestas(estado.g);
    cfg.credito = p.credito || 'flotante'; ponerCredito();
    emitir('rsvp:proyecto', p); emitir('rsvp:idioma', lang);
    pintarTarjeta();
    esperarRecursos().then(revelarForm);
  }

  /* ================================================================ preguntas configurables */
  function renderPreguntas() {
    el.extras.innerHTML = '';
    cfg.form.preguntas.forEach(function (pq, i) {
      if (!pq || !pq.id) return;
      var id = 'pq-' + i, d = document.createElement('div'), tipo = pq.tipo || 'texto', ops = Array.isArray(pq.opciones) ? pq.opciones : [];
      d.className = 'campo'; d.dataset.pregunta = pq.id; d.dataset.tipo = tipo; if (pq.solo_si_asiste) d.dataset.siAsiste = '1';
      var lab = (pq.obligatoria ? '*' : '') + (pq.etiqueta || pq.id);
      if (tipo === 'multiple') {
        var g = document.createElement('div'); g.className = 'lbl'; g.textContent = lab; g.id = id + '-l';
        var box = document.createElement('div'); box.className = 'opciones grupo'; box.setAttribute('role', 'group'); box.setAttribute('aria-labelledby', id + '-l');
        ops.forEach(function (o) { var l = document.createElement('label'), c = document.createElement('input'); c.type = 'checkbox'; c.value = o; l.appendChild(c); l.appendChild(document.createTextNode(o)); box.appendChild(l); });
        d.appendChild(g); d.appendChild(box);
      } else {
        var l2 = document.createElement('label'); l2.htmlFor = id; l2.textContent = lab; d.appendChild(l2);
        var inp;
        if (tipo === 'parrafo') { inp = document.createElement('textarea'); inp.className = 'corto'; inp.maxLength = 500; }
        else if (tipo === 'opcion' || tipo === 'sino') {
          inp = document.createElement('select');
          var lista = tipo === 'sino' ? [['si', T('siCorto')], ['no', T('noCorto')]] : ops.map(function (o) { return [o, o]; });
          var o0 = document.createElement('option'); o0.value = ''; o0.textContent = T('selOpcion'); inp.appendChild(o0);
          lista.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; inp.appendChild(op); });
        } else { inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 300; }
        inp.id = id; d.appendChild(inp);
        inp.addEventListener('input', function () { inp.classList.remove('invalido'); });
      }
      if (pq.ayuda) { var a = document.createElement('p'); a.className = 'ayuda'; a.textContent = pq.ayuda; d.appendChild(a); }
      el.extras.appendChild(d);
    });
    if (!estado.abierto) el.extras.querySelectorAll('input,select,textarea').forEach(function (x) { x.disabled = true; });
  }
  function leerRespuestas() {
    var r = {};
    el.extras.querySelectorAll('[data-pregunta]').forEach(function (d) {
      if (d.hidden) return;
      var k = d.dataset.pregunta;
      if (d.dataset.tipo === 'multiple') { var v = [].map.call(d.querySelectorAll('input:checked'), function (c) { return c.value; }); if (v.length) r[k] = v; }
      else { var x = d.querySelector('input,select,textarea').value.trim(); if (x) r[k] = x; }
    });
    return r;
  }
  function cargarRespuestas(g) {
    var r = g.respuestas || {};
    el.extras.querySelectorAll('[data-pregunta]').forEach(function (d) {
      var v = r[d.dataset.pregunta];
      if (d.dataset.tipo === 'multiple') d.querySelectorAll('input').forEach(function (c) { c.checked = Array.isArray(v) && v.indexOf(c.value) >= 0; });
      else d.querySelector('input,select,textarea').value = v == null ? '' : v;
    });
    el.acompanantes.value = g.acompanantes || '';
    iniciarAcomp(g.acompanantes);
  }

  /* ================================================================ acompañantes (v1.3.2)
     Antes: un cuadro de texto «separados por comas». Ahora:
       · Sin nombres previos: después de «¿Cuántos asistirán?» aparece un campo por acompañante.
       · Con nombres previos (importación del Excel o una respuesta anterior): lista con casillas ✓ para marcar quiénes irán, cada nombre
         editable (si está mal escrito o cambia de persona) y filas vacías hasta completar los pases. Marcar o desmarcar ajusta «¿Cuántos
         asistirán?» (y al revés). Lo que se envía es el mismo texto de siempre («Nombre, Nombre») en el textarea oculto: el SQL, el panel,
         la recepción y el Excel no cambian. */
  var acomp = [], acompBase = 0;
  function iniciarAcomp(texto) { var b = nombres(texto); acompBase = b.length; acomp = b.map(function (x) { return { nombre: x, va: true }; }); }
  function modoLista() { return acompBase > 0 && !el.campoPases.hidden; }
  function acompElegidos() { var n = pasesElegidos() - 1; return modoLista() ? acomp.filter(function (a) { return a.va; }) : acomp.slice(0, Math.max(0, n)); }
  function syncAcomp() {
    var ok = acompElegidos().map(function (a) { return a.nombre.trim(); }).filter(Boolean);
    el.acompanantes.value = ok.join(', ');
    var n = pasesElegidos() - 1;
    el.ayudaAcomp.textContent = (modoLista() ? T('acompMarca') : n === 1 ? T('acomp1') : T('acompN', { n: n })) + (n > 0 ? ' \u00b7 ' + T('deN', { k: Math.min(ok.length, n), n: n }) : '');
  }
  function pintarAcomp() {
    var n = Math.max(0, pasesElegidos() - 1), lista = modoLista(), filas = lista ? Math.max(acompBase, estado.pases - 1) : n;
    while (acomp.length < filas) acomp.push({ nombre: '', va: false });
    if (lista) {                                                             // las casillas marcadas siguen a «¿Cuántos asistirán?»
      var marc = acomp.slice(0, filas).filter(function (a) { return a.va; });
      for (var k = filas - 1; marc.length > n && k >= 0; k--) if (acomp[k].va && !acomp[k].nombre.trim()) { acomp[k].va = false; marc.pop(); }
      for (k = filas - 1; marc.length > n && k >= 0; k--) if (acomp[k].va) { acomp[k].va = false; marc.pop(); }
      for (k = 0; marc.length < n && k < filas; k++) if (!acomp[k].va && acomp[k].nombre.trim()) { acomp[k].va = true; marc.push(1); }
      for (k = 0; marc.length < n && k < filas; k++) if (!acomp[k].va) { acomp[k].va = true; marc.push(1); }
      acomp.slice(filas).forEach(function (a) { a.va = false; });
    }
    var dis = !estado.abierto ? ' disabled' : '';
    el.acompLista.innerHTML = acomp.slice(0, filas).map(function (a, i) {
      var ph = escH(filas === 1 ? T('acompPh1') : T('acompPhK', { k: i + 1 }));
      return '<div class="acomp-fila' + (lista && !a.va ? ' fuera' : '') + '">' + (lista ? '<input type="checkbox" data-ac="' + i + '"' + (a.va ? ' checked' : '') + dis + ' aria-label="' + ph + '">' : '') +
        '<input type="text" data-an="' + i + '" maxlength="80" autocomplete="off" placeholder="' + ph + '" value="' + escH(a.nombre) + '"' + dis + '></div>';
    }).join('');
    syncAcomp();
  }
  el.acompLista.addEventListener('input', function (e) {
    var i = e.target.dataset.an; if (i == null) return;
    e.target.classList.remove('invalido'); acomp[+i].nombre = e.target.value;
    if (modoLista() && e.target.value.trim() && !acomp[+i].va) { acomp[+i].va = true; return ajustarPasesAcomp(); }   // escribió en una fila vacía: va
    syncAcomp();
  });
  el.acompLista.addEventListener('change', function (e) {
    var i = e.target.dataset.ac; if (i == null) return;
    acomp[+i].va = e.target.checked; ajustarPasesAcomp();
  });
  /* marcar/desmarcar → «¿Cuántos asistirán?» = yo + marcados (dentro de los pases asignados) */
  function ajustarPasesAcomp() {
    var m = acomp.filter(function (a) { return a.va; }).length, v = Math.max(1, Math.min(estado.pases, 1 + m));
    var foco = RAIZ.activeElement && RAIZ.activeElement.dataset ? RAIZ.activeElement.dataset.an : null;
    el.pases.value = String(v); actualizarCondicionales();
    if (foco != null) { var f = el.acompLista.querySelector('[data-an="' + foco + '"]'); if (f) { f.focus(); var L = f.value.length; try { f.setSelectionRange(L, L); } catch (x) {} } }
  }

  /* ================================================================ formulario */
  function llenarPases(asignados, valor) {
    el.pases.innerHTML = '';
    for (var i = 1; i <= asignados; i++) {
      var o = document.createElement('option'); o.value = i;
      o.textContent = i === 1 ? T('soloYo') : T('yoMas', { n: i, k: i - 1 });
      el.pases.appendChild(o);
    }
    el.pases.value = String(Math.max(1, Math.min(asignados, valor || asignados)));
    el.ayudaPases.textContent = T('tienes', { p: T('pasesRes', { n: asignados }) });
  }
  function pasesElegidos() { return cfg.form.preguntar_pases ? (parseInt(el.pases.value, 10) || estado.pases) : estado.pases; }
  function actualizarCondicionales() {
    var si = el.asistencia.value === 'si';
    el.campoPases.hidden = !(si && cfg.form.preguntar_pases && estado.pases > 1);
    var n = pasesElegidos() - 1;
    el.campoAcomp.hidden = !(si && cfg.form.pedir_acompanantes && (n > 0 || modoLista()));   // con lista ✓ se ve aunque desmarquen a todos
    if (!el.campoAcomp.hidden) pintarAcomp();
    el.extras.querySelectorAll('[data-pregunta]').forEach(function (d) { d.hidden = d.dataset.siAsiste === '1' && !si; });
  }
  function pintarSaludo() {
    if (!cfg.form.mostrar_saludo) { el.saludo.hidden = true; return; }
    var mesa = estado.g && estado.g.mesa ? ' \u00b7 ' + T('mesa') + ' ' + estado.g.mesa : '';
    if (!estado.existente) {
      el.saludo.hidden = !PASE_URL;
      el.saludoNombre.textContent = T('bienvenida');
      el.saludoLinea.textContent = T('pasesRes', { n: estado.pases });
      return;
    }
    el.saludo.hidden = false;
    el.saludoNombre.textContent = conTrato({ tratamiento: estado.tratamiento, nombre: el.nombre.value.trim() });
    el.saludoLinea.textContent = T('pasesRes', { n: estado.pases }) + mesa;
  }
  function pintarMeta(g) {
    if (!g || !g.primera || cfg.form.mostrar_fechas === false) { el.meta.hidden = true; return; }
    var partes = [T('primera') + ': ' + fechaLarga(g.primera)];
    if (g.ultima) partes.push(T('ultima') + ': ' + fechaLarga(g.ultima));
    partes.push(T('ediciones') + ': ' + (g.ediciones || 1));
    el.meta.textContent = '';
    partes.forEach(function (t, i) { if (i) el.meta.appendChild(document.createElement('br')); el.meta.appendChild(document.createTextNode(t)); });
    el.meta.hidden = false;
  }
  function pintarCierre() {
    var f = estado.fechaLimite;
    el.plazo.hidden = !f || !estado.abierto || estado.inactivo;
    if (f) el.plazo.textContent = T('plazo', { f: fechaLarga(f) });
    el.avisoCierre.hidden = estado.abierto;
    if (!estado.abierto) {
      el.avisoCierre.textContent = estado.inactivo || !f ? T('inactivo') : T('cerrado', { f: fechaLarga(f) });
      el.form.querySelectorAll('input,select,textarea').forEach(function (x) { x.disabled = true; });
      el.btnEnviar.hidden = true; el.btnBuscar.hidden = true; el.btnCambiar.hidden = true;
    }
  }
  function bloquearNombre(si) {
    el.nombre.readOnly = !!si;
    /* Opción: con link personal (?to=CÓDIGO) no mostrar el campo "Nombre completo" */
    el.campoNombre.hidden = !!si && estado.modo === 'codigo' && cfg.form.mostrar_nombre_codigo === false;
    el.btnCambiar.hidden = !(si && estado.modo === 'editar') || !estado.abierto;
    el.btnBuscar.hidden = !!si || !estado.abierto;
  }
  function cargarInvitado(g, modo) {
    estado.modo = modo; estado.existente = true; estado.codigo = g.codigo || ''; estado.tratamiento = g.tratamiento || '';
    estado.pases = g.pases || 1; estado.g = g;
    el.nombre.value = g.nombre; el.nombre.classList.remove('invalido');
    el.asistencia.value = g.asistenciaCodigo || '';
    llenarPases(estado.pases, g.pasesConfirmados || estado.pases);
    el.mensaje.value = g.mensaje || ''; actualizarContador(); el.detMensaje.open = !!g.mensaje;
    cargarRespuestas(g);
    el.respNovios.hidden = !g.respuestaNovios; el.respNoviosTxt.textContent = g.respuestaNovios || '';
    el.btnEnviar.textContent = g.primera ? T('actualizar') : T('enviar');
    ayuda(''); el.candidatos.hidden = true; el.candidatos.innerHTML = '';
    actualizarCondicionales(); bloquearNombre(true); pintarSaludo(); pintarMeta(g); pintarTarjeta();
    emitir('rsvp:invitado', g);
  }
  function reiniciarComoNuevo(limpiarNombre) {
    estado.modo = 'nuevo'; estado.existente = false; estado.codigo = ''; estado.tratamiento = ''; estado.g = null;
    estado.pases = Math.max(1, Math.min(cfg.pasesMax, parseInt(PASE_URL, 10) || 1));
    if (limpiarNombre) el.nombre.value = '';
    el.asistencia.value = ''; llenarPases(estado.pases, estado.pases);
    el.mensaje.value = ''; actualizarContador(); el.detMensaje.open = false;
    cargarRespuestas({});
    el.respNovios.hidden = true; el.meta.hidden = true; el.btnEnviar.textContent = T('enviar');
    el.candidatos.hidden = true; el.candidatos.innerHTML = '';
    actualizarCondicionales(); bloquearNombre(false); pintarSaludo(); mensajeEstado(''); pintarTarjeta();
  }

  /* v1.3.1: además del botón «Buscar mi registro», la búsqueda se lanza sola cuando la persona deja de escribir 1,2 s
     (≥ 4 letras). En modo automático no muestra «no encontramos…» (puede que aún esté escribiendo): solo el registro o las sugerencias. */
  var busquedaN = 0, ultimaAuto = '', autoT = 0;
  function normTxt(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function buscarPorNombre(nombre, auto) {
    nombre = (nombre || el.nombre.value).trim();
    if (nombre.length < 3) { if (!auto) ayuda(T('min3'), true); return; }
    var n = ++busquedaN; ultimaAuto = normTxt(nombre);
    ayuda(auto ? T('buscandoAuto') : T('buscando')); el.candidatos.hidden = true; el.buscaIco.hidden = false;
    API.leer({ action: 'buscar', q: nombre }).then(function (r) {
      if (n !== busquedaN || el.nombre.readOnly) return;                  // llegó tarde: la persona siguió escribiendo o ya eligió
      el.buscaIco.hidden = true;
      if (r.encontrado) { cargarInvitado(r.invitado, 'editar'); mensajeEstado(T('encontrado'), 'ok'); return; }
      if (cfg.form.sugerir_nombres && r.candidatos && r.candidatos.length) {
        ayuda(T('candidatos'));
        el.candidatos.innerHTML = '';
        r.candidatos.forEach(function (n) {
          var b = document.createElement('button'); b.type = 'button'; b.textContent = n;
          b.addEventListener('click', function () { el.nombre.value = n; buscarPorNombre(n); });
          el.candidatos.appendChild(b);
        });
        el.candidatos.hidden = false; return;
      }
      if (auto) { ayuda(''); return; }
      ayuda(estado.permitirNuevos ? T('noNombreNuevo') + T('hintDup') : T('noNombre'));
    }).catch(function () { if (n !== busquedaN) return; el.buscaIco.hidden = true; if (!auto) ayuda(T('errBuscar'), true); else ayuda(''); });
  }

  function marcar(nodo) { nodo.classList.add('invalido'); if (nodo.focus) nodo.focus(); }
  function validar() {
    var primero = null, m = function (n) { n.classList.add('invalido'); if (!primero) primero = n; };
    RAIZ.querySelectorAll('.invalido').forEach(function (n) { n.classList.remove('invalido'); });
    if (el.nombre.value.trim().length < 3) m(el.nombre);
    if (!el.asistencia.value) m(el.asistencia);
    if (!el.campoAcomp.hidden) {                                             // cada acompañante que va, con nombre
      acompElegidos().forEach(function (a) { if (!a.nombre.trim()) { var i = acomp.indexOf(a), f = el.acompLista.querySelector('[data-an="' + i + '"]'); if (f) m(f); } });
    }
    var resp = leerRespuestas();
    cfg.form.preguntas.forEach(function (pq) {
      var d = el.extras.querySelector('[data-pregunta="' + (window.CSS && window.CSS.escape ? window.CSS.escape(pq.id) : pq.id) + '"]');
      if (pq.obligatoria && d && !d.hidden && !(pq.id in resp)) m(d.querySelector('.grupo,input,select,textarea'));
    });
    if (primero) {
      mensajeEstado(primero.dataset && primero.dataset.an != null ? T(pasesElegidos() - 1 === 1 ? 'acomp1' : 'acompN', { n: pasesElegidos() - 1 }) + '.' : T('obligatorios'), 'error');
      if (primero.focus) primero.focus(); else primero.scrollIntoView({ block: 'center' });
      return null;
    }
    return resp;
  }

  el.form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (el.web.value || !estado.abierto || !estado.listo) return;
    var resp = validar(); if (!resp) return;
    mensajeEstado(T('guardando')); el.btnEnviar.disabled = true;
    var asis = el.asistencia.value, pc = asis === 'si' ? pasesElegidos() : 0;
    API.post({
      modo: estado.modo, codigo: estado.codigo, nombre: el.nombre.value.trim(), asistencia: asis, pasesConfirmados: pc,
      acompanantes: el.campoAcomp.hidden ? '' : nombres(el.acompanantes.value).join(', '),
      respuestas: resp, mensaje: cfg.form.permitir_mensaje ? el.mensaje.value.trim() : '', pases: estado.pases
    }).then(function (r) {
      if (r.ok) {
        var yaTenia = !!(estado.g && estado.g.primera);
        cargarInvitado(r.invitado, estado.modo === 'codigo' ? 'codigo' : 'editar');
        if (r.invitado.codigo && history.replaceState && !CODIGO_URL) {
          var u = new URL(location.href); u.searchParams.delete('pase'); u.searchParams.set('to', r.invitado.codigo); history.replaceState(null, '', u.toString());
        }
        mensajeEstado(r.cambio === false ? T('yaGuardada') : yaTenia ? T('actualizada') : T('recibida'), 'ok');
        if (puedeElegir() && !(estado.g && estado.g.mesa)) { setTimeout(abrirElegir, 1100); return; }   // v1.3.4: recién confirmó → que elija su sitio
        if (GIRO.autoGirar && puedeGirar()) setTimeout(function () { girarA('reverso'); }, 900);
        return;
      }
      var e = r.error;
      if (e === 'duplicado') { marcar(el.nombre); mensajeEstado(''); ayuda(T('dupNombre') + T('hintDup'), true); return; }
      if (e === 'no_encontrado') { mensajeEstado(T('noRegistro'), 'error'); reiniciarComoNuevo(false); return; }
      if (e === 'sin_registro') { mensajeEstado(T('sinRegistro'), 'error'); return; }
      if (e === 'pregunta') { var d = el.extras.querySelector('[data-pregunta="' + r.campo + '"]'); if (d) marcar(d.querySelector('.grupo,input,select,textarea')); mensajeEstado(T('obligatorios'), 'error'); return; }
      if (e === 'cerrado') { estado.abierto = false; pintarCierre(); mensajeEstado(''); return; }
      throw new Error(e || 'servidor');
    }).catch(function () {
      mensajeEstado(T('errGuardar'), 'error');
    }).then(function () { el.btnEnviar.disabled = false; });
  });

  el.mensaje.addEventListener('input', actualizarContador);
  el.form.addEventListener('input', function () { if (/error/.test(el.estado.className)) mensajeEstado(''); });
  el.asistencia.addEventListener('change', function () { el.asistencia.classList.remove('invalido'); actualizarCondicionales(); });
  el.pases.addEventListener('change', actualizarCondicionales);
  el.extras.addEventListener('change', function (e) { var g = e.target.closest('.grupo'); if (g) g.classList.remove('invalido'); e.target.classList.remove('invalido'); });
  el.btnBuscar.addEventListener('click', function () { buscarPorNombre(); });
  el.btnCambiar.addEventListener('click', function () { reiniciarComoNuevo(true); el.nombre.focus(); });
  el.nombre.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !el.nombre.readOnly) { e.preventDefault(); buscarPorNombre(); } });
  el.nombre.addEventListener('input', function () {
    el.nombre.classList.remove('invalido'); if (el.nombre.readOnly) return;
    ayuda(''); el.candidatos.hidden = true; clearTimeout(autoT); busquedaN++; el.buscaIco.hidden = true;
    var v = el.nombre.value.trim();
    if (estado.listo && estado.abierto && v.replace(/[^\p{L}]/gu, '').length >= 4 && normTxt(v) !== ultimaAuto) autoT = setTimeout(function () { buscarPorNombre(v, true); }, 1200);
  });

  /* ================================================================ tarjeta (canvas 1200×1680 = 5×7 in) */
  function situacion() { var a = estado.g && estado.g.asistenciaCodigo; return a === 'si' || a === 'no' ? a : 'pendiente'; }
  function urlQR() { return conTo(cfg.urlRsvp || '', estado.codigo); }
  function envolver(ctx, texto, cx, y, maxW, lh, maxLineas) {
    var palabras = String(texto).split(/\s+/), linea = '', n = 0;
    for (var i = 0; i < palabras.length; i++) {
      var t = linea ? linea + ' ' + palabras[i] : palabras[i];
      if (ctx.measureText(t).width > maxW && linea) {
        if (++n === maxLineas) { ctx.fillText(linea + '\u2026', cx, y); return y; }
        ctx.fillText(linea, cx, y); y += lh; linea = palabras[i];
      } else linea = t;
    }
    if (linea) ctx.fillText(linea, cx, y);
    return y;
  }
  function espaciado(ctx, texto, cx, y, sp) {
    var ch = Array.from(texto), w = ch.reduce(function (a, c) { return a + ctx.measureText(c).width; }, 0) + sp * (ch.length - 1), x = cx - w / 2;
    ctx.textAlign = 'left'; ch.forEach(function (c) { ctx.fillText(c, x, y); x += ctx.measureText(c).width + sp; }); ctx.textAlign = 'center';
  }
  var imgFondo = { url: '', img: null, prom: null };
  function cargarFondoTarjeta() {
    if ((cfg.tarjeta.fondos.tarjeta || {}).tipo !== 'imagen') return Promise.resolve(null);
    if (imgFondo.prom) return imgFondo.prom;
    imgFondo.prom = resolverFondo('tarjeta').then(function (u) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u; }); });
    return imgFondo.prom;
  }
  var pintando = null, repintar = false;
  function pintarTarjeta() {
    if (!puedeGirar()) return Promise.resolve();   /* giro bloqueado: la tarjeta ni se dibuja */
    if (pintando) { repintar = true; return pintando; }
    pintando = dibujarTarjeta().catch(function (e) { console.warn('[RSVP] tarjeta:', e); }).then(function () {
      pintando = null; if (repintar) { repintar = false; return pintarTarjeta(); }
    });
    return pintando;
  }
  function dibujarTarjeta() {
    var cv = el.tarjeta, ctx = cv.getContext('2d'), W = cv.width, H = cv.height, Tj = cfg.tarjeta, C = Tj.colores, s = situacion(), g = estado.g || {};
    var titulo = Tj.titulo || cfg.nombre || '', tipoF = (Tj.fondos.tarjeta || {}).tipo || 'color';
    var K = escala(Tj.escala_texto), KQ = escala((Tj.qr || {}).escala), f = function (v) { return Math.round(v * K); };   /* K: letras y separaciones · KQ: código QR */
    var fuentes = document.fonts ? Promise.all([document.fonts.load('100px ' + FUENTES.titulo, titulo || 'A'), document.fonts.load('40px ' + FUENTES.texto)]).catch(function () {}) : Promise.resolve();
    return Promise.all([fuentes, cargarFondoTarjeta()]).then(function (res) {
      var fondo = res[1];
      ctx.clearRect(0, 0, W, H);
      var fT = Tj.fondos.tarjeta || {}, opT = opacidadFondo(fT), ajT = ajusteFondo(fT);
      if (tipoF === 'imagen' && fondo) {
        var e = Math.max(W / fondo.naturalWidth, H / fondo.naturalHeight) * ajT.z, sw = fondo.naturalWidth * e, sh = fondo.naturalHeight * e;   /* cover × zoom, desplazado según la posición (%) */
        var flT = filtroFondo(fT), src = fondo, dx = (W - sw) * ajT.x / 100, dy = (H - sh) * ajT.y / 100;
        if (flT) {                                              /* filtro de color: se multiplica sobre la imagen en un lienzo aparte (no tiñe nada más) */
          var tc = document.createElement('canvas'); tc.width = W; tc.height = H; var tx = tc.getContext('2d');
          tx.drawImage(fondo, dx, dy, sw, sh); tx.globalCompositeOperation = 'multiply'; tx.globalAlpha = flT.fuerza; tx.fillStyle = flT.color; tx.fillRect(0, 0, W, H);
          src = tc; dx = 0; dy = 0; sw = W; sh = H;
        }
        ctx.save(); ctx.globalAlpha = opT; ctx.drawImage(src, dx, dy, sw, sh); ctx.restore();
      } else if (tipoF !== 'transparente') { ctx.save(); ctx.globalAlpha = opT; ctx.fillStyle = C.papel; ctx.fillRect(0, 0, W, H); ctx.restore(); }
      if (tipoF !== 'imagen') {
        ctx.strokeStyle = C.acento; ctx.lineWidth = 4; ctx.strokeRect(48, 48, W - 96, H - 96);
        ctx.lineWidth = 1.5; ctx.strokeRect(64, 64, W - 128, H - 128);
      }
      var codigo = estado.codigo, linea = s === 'si' ? T('pasesConf', { n: g.pasesConfirmados || g.pases }) + (g.mesa ? '  \u00b7  ' + T('mesa') + ' ' + g.mesa : '')
                : s === 'pendiente' && g.nombre ? T('pasesRes', { n: g.pases }) : '';
      var msg;
      if (s === 'pendiente') {
        msg = textoTarjeta('mensaje_pendiente');
        if (/\{fecha_limite\}/.test(msg)) msg = estado.fechaLimite ? msg.replace(/\{fecha_limite\}/g, fechaCorta(estado.fechaLimite)) : T('msgEscanear');
      } else msg = g.respuestaNovios || textoTarjeta(s === 'si' ? 'mensaje_si' : 'mensaje_no');
      /* Texto de la tarjeta con el factor K (letras y separaciones). Devuelve la y donde termina. Se usa también como medición (en un lienzo aparte). */
      function trazar(c, K) {
        var f = function (v) { return Math.round(v * K); }, y = 200, etq = textoTarjeta({ pendiente: 'etiqueta_pendiente', si: 'etiqueta_si', no: 'etiqueta_no' }[s]);
        c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        c.fillStyle = C.acento; c.font = '600 ' + f(36) + 'px ' + FUENTES.texto; espaciado(c, String(etq).toUpperCase(), W / 2, y, 12 * K);
        y += f(150); c.fillStyle = C.tinta; c.font = '400 ' + f(116) + 'px ' + FUENTES.titulo; y = envolver(c, titulo, W / 2, y, W - 240, f(120), K > 1.4 ? 3 : 2);
        y += f(56); c.strokeStyle = C.acento; c.lineWidth = 2;
        c.beginPath(); c.moveTo(W / 2 - 130, y); c.lineTo(W / 2 + 130, y); c.stroke();
        c.fillStyle = C.acento; c.beginPath(); c.arc(W / 2, y, 7, 0, Math.PI * 2); c.fill();
        if (Tj.fecha) { y += f(84); c.fillStyle = C.tinta; c.font = '500 ' + f(52) + 'px ' + FUENTES.texto; espaciado(c, Tj.fecha, W / 2, y, 6 * K); }
        if (Tj.lugar) { y += f(56); c.fillStyle = C.suave; c.font = f(34) + 'px ' + FUENTES.texto; y = envolver(c, Tj.lugar, W / 2, y, W - 240, f(40), K > 1.4 ? 3 : 2); }
        if (g.nombre) { y += f(92); c.fillStyle = C.tinta; c.font = 'italic ' + f(46) + 'px ' + FUENTES.texto; y = envolver(c, conTrato(g), W / 2, y, W - 260, f(54), 2); }
        if (linea) { y += f(64); c.fillStyle = C.acento; c.font = '600 ' + f(32) + 'px ' + FUENTES.texto; espaciado(c, linea.toUpperCase(), W / 2, y, 4 * K); }
        c.fillStyle = C.suave; c.font = 'italic ' + f(36) + 'px ' + FUENTES.texto;
        if (s === 'no') { y = Math.max(y + f(140), H / 2 + 40); return envolver(c, msg, W / 2, y, W - 300, f(50), 8); }
        y += f(74); return envolver(c, msg, W / 2, y, W - 280, f(46), K > 1.4 ? 5 : 3);
      }
      /* Si con el tamaño pedido (> 100 %) el texto no deja lugar para un QR legible, se reduce hasta que quepa */
      var Kf = K;
      if (K > 1 && s !== 'no') {
        var med = document.createElement('canvas'); med.width = W; med.height = H;
        var mc = med.getContext('2d'), limite = H - (codigo ? 98 + Math.round(26 * K) + 24 : 70) - 290;   /* deja siempre sitio para un QR legible (≈ 260 px) */
        while (Kf > 1 && trazar(mc, Kf) > limite) Kf = Math.round((Kf - .05) * 100) / 100;
      }
      f = function (v) { return Math.round(v * Kf); };
      var y = trazar(ctx, Kf);
      if (s === 'no') return;
      /* QR: al 100 % es lo más grande posible (máx. 600) y centrado en el espacio libre bajo el texto; la barra lo reduce o lo agranda (hasta donde cabe en la tarjeta) */
      var arriba = y + 50, abajo = H - (codigo ? 150 : 100), libre = abajo - arriba;
      var base = Math.round(Math.max(Kf > 1 ? 200 : 300, Math.min(600, libre - 24))), tope = Math.max(base, Math.min(W - 140, H - (codigo ? 98 + f(26) + 24 : 60) - arriba - 24));
      var qs = KQ <= 1 ? Math.max(120, Math.round(base * KQ)) : Math.min(Math.round(base * KQ), tope), qx = (W - qs) / 2, qy = Math.round(arriba + Math.max(12, (libre - qs) / 2));
      ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.shadowColor = 'rgba(0,0,0,.08)'; ctx.shadowBlur = 24; ctx.fillRect(qx - 12, qy - 12, qs + 24, qs + 24); ctx.restore();
      var logo = (Tj.logo_qr || '').trim(), Q = Tj.qr || {};
      return QR.dibujarEn(ctx, urlQR(), qx, qy, qs, { ecc: 'M', estilo: Q.estilo || 'redondeado', color: Q.color || C.tinta,
        logo: { activo: !!logo, tipo: 'texto', texto: logo, colorTexto: Q.logo_texto || '#FFFFFF', fondo: Q.logo_fondo || C.acento, forma: Q.logo_forma || 'circulo',
                fuente: 'italic 600 {px}px Georgia, serif', halo: .1, tamano: 'max', ladoMax: .3, ecc: 'H', reservaECC: .5 } }).then(function () {
        if (codigo) { ctx.fillStyle = C.suave; ctx.font = f(26) + 'px ' + FUENTES.texto; espaciado(ctx, codigo, W / 2, H - 98, 10 * Kf); }
      });
    }).then(function () { actualizarAcciones(); });
  }
  function actualizarAcciones() {
    var s = situacion(), titulo = cfg.tarjeta.titulo || cfg.nombre;
    el.tarjeta.setAttribute('aria-label', s === 'si' ? T('ariaSi', { t: titulo }) : s === 'no' ? T('ariaNo') : T('ariaPend', { t: titulo }));
    el.btnConfirmar.hidden = s !== 'pendiente' || !estado.abierto;
    el.btnCal.hidden = s === 'no' || !cfg.tarjeta.evento.inicio;
    el.btnCompartir.hidden = s === 'no' || !puedeCompartir;
    el.btnCopiar.hidden = s === 'no';
    el.btnImprimir.hidden = s === 'no';
    var conMesa = s === 'si' && !!(estado.g && estado.g.mesa), elegir = puedeElegir();
    el.btnMesa.hidden = !(conMesa || elegir); el.btnVerMesa.hidden = !(conMesa || elegir);
    /* v1.3.4: con «Elige tu mesa» activo y el RSVP abierto, el mismo botón abre el plano para separar (o cambiar) sitio */
    var tv = el.btnVerMesa.querySelector('[data-t]'); if (tv) { tv.dataset.t = elegir ? (conMesa ? 'cambiarMesa' : 'elegirMesa') : 'verMesa'; tv.textContent = T(tv.dataset.t); }
    el.btnMesa.title = T(elegir ? (conMesa ? 'cambiarMesa' : 'elegirMesa') : 'miMesa');
    if (el.btnCal.hidden) el.menuCal.hidden = true;
  }

  /* ================================================================ mi mesa (v1.3.1)
     Muestra la mesa del invitado, sus lugares resaltados en el dibujo de la mesa (mesas.js › svgMesa, se carga a pedido) y el mensaje
     de los novios si lo hay. Los datos llegan en invitado.mesaPlano (solo SU mesa: el plano completo no es público). */
  var cargaMesas = null;
  function libMesas() {
    if (window.PYD_MESAS) return Promise.resolve(window.PYD_MESAS);
    var P = window.PYD || {}; if (!P.ruta) return Promise.resolve(null);
    cargaMesas = cargaMesas || new Promise(function (ok) { var sc = document.createElement('script'); sc.src = P.ruta('mesas'); sc.onload = function () { ok(window.PYD_MESAS || null); }; sc.onerror = function () { cargaMesas = null; ok(null); }; document.head.appendChild(sc); });
    return cargaMesas;
  }
  /* v1.3.2: la mesa se ve EN GRANDE con el nombre de cada asiento y la lista de quiénes se sientan en ella (mesaPlano.invitaciones/sillas,
     ver 01_esquema.sql › _mesa_publica). Se quitó «Tus lugares: 3 y 4»: los asientos no están numerados en el salón y confundía; lo útil
     es cómo queda la mesa y quién está al lado. Sin el SQL de v1.3.2 (no llegan los nombres) se ve como antes: solo los lugares propios. */
  /* v1.3.5: con «Elige tu mesa» el sitio propio se marca con ✓ en vez de ♥ */
  function marcaMia() { return cfg.form.elegir_mesa ? '\u2713' : '\u2665'; }
  /* v1.3.6: antes de mostrar «Tu mesa» se vuelve a leer al invitado (si el panel le cambió o quitó la mesa, se ve lo actual) */
  function abrirMesa() {
    if (!API.refrescar || !estado.codigo) return mostrarMesa();
    var hecho = false, seguir = function () { if (!hecho) { hecho = true; mostrarMesa(); } };
    var t = setTimeout(seguir, 2500);
    API.refrescar(estado.codigo).then(function (r) {
      clearTimeout(t); if (hecho) return;
      if (r && r.encontrado && r.invitado) { estado.g = Object.assign(estado.g || {}, r.invitado); actualizarAcciones(); pintarTarjeta(); }
      if (!estado.g || !estado.g.mesa) { hecho = true; if (puedeElegir()) abrirElegir(); return; }
      seguir();
    }, function () { clearTimeout(t); seguir(); });
  }
  function mostrarMesa() {
    var g = estado.g; if (!g || !g.mesa) return;
    var mp = g.mesaPlano || { nombre: g.mesa }, mios = (mp.mios || []).map(Number), ocu = (mp.ocupados || []).map(Number);
    var conNombres = Array.isArray(mp.invitaciones) && Array.isArray(mp.sillas) && mp.invitaciones.length > 0;
    var v = document.createElement('div'); v.className = 'mi-mesa'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true'); v.setAttribute('aria-label', T('tuMesa') + ' ' + g.mesa);
    v.innerHTML = '<div class="hoja" translate="no"><p class="eti">' + escH(T('tuMesa')) + '</p><h3>' + escH(mp.nombre || g.mesa) + '</h3>' +
      '<div class="dib" id="mm-dib"></div>' + (mp.asientos ? '<p class="nota">' + escH(T(conNombres ? 'mesaNota2' : 'mesaNota', { m: marcaMia() })) + '</p>' : '') +
      '<div class="junto" id="mm-junto" hidden></div>' +
      (g.respuestaNovios ? '<section class="resp-novios"><p class="t">\ud83d\udc8c ' + escH(T('respNovios')) + '</p><p class="c"></p></section>' : '') +
      '<button type="button" class="cerrar">' + escH(T('cerrarMesa')) + '</button></div>';
    if (g.respuestaNovios) v.querySelector('.resp-novios .c').textContent = g.respuestaNovios;
    v.style.setProperty('--acento', cfg.tarjeta.colores.acento);
    RAIZ.querySelector('.rsvp-raiz').appendChild(v);
    var cerrar = function () { v.remove(); document.removeEventListener('keydown', esc, true); }, esc = function (e) { if (e.key === 'Escape') cerrar(); };
    v.addEventListener('click', function (e) { if (e.target === v) cerrar(); }); v.querySelector('.cerrar').onclick = cerrar; document.addEventListener('keydown', esc, true);
    v.querySelector('.cerrar').focus({ preventScroll: true });
    if (mp.asientos) libMesas().then(function (L) {
      if (!L || !v.isConnected) return;
      var ac = cfg.tarjeta.colores.acento, sillas = [], gente = [];
      if (conNombres) {
        /* nombres de cada asiento con las mismas reglas del panel («y esposa», «y familia», acompañantes escritos…) */
        gente = mp.invitaciones.map(function (x, i) { return { x: x, p: L.personas({ codigo: 'I' + i, nombre: x.nombre, pases_asignados: x.pases, pases_confirmados: x.pasesConfirmados, asistencia: x.asistencia, acompanantes: x.acompanantes }, lang) }; });
        for (var k = 0; k < mp.asientos; k++) {
          var s = mp.sillas[k], h = s && gente[s[0]], nom = h ? (h.p.nombres[s[1] - 1] || h.x.nombre) : '';
          sillas.push(!h ? { clase: 'libre' } : h.x.tuya ? { clase: 'mio', color: ac, txt: marcaMia(), grupo: 'i' + s[0], nombre: nom }
            : { clase: 'lleno', color: '#a8998a', txt: iniciales(nom), grupo: 'i' + s[0], nombre: nom });
        }
      } else for (var k2 = 0; k2 < mp.asientos; k2++) sillas.push(mios.indexOf(k2) >= 0 ? { clase: 'mio', color: ac, txt: marcaMia(), grupo: 'yo' } : ocu.indexOf(k2) >= 0 ? { clase: 'ocupado', color: '#b9aea3' } : { clase: 'libre' });
      v.querySelector('#mm-dib').innerHTML = L.svgMesa({ forma: mp.forma || 'redonda', asientos: mp.asientos }, sillas, { titulo: mp.nombre, alto: conNombres ? 56 : 42, nombres: conNombres, sinNumeros: true, ext: 168 });
      if (conNombres) {                                                       // lista en el sentido de las agujas del reloj, por invitación
        var vistos = {}, items = [];
        mp.sillas.forEach(function (s) { if (!s || vistos[s[0]]) return; vistos[s[0]] = 1; var h = gente[s[0]];
          var noms = mp.sillas.filter(function (x) { return x && x[0] === s[0]; }).map(function (x) { return h.p.nombres[x[1] - 1] || h.x.nombre; });
          items.push('<li class="' + (h.x.tuya ? 'tuya' : '') + '"><i></i><span>' + escH(noms.join(' \u00b7 ')) + (h.x.tuya ? ' (' + escH(T('tu')) + ')' : '') + '</span></li>'); });
        var j = v.querySelector('#mm-junto'); j.innerHTML = '<p>' + escH(T('enTuMesa')) + '</p><ol>' + items.join('') + '</ol>'; j.hidden = false;
      }
    });
  }
  function iniciales(n) { var w = String(n || '').replace(/^(sr|sra|srta|mr|mrs|ms|dr|dra)\.?\s+/i, '').split(/\s+/).filter(function (x) { return x && !/^(de|del|la|las|los|y|\(?\d+\)?)$/i.test(x); });
    return ((w[0] || '?').replace(/\(.*$/, '')[0] + ((w[1] || '')[0] || '')).toUpperCase(); }
  function escH(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* ================================================================ elige tu mesa (v1.3.4 · assets/elegir-mesa.js, se carga a pedido) */
  function puedeElegir() { return !!(cfg.form.elegir_mesa && estado.abierto && situacion() === 'si' && estado.codigo); }
  var cargaElegir = null;
  function libElegir() {
    if (window.PYD_ELEGIR) return Promise.resolve(window.PYD_ELEGIR);
    cargaElegir = cargaElegir || Promise.all([libMesas(), new Promise(function (ok) { var sc = document.createElement('script'); sc.src = PYD.ruta('elegir'); sc.onload = function () { ok(); }; sc.onerror = function () { cargaElegir = null; ok(); }; document.head.appendChild(sc); })])
      .then(function () { return window.PYD_ELEGIR || null; });
    return cargaElegir;
  }
  function abrirElegir() {
    libElegir().then(function (E) {
      if (!E) return abrirMesa();
      E.abrir({ codigo: estado.codigo, lang: lang, acento: cfg.tarjeta.colores.acento, nombre: estado.g && estado.g.nombre, contenedor: RAIZ.querySelector('.rsvp-raiz'),
        alCambiar: function (inv) { if (inv) { estado.g = Object.assign(estado.g || {}, API.ficha ? API.ficha(inv) : { mesa: inv.mesa, mesaPlano: inv.mesaPlano }); } else if (estado.g) estado.g.mesa = ''; actualizarAcciones(); pintarTarjeta(); },
        alCerrar: function (r) { trasElegir(r && r.mesa); } });
    });
  }
  /* v1.3.6 · Al cerrar «Elige tu mesa» el invitado ve el resultado: con sitio, la tarjeta gira al QR (que ya dice «Mesa N») con un sello
     «✓ Mesa N» y el botón de la mesa late; sin sitio, un aviso claro con el botón para elegir. */
  function trasElegir(mesa) {
    var av = RAIZ.querySelector('.aviso-mesa'); if (av) av.remove();
    if (mesa) {
      var ir = function () {
        var std = el.reverso.querySelector('.std'), v = std.querySelector('.sello-mesa'); if (v) v.remove();
        var d = document.createElement('div'); d.className = 'sello-mesa'; d.innerHTML = '<small>' + escH(T('tuMesa')) + '</small>\u2713 ' + escH(T('mesa') + ' ' + mesa);
        std.appendChild(d); setTimeout(function () { d.remove(); }, 3800);
        el.btnMesa.classList.remove('llama-mesa'); void el.btnMesa.offsetWidth; el.btnMesa.classList.add('llama-mesa');
      };
      pintarTarjeta();
      if (puedeGirar() && !atras) { girarA('reverso'); setTimeout(ir, GIRO.duracion + 150); } else ir();
      try { HOST.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) {}
    } else if (puedeElegir()) {
      var a = document.createElement('div'); a.className = 'aviso-mesa'; a.setAttribute('role', 'status');
      a.innerHTML = '<span>' + escH(T('sinSitio')) + '</span><button type="button">' + escH(T('elegirMesa')) + '</button>';
      a.querySelector('button').onclick = abrirElegir;
      var dest = atras ? el.reverso.querySelector('.std') : el.form; dest.insertBefore(a, dest.firstChild);
    }
  }
  function botonMesa() { if (puedeElegir()) abrirElegir(); else abrirMesa(); }
  el.btnMesa.addEventListener('click', botonMesa);
  el.btnVerMesa.addEventListener('click', botonMesa);

  /* ================================================================ acciones de la tarjeta */
  var puedeCompartir = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
  function nombreArchivo() { return 'save_the_date_' + (estado.codigo || 'invitacion') + '.png'; }
  function blobTarjeta() { return pintarTarjeta().then(function () { return new Promise(function (ok, ko) { var cv = el.tarjeta, ft = fondoCfg('tarjeta');
    if (ft.tipo !== 'transparente' && opacidadFondo(ft) < 1) {           /* fondo semitransparente: el archivo se guarda sobre blanco (en un celular un PNG translúcido se vería sobre negro) */
      var t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; var x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t.width, t.height); x.drawImage(cv, 0, 0); cv = t;
    }
    cv.toBlob(function (b) { b ? ok(b) : ko(new Error('png')); }, 'image/png'); }); }); }
  function descargar(blob, nombre) {
    var u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 5000);
  }
  el.btnCompartir.addEventListener('click', function () {
    blobTarjeta().then(function (b) {
      return navigator.share({ files: [new File([b], nombreArchivo(), { type: 'image/png' })], title: cfg.tarjeta.titulo || cfg.nombre, text: urlQR() });
    }).catch(function (e) { if (e.name !== 'AbortError') avisoStd(T('errCompartir')); });
  });
  el.btnCopiar.addEventListener('click', function () {
    var ok = navigator.clipboard && window.ClipboardItem && window.isSecureContext;
    (ok ? navigator.clipboard.write([new ClipboardItem({ 'image/png': blobTarjeta() })]).then(function () { avisoStd(T('copiada')); })
        : Promise.reject(new Error('sin portapapeles'))
    ).catch(function () { return blobTarjeta().then(function (b) { descargar(b, nombreArchivo()); avisoStd(T('descargada')); }); })
     .catch(function () { avisoStd(T('errImagen')); });
  });
  el.btnImprimir.addEventListener('click', function () {
    blobTarjeta().then(function (b) {
      var st = document.getElementById('std-print-css');
      if (!st) {
        st = document.createElement('style'); st.id = 'std-print-css';
        st.textContent = '#std-print{display:none}@media print{@page{size:5in 7in;margin:0}html,body{height:auto!important;overflow:visible!important;position:static!important;width:auto!important;background:#fff!important}' +
          'body>*:not(#std-print){display:none!important}#std-print{display:block!important}#std-print img{display:block;width:5in;height:7in}}';
        document.head.appendChild(st);
      }
      var box = document.getElementById('std-print') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'std-print' }));
      box.innerHTML = ''; var img = new Image(); img.alt = '';
      img.onload = function () { setTimeout(function () { window.print(); }, 60); };
      img.src = URL.createObjectURL(b); box.appendChild(img);
    }).catch(function () { avisoStd(T('errImprimir')); });
  });

  function utc(iso) { return new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function escIcs(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function evento() { var E = cfg.tarjeta.evento, fin = E.fin || new Date(new Date(E.inicio).getTime() + 6 * 3600e3).toISOString();
    return { titulo: E.titulo || T('bodaDe', { t: cfg.tarjeta.titulo || cfg.nombre }), inicio: E.inicio, fin: fin, lugar: E.lugar || cfg.tarjeta.lugar || '', detalle: E.detalle || '' }; }
  function detalleEvento() {
    var g = estado.g || {}, s = situacion(), url = conTo(cfg.urlInvitacion || cfg.urlRsvp, estado.codigo), d = [evento().detalle];
    if (s === 'si') { d.push(T('pasesConf', { n: g.pasesConfirmados || g.pases }) + (g.mesa ? ' \u00b7 ' + T('mesa') + ' ' + g.mesa : '')); d.push(T('tuInv') + url); }
    else d.push(T('confirmaCal') + (estado.fechaLimite ? T('antesDel', { f: fechaCorta(estado.fechaLimite) }) : '') + ': ' + urlQR());
    return d.filter(Boolean).join('\n');
  }
  el.btnCal.addEventListener('click', function () { el.menuCal.hidden = !el.menuCal.hidden; el.btnCal.setAttribute('aria-expanded', String(!el.menuCal.hidden)); });
  el.calIcs.addEventListener('click', function () {
    var E = evento(), uid = (estado.codigo || 'general') + '-' + utc(E.inicio) + '@parteydetalles.com';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//parteydetalles//boda//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + uid, 'DTSTAMP:' + utc(new Date().toISOString()), 'DTSTART:' + utc(E.inicio), 'DTEND:' + utc(E.fin),
      'SUMMARY:' + escIcs(E.titulo), 'LOCATION:' + escIcs(E.lugar), 'DESCRIPTION:' + escIcs(detalleEvento()), 'URL:' + urlQR(),
      'BEGIN:VALARM', 'TRIGGER:-P7D', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(E.titulo), 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:' + escIcs(E.titulo), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    descargar(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), 'boda.ics');
    el.menuCal.hidden = true;
  });
  el.calGoogle.addEventListener('click', function () {
    var E = evento(), p = new URLSearchParams({ action: 'TEMPLATE', text: E.titulo, dates: utc(E.inicio) + '/' + utc(E.fin), details: detalleEvento(), location: E.lugar });
    window.open('https://calendar.google.com/calendar/render?' + p.toString(), '_blank', 'noopener');
    el.menuCal.hidden = true;
  });

  /* Alto mínimo del formulario = alto de la tarjeta (5×7): al girar ambas caras se ven del mismo tamaño.
     Si hay muchas preguntas, el formulario crece normalmente. */
  function altoMinimo() { var w = el.caja.offsetWidth; if (w && puedeGirar()) el.caja.style.minHeight = Math.round(w * 7 / 5) + 'px'; else el.caja.style.minHeight = ''; }
  if (window.ResizeObserver) new ResizeObserver(altoMinimo).observe(el.caja); else window.addEventListener('resize', altoMinimo);
  altoMinimo();

  /* ================================================================ giro de la tarjeta */
  /* El giro se dibuja con JS (requestAnimationFrame), no con transiciones CSS: funciona igual en iPhone y Android y aunque el sistema pida «reducir movimiento».
       · La tarjeta es un objeto rígido que gira sobre su eje vertical y «ang» es ese ángulo (grados). Arrastrar el dedo hacia la DERECHA suma ángulo y hacia
         la IZQUIERDA lo resta, desde cualquier punto: la superficie sigue al dedo (la orilla derecha jalada hacia la izquierda se acerca a ti; la orilla
         izquierda jalada hacia la derecha también). Desde el reverso pasa lo mismo.
       · No usa backface-visibility (Safari la ignora dentro de contenedores con recortes): la cara se cambia justo a los 90°, así el contenido nunca se ve en espejo.
       · La altura de la sección cambia poco a poco junto con el giro (sin saltos). */
  var ang = 0, atras = false, ini = null, arrastrando = false, raf = 0, medidas = null;
  var PERSP = 'perspective(1600px) rotateY(';
  var norm = function (a) { return ((a % 360) + 540) % 360 - 180; };                  /* (-180, 180] */
  function puedeGirar() { return cfg.form.permitir_giro !== false; }
  function aplicarGiro() {
    var pg = puedeGirar();
    el.reverso.hidden = !pg;                                                        /* giro bloqueado: sin tarjeta */
    el.btnVerTarjeta.parentNode.hidden = !pg || cfg.form.mostrar_voltear === false;  /* botón "Voltear tarjeta" */
    el.escena.style.touchAction = pg ? '' : 'auto';
    altoMinimo();
  }
  function pintarAng(a) {
    var n = norm(a), abs = Math.abs(n), c2 = abs > 90, rad = a * Math.PI / 180, sh = (Math.abs(Math.sin(rad)) * .9).toFixed(3);
    el.frente.style.visibility = c2 ? 'hidden' : 'visible'; el.reverso.style.visibility = c2 ? 'visible' : 'hidden';
    el.frente.style.setProperty('--shade', sh); el.reverso.style.setProperty('--shade', sh);
    el.frente.style.transform = c2 || abs < .01 ? 'none' : PERSP + n + 'deg)';
    el.reverso.style.transform = !c2 ? 'none' : PERSP + (n - (n > 0 ? 180 : -180)) + 'deg)';
    if (medidas) el.escena.style.height = Math.round(medidas.f + (medidas.b - medidas.f) * (1 - Math.cos(rad)) / 2) + 'px';
  }
  /* Cada cara por separado ocupa su alto natural; el de la sección pasa del uno al otro mientras gira */
  function liberarAltura() { [el.frente, el.reverso].forEach(function (c) { c.style.maxHeight = ''; c.style.overflow = ''; }); }
  function ajustarAltura() {
    var vis = atras ? el.reverso : el.frente, oc = atras ? el.frente : el.reverso;
    vis.style.maxHeight = ''; vis.style.overflow = ''; oc.style.maxHeight = vis.offsetHeight + 'px'; oc.style.overflow = 'hidden';
  }
  function medir() { liberarAltura(); medidas = { f: el.frente.offsetHeight, b: el.reverso.offsetHeight }; }
  function fin(destino) {
    medidas = null; el.escena.style.height = '';
    ang = destino - 360 * Math.round(destino / 360); pintarAng(ang);                /* 0 (frente) o ±180 (reverso) */
    el.frente.inert = atras; el.reverso.inert = !atras;
    el.frente.setAttribute('aria-hidden', String(atras)); el.reverso.setAttribute('aria-hidden', String(!atras));
    ajustarAltura();
    if (!atras) el.menuCal.hidden = true;
  }
  function animar(destino) {                 /* destino: 0 · ±180 · ±360 (grados) */
    cancelAnimationFrame(raf);
    if (!medidas) medir();
    var desde = ang, dur = Math.max(280, GIRO.duracion * Math.abs(destino - desde) / 180) + Math.min(550, Math.abs(medidas.b - medidas.f) * .9), t0 = performance.now();   /* más lento si cambia mucho de altura */
    atras = Math.abs(norm(destino)) > 90;
    (function paso(ahora) {
      var p = Math.min(1, (ahora - t0) / dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;   /* easeInOutCubic */
      ang = desde + (destino - desde) * e; pintarAng(ang);
      if (p < 1) raf = requestAnimationFrame(paso); else fin(destino);
    })(t0);
  }
  function girarA(destino) {
    if (!puedeGirar()) return;
    var quiere = destino === 'reverso';
    if (quiere === atras && !medidas) return;
    animar(quiere ? (ang > 1 ? 180 : -180) : 0);       /* al reverso con los botones: como pasar una hoja (la orilla derecha viene hacia ti) */
  }
  window.RSVP_TARJETA = { girar: girarA, repintar: pintarTarjeta };
  el.escena.addEventListener('pointerdown', function (e) {
    if (!puedeGirar() || (e.pointerType === 'mouse' && e.button !== 0) || e.target.closest('input,textarea,select,button,a,label,summary,.candidatos,.opciones,[data-no-giro]')) return;
    ini = { x: e.clientX, y: e.clientY, id: e.pointerId, w: el.escena.getBoundingClientRect().width || 1, base: 0, lx: e.clientX, lt: performance.now(), v: 0 };
  });
  el.escena.addEventListener('pointermove', function (e) {
    if (!ini || e.pointerId !== ini.id) return;
    var dx = e.clientX - ini.x, dy = e.clientY - ini.y, ahora = performance.now();
    if (!arrastrando) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) > Math.abs(dx)) { ini = null; return; }       /* movimiento vertical: es para desplazar la página */
      arrastrando = true; el.escena.classList.add('arrastrando');
      cancelAnimationFrame(raf); medir(); ini.x = e.clientX; ini.lx = e.clientX; ini.lt = ahora; ini.base = Math.round(ang / 180) * 180;
      try { el.escena.setPointerCapture(e.pointerId); } catch (x) {}
      return;
    }
    e.preventDefault();
    var d = Math.max(-180, Math.min(180, (e.clientX - ini.x) / ini.w * 180 * 1.1));
    ang = ini.base + d; pintarAng(ang);
    if (ahora - ini.lt > 16) { ini.v = (e.clientX - ini.lx) / (ahora - ini.lt); ini.lx = e.clientX; ini.lt = ahora; }
  });
  function soltar(e) {
    if (!ini || e.pointerId !== ini.id) return;
    var era = arrastrando, i = ini, delta = ang - i.base; ini = null; arrastrando = false; el.escena.classList.remove('arrastrando');
    if (!era) return;
    var rapido = Math.abs(i.v) > .5 && Math.abs(delta) > 18 && (i.v > 0) === (delta > 0);      /* un gesto rápido también completa el giro */
    animar(Math.abs(delta) > GIRO.umbral || rapido ? i.base + (delta > 0 ? 180 : -180) : i.base);
  }
  el.escena.addEventListener('pointerup', soltar);
  el.escena.addEventListener('pointercancel', soltar);
  /* OJO (celulares): al llamar setPointerCapture, el navegador dispara 'lostpointercapture' sobre el elemento que tenía la captura
     implícita del toque y el evento sube hasta aquí. Solo cuenta si la captura se pierde en la propia escena. */
  el.escena.addEventListener('lostpointercapture', function (e) { if (e.target === el.escena) soltar(e); });
  el.btnVerTarjeta.addEventListener('click', function () { girarA('reverso'); });
  el.btnVolver.addEventListener('click', function () { girarA('frente'); });
  el.btnConfirmar.addEventListener('click', function () { girarA('frente'); setTimeout(function () { (el.nombre.readOnly ? el.asistencia : el.nombre).focus({ preventScroll: true }); }, GIRO.duracion); });

  /* ================================================================ arranque */
  el.btnEnviar.disabled = true;
  llenarPases(estado.pases, estado.pases);
  /* Errores que impiden cargar el formulario: mensaje para el invitado + detalle técnico para quien instala */
  var DIAG = {
    proyecto: 'evento «' + (PYD.slug || '¿?') + '» no encontrado (revisa el nombre de la carpeta o usa ?p=identificador)',
    config: 'falta configurar SUPABASE_URL / SUPABASE_ANON en pyd-config.js',
    llave: 'Supabase rechazó la llave (revisa la Publishable key en pyd-config.js)',
    sql: 'no existe la función rsvp en Supabase (ejecuta supabase/01_esquema.sql)'
  };
  function errorProyecto(e) {
    var c = (e && e.codigo) || 'proyecto';
    mensajeEstado(T('noProyecto'), 'error');
    var d = document.createElement('small'); d.style.cssText = 'display:block;margin-top:6px;font-size:11px;opacity:.75';
    d.textContent = '(' + (DIAG[c] || (e && e.message) || c) + ')'; el.estado.appendChild(d);
    console.error('[RSVP] No se pudo cargar el evento:', DIAG[c] || e, '· slug:', PYD.slug, '· Supabase:', PYD.SUPABASE_URL);
    el.form.querySelectorAll('input,select,textarea,button').forEach(function (x) { x.disabled = true; });
    revelarForm();
  }
  var esGrave = function (e) { return e && /^(proyecto|config|llave|sql)$/.test(e.codigo); };
  function sinCodigo(clave) { reiniciarComoNuevo(true); ayuda(clave ? T(clave) + (clave === 'noCodigo' ? T('hintDup') : '') : ''); }
  if (!CODIGO_URL) {
    sinCodigo('intro');
    API.proyecto().then(function (p) { aplicarProyecto(p); sinCodigo('intro'); })
      .catch(function (e) { if (esGrave(e)) errorProyecto(e); else { mensajeEstado(T('errForm'), 'error'); console.error('[RSVP]', e); revelarForm(); } });
  } else {
    mensajeEstado(T('cargando'));
    var alReintento = function (e) { mensajeEstado(T('cargando') + ' ' + T('reintento', { i: e.detail.i, n: e.detail.total })); };
    window.addEventListener('boda:reintento', alReintento);
    API.invitado(CODIGO_URL).then(function (r) {
      window.removeEventListener('boda:reintento', alReintento); mensajeEstado('');
      aplicarProyecto(r.proyecto);
      if (r.encontrado) {
        cargarInvitado(r.invitado, 'codigo');
        /* v1.3.1: el QR de la tarjeta lleva a esta misma página. Con el RSVP ya cerrado (o con ?ver=mesa), lo que el invitado busca es su
           mesa: se abre encima del formulario (que sigue igual, en solo lectura). Dentro de la invitación (iframe) no se abre solo. */
        var verMesa = q.get('ver') === 'mesa' || (!estado.abierto && window.RSVP_PAGINA && window.parent === window);
        /* v1.3.2: detrás de «Tu mesa» queda la TARJETA (con su QR), no el formulario en solo lectura: se gira primero y luego se abre la mesa */
        if (verMesa && r.invitado.mesa && r.invitado.asistenciaCodigo === 'si') esperarRecursos().then(function () {
          var girar = puedeGirar() && !atras; if (girar) setTimeout(function () { girarA('reverso'); }, 350);
          setTimeout(abrirMesa, girar ? 350 + GIRO.duracion + 450 : 700);
        });
      }
      else sinCodigo('noCodigo');
    }).catch(function (e) {
      window.removeEventListener('boda:reintento', alReintento); mensajeEstado('');
      if (esGrave(e)) return errorProyecto(e);
      sinCodigo('errDatos');
      API.proyecto().then(aplicarProyecto).catch(function () { revelarForm(); });
    });
  }
})();
