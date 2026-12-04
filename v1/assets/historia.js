/* historia.js — «La historia de tu evento»: presentación animada (tipo historias de Instagram) con los KPI del evento al corte · Parte y Detalles · v1.3
 *
 *   PYD_HISTORIA.abrir({ proyecto, invitados, historial, idioma: 'es'|'en', ir: seg => …, fuente: () => invitados, musica: url|false })
 *     fuente (v1.3): devuelve la lista al día (la lámina «en vivo» se refresca cada 5 s) · musica: archivo propio, o false = sin música
 *     v1.3: 🔊 música (evento › motor › caja musical generada) · 🎬 video para compartir · lámina «el gran día, en vivo»
 *   PYD_HISTORIA.calcular({ proyecto, invitados, historial })                                  → solo las métricas (para pruebas)
 *
 * Lo abre el panel (botón «✨ Historia»). No usa librerías ni recursos externos: todo es SVG, canvas y CSS dentro de un Shadow DOM
 * (el CSS del panel no la alcanza). Las animaciones corren siempre (sin «reducir movimiento», como el resto del sistema).
 * Controles: tocar a la derecha / izquierda (o ← →), mantener presionado = pausa, Espacio = pausa, Esc = cerrar.
 * Cada lámina decide si se muestra (p. ej. la nube de palabras solo si hay mensajes). Las métricas salen solo de los datos del panel
 * (invitados + historial): no se inventa nada; si falta un dato, la lámina se omite.
 */
(function () {
  'use strict';
  if (window.PYD_HISTORIA) return;

  /* ================================================================ textos */
  var TX = {
    es: {
      loc: 'es-PE', titulo: 'RSVP de', corte: 'Al corte del {f}', toca: 'Toca para avanzar',
      faltan: 'Faltan', dias: 'días', dia: 'día', horas: 'horas', esHoy: '¡Es hoy!', yaFue: 'Ya fue el gran día',
      c_t: 'Primer registro en el RSVP', c_s: '{n} invitaciones · {p} pases', c_l: 'Así fue creciendo la lista', c_ult: 'La última llegó el {f}',
      v_t: 'Se corrió la voz', v_inv: 'Invitaciones', v_wa: 'WhatsApp enviados', v_ab: 'Abrieron la invitación', v_re: 'Respondieron',
      v_vis: '{n} visitas en total', v_fan: '🥇 {x} abrió su invitación {n} veces',
      r_t: 'Tasa de respuesta', r_s: '{r} de {n} invitaciones ya tienen respuesta',
      r_alta: '¡Tus invitados están atentísimos! 🙌', r_media: 'Vamos muy bien: ya pasaste la mitad 💪', r_baja: 'Recién empieza: los recordatorios hacen magia ✨',
      s_t: '¡Dijeron que sí!', s_inv: 'invitaciones', s_pas: 'personas celebrarán con ustedes', s_pc: 'el {p} de los pases asignados',
      n_t: 'Los que no podrán ir', n_inv: 'invitaciones', n_lib: 'pases liberados',
      n_p1: '💡 {n} lugares que pueden ser para alguien más de tu lista', n_p2: '💛 Avisaron a tiempo: eso también es cariño', n_p3: '💌 {n} de ellos igual les dejaron un mensaje',
      n_p4: '🎟️ {n} confirmaron menos pases de los asignados',
      p_t: 'Por confirmar', p_s: '{n} invitaciones · {p} pases', p_ind: 'ya la vieron y aún lo piensan 🤔', p_na: 'todavía no la abren 📭', p_sw: 'sin WhatsApp enviado 📲',
      p_ir: 'Ver pendientes en el panel', p_cierre: '📨 El RSVP cierra en {n} días',
      t_t: 'Línea de tiempo', t_vis: 'Aperturas', t_resp: 'Respuestas', t_msg: 'Mensajes', t_pico: '🔥 Pico de respuestas: {f} ({n})', t_pv: '👀 Día con más aperturas: {f} ({n})',
      h_t: 'El ritmo de tus invitados', h_hora: 'Hora favorita para responder', h_dia: 'Día favorito', h_vel: 'Tiempo típico entre abrir y responder',
      h_rap: '⚡ La respuesta más rápida: {t}', h_mismo: '{p} respondió dentro de las 24 h', h_pri: '🏁 Primeros en responder: {x}',
      h_k: { 0: 'noctámbulos 🦉', 1: 'madrugadores 🌅', 2: 'de media mañana ☕', 3: 'de sobremesa 🍽️', 4: 'de tarde ☀️', 5: 'de noche 🌙' },
      g_t: 'Por grupos', g_s: 'Pases confirmados / asignados', g_top: '🏆 Grupo más rápido: {x} ({p} respondió)', g_bajo: '⏳ Al que conviene escribirle: {x}',
      l_t: 'De dónde llegan', l_pais: '{n} países', l_idi: 'Idiomas',
      q_t: 'Lo que nos contaron', w_t: 'Lo que más nos dijeron', w_s: 'Las palabras de sus {n} mensajes', w_emo: 'Emoji favorito: {e}',
      m_t: 'Mensajes con cariño', m_s: '{n} mensajes para los novios',
      x_t: 'Curiosidades', x_cam: 'cambiaron su respuesta', x_reg: 'se registraron solos desde la invitación', x_sin: 'mensajes esperan una respuesta de ustedes',
      x_mes: 'confirmados ya tienen mesa', x_ing: 'ya ingresaron al evento', x_acomp: 'trajeron nombres de acompañantes',
      f_t: 'Cuenta regresiva', f_s: 'para el gran día', f_sin: 'Agrega la fecha del evento en Configuración › Tarjeta › «Agregar al calendario» para ver la cuenta regresiva.',
      z_t: 'En resumen', z_rep: 'Ver otra vez', z_cerrar: 'Cerrar', z_g: 'Gracias por dejarnos ser parte 💛',
      min: 'min', h: 'h', d: 'd', seg: 's', pausa: 'Pausa', seguir: 'Seguir', cerrar: 'Cerrar',
      vivo_t: 'El gran día, en vivo', vivo_post: 'Así fue la llegada', vivo_eti: 'En vivo', vivo_s: 'personas ya llegaron', vivo_de: 'de {n} confirmadas',
      vivo_fal: '{n} invitaciones por llegar', vivo_ult: 'Últimos en llegar', vivo_ritmo: 'Llegadas cada 15 minutos', vivo_pico: '🔥 Hora punta: {h} ({n} personas)',
      vivo_act: 'Se actualiza solo · toca para seguir', vivo_fin: '✓ {n} invitaciones completas', vivo_primero: '🥇 Primero en llegar: {x} ({h})',
      musica: 'Música', video: 'Video', vid_t: 'Video del Story', vid_s: 'Se graban las mismas láminas del Story, en tiempo real y con la música. Deja esta pantalla abierta hasta que termine.',
      vid_ir: 'Grabar video', vid_corto: 'Video corto (≈ {s} s)', vid_largo: 'Story completo (≈ {s} s)', vid_grab: 'Grabando… {p} %', vid_listo: '¡Tu video está listo!', vid_comp: 'Compartir', vid_desc: 'Descargar', vid_cerrar: 'Cerrar',
      vid_err: 'Este navegador no puede grabar video. Prueba con Chrome, Edge o Safari actualizados.', vid_fmt: 'Formato {f}', vid_webm: 'Formato WebM: se ve en Chrome y Android; para WhatsApp en iPhone conviene grabarlo desde Safari o Chrome reciente (MP4).',
      vid_hecho: 'Hecho con amor ♥ por Parte y Detalles', vid_mesas: 'Gestor de Mesas', vid_mesas_s: '{n} mesas · {p} personas con su lugar',
      semana: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], y: 'y'
    },
    en: {
      loc: 'en-US', titulo: 'RSVP of', corte: 'As of {f}', toca: 'Tap to continue',
      faltan: '', dias: 'days to go', dia: 'day to go', horas: 'hours', esHoy: 'It’s today!', yaFue: 'The big day has passed',
      c_t: 'First RSVP record', c_s: '{n} invitations · {p} seats', c_l: 'How the list grew', c_ult: 'The latest one arrived on {f}',
      v_t: 'The word got out', v_inv: 'Invitations', v_wa: 'WhatsApp sent', v_ab: 'Opened the invitation', v_re: 'Replied',
      v_vis: '{n} visits in total', v_fan: '🥇 {x} opened their invitation {n} times',
      r_t: 'Reply rate', r_s: '{r} of {n} invitations already replied',
      r_alta: 'Your guests are super responsive! 🙌', r_media: 'Going great: you’re past halfway 💪', r_baja: 'Just getting started: reminders work wonders ✨',
      s_t: 'They said yes!', s_inv: 'invitations', s_pas: 'people will celebrate with you', s_pc: '{p} of the assigned seats',
      n_t: 'Those who can’t make it', n_inv: 'invitations', n_lib: 'seats freed up',
      n_p1: '💡 {n} spots that can go to someone else on your list', n_p2: '💛 They let you know in time: that’s love too', n_p3: '💌 {n} of them still left you a message',
      n_p4: '🎟️ {n} confirmed fewer seats than assigned',
      p_t: 'Still to confirm', p_s: '{n} invitations · {p} seats', p_ind: 'already saw it and are thinking 🤔', p_na: 'haven’t opened it yet 📭', p_sw: 'WhatsApp not sent yet 📲',
      p_ir: 'See pending guests in the panel', p_cierre: '📨 RSVP closes in {n} days',
      t_t: 'Timeline', t_vis: 'Opens', t_resp: 'Replies', t_msg: 'Messages', t_pico: '🔥 Reply peak: {f} ({n})', t_pv: '👀 Most opens: {f} ({n})',
      h_t: 'Your guests’ rhythm', h_hora: 'Favorite time to reply', h_dia: 'Favorite day', h_vel: 'Typical time from opening to replying',
      h_rap: '⚡ Fastest reply: {t}', h_mismo: '{p} replied within 24 h', h_pri: '🏁 First to reply: {x}',
      h_k: { 0: 'night owls 🦉', 1: 'early birds 🌅', 2: 'mid-morning ☕', 3: 'after lunch 🍽️', 4: 'afternoon ☀️', 5: 'evening 🌙' },
      g_t: 'By group', g_s: 'Confirmed / assigned seats', g_top: '🏆 Fastest group: {x} ({p} replied)', g_bajo: '⏳ Worth a reminder: {x}',
      l_t: 'Where they come from', l_pais: '{n} countries', l_idi: 'Languages',
      q_t: 'What they told us', w_t: 'What they said the most', w_s: 'The words of their {n} messages', w_emo: 'Favorite emoji: {e}',
      m_t: 'Messages with love', m_s: '{n} messages for the couple',
      x_t: 'Fun facts', x_cam: 'changed their reply', x_reg: 'signed up on their own from the invitation', x_sin: 'messages are waiting for your reply',
      x_mes: 'confirmed guests already have a table', x_ing: 'already checked in', x_acomp: 'added their guests’ names',
      f_t: 'Countdown', f_s: 'to the big day', f_sin: 'Add the event date in Settings › Card › “Add to calendar” to see the countdown.',
      z_t: 'In short', z_rep: 'Watch again', z_cerrar: 'Close', z_g: 'Thank you for letting us be part of it 💛',
      min: 'min', h: 'h', d: 'd', seg: 's', pausa: 'Pause', seguir: 'Play', cerrar: 'Close',
      vivo_t: 'The big day, live', vivo_post: 'How the arrivals went', vivo_eti: 'Live', vivo_s: 'people have arrived', vivo_de: 'of {n} confirmed',
      vivo_fal: '{n} invitations yet to arrive', vivo_ult: 'Latest arrivals', vivo_ritmo: 'Arrivals every 15 minutes', vivo_pico: '🔥 Peak time: {h} ({n} people)',
      vivo_act: 'Updates by itself · tap to continue', vivo_fin: '✓ {n} invitations complete', vivo_primero: '🥇 First to arrive: {x} ({h})',
      musica: 'Music', video: 'Video', vid_t: 'Story video', vid_s: 'The same story slides are recorded in real time with the music. Keep this screen open until it finishes.',
      vid_ir: 'Record video', vid_corto: 'Short video (≈ {s} s)', vid_largo: 'Full story (≈ {s} s)', vid_grab: 'Recording… {p} %', vid_listo: 'Your video is ready!', vid_comp: 'Share', vid_desc: 'Download', vid_cerrar: 'Close',
      vid_err: 'This browser can’t record video. Try an up-to-date Chrome, Edge or Safari.', vid_fmt: '{f} format', vid_webm: 'WebM format: plays on Chrome and Android; for WhatsApp on iPhone record it from Safari or a recent Chrome (MP4).',
      vid_hecho: 'Made with love ♥ by Parte y Detalles', vid_mesas: 'Table Planner', vid_mesas_s: '{n} tables · {p} people with their seat',
      semana: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], y: 'and'
    }
  };
  var L = TX.es;
  function T(k, v) { var s = L[k] != null ? L[k] : TX.es[k]; return v ? String(s).replace(/\{(\w+)\}/g, function (m, x) { return v[x] != null ? v[x] : m; }) : s; }
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };
  var num = function (n) { return Number(n || 0).toLocaleString(L.loc); };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var DIA = 864e5;

  /* ================================================================ métricas */
  var fecha = function (v) { if (!v || v === '0' || v === 0) return null; var d = new Date(v); return isNaN(d) || d.getFullYear() < 2000 ? null : d; };
  var NOMBRES_EN = { PE: 'Peru', US: 'United States', CA: 'Canada', DO: 'Dominican Rep.', PR: 'Puerto Rico', MX: 'Mexico', ES: 'Spain', BR: 'Brazil', DE: 'Germany', FR: 'France', IT: 'Italy', GB: 'United Kingdom', CH: 'Switzerland', NL: 'Netherlands', PA: 'Panama', CO: 'Colombia', CL: 'Chile', AR: 'Argentina', EC: 'Ecuador', BO: 'Bolivia', JP: 'Japan', CN: 'China', IN: 'India', PT: 'Portugal', AU: 'Australia' };
  var IDIOMAS_ETQ = ['es', 'esp', 'espanol', 'spanish', 'castellano', 'en', 'eng', 'ingles', 'english', 'de', 'aleman', 'deutsch', 'german', 'fr', 'frances', 'french'];
  var VACIAS = ('a al algo algun alguna ante antes aqui asi aun bien cada como con contigo cual cuando de del desde donde dos e el ella ellos en entre era es esa ese eso esta este esto estos fue ha han hasta hay la las le les lo los mas me mi mis mucho muy nada ni no nos nuestra nuestro o os otra otro para pero poco por porque que quien se sea ser si sin sobre son su sus tan te ti tiene todo todos tu tus un una uno unos usted ustedes y ya yo voy van vez ver hoy ' +
    'the a an and are as at be been but by for from has have i in is it its me my of on or our so that the their them they this to us was we were will with you your just very all can not am been being do does did into than then there these those too also ' +
    'ahi aqui estamos estaremos estare sera seran hacer hace tener tenemos dia gracias muchas mucha').split(' ');
  var STOP = {}; VACIAS.forEach(function (w) { STOP[w] = 1; });

  function calcular(o) {
    var P = o.proyecto || {}, I = (o.invitados || []).slice(), H = o.historial || null, ahora = new Date();
    var Tj = P.tarjeta || {}, ev = Tj.evento || {}, M = { ahora: ahora, novios: Tj.titulo || P.nombre || '', I: I };
    var sum = function (a, f) { return a.reduce(function (s, i) { return s + (f(i) || 0); }, 0); };
    var si = I.filter(function (i) { return i.asistencia === 'si'; }), no = I.filter(function (i) { return i.asistencia === 'no'; }), pen = I.filter(function (i) { return !i.asistencia; });
    var abrio = function (i) { return i.vistas > 0 || !!fecha(i.primera_respuesta) || !!i.asistencia; };
    M.n = I.length; M.pases = sum(I, function (i) { return i.pases_asignados; });
    M.si = si.length; M.no = no.length; M.pen = pen.length; M.resp = M.si + M.no; M.tasa = pct(M.resp, M.n);
    M.pasesSi = sum(si, function (i) { return i.pases_confirmados || i.pases_asignados; });
    M.pasesNo = sum(no, function (i) { return i.pases_asignados; });
    M.parciales = si.filter(function (i) { return (i.pases_confirmados || 0) < i.pases_asignados; });
    M.pasesParcial = sum(M.parciales, function (i) { return i.pases_asignados - (i.pases_confirmados || 0); });
    M.liberados = M.pasesNo + M.pasesParcial;
    M.pasesPen = sum(pen, function (i) { return i.pases_asignados; });
    M.noConMsg = no.filter(function (i) { return i.mensaje; }).length;
    M.abrieron = I.filter(abrio).length; M.enviados = I.filter(function (i) { return fecha(i.whatsapp_enviado); }).length;
    M.vistas = sum(I, function (i) { return i.vistas; });
    var fan = I.slice().sort(function (a, b) { return (b.vistas || 0) - (a.vistas || 0); })[0];
    M.fan = fan && fan.vistas >= 5 ? fan : null;
    M.indecisos = pen.filter(function (i) { return abrio(i); }).length; M.sinAbrir = pen.filter(function (i) { return !abrio(i); }).length;
    M.penSinWa = pen.filter(function (i) { return !fecha(i.whatsapp_enviado); }).length;
    M.evento = fecha(ev.inicio); M.fechaTexto = Tj.fecha || ''; M.limite = fecha(P.fecha_limite);

    /* línea de tiempo por día */
    var dias = {}, clave = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    var marca = function (d, k) { if (!d) return; var c = clave(d); (dias[c] = dias[c] || { reg: 0, vis: 0, resp: 0, msg: 0, wa: 0, cam: 0 })[k]++; };
    I.forEach(function (i) {
      marca(fecha(i.fecha_registro), 'reg'); marca(fecha(i.primera_vista), 'vis'); marca(fecha(i.primera_respuesta), 'resp'); marca(fecha(i.whatsapp_enviado), 'wa');
      if (i.mensaje) marca(fecha(i.ultima_modificacion) || fecha(i.primera_respuesta), 'msg');
    });
    var cambios = new Set();
    if (H) H.forEach(function (h) { var a = h.antes && h.antes.asistencia, d = h.despues && h.despues.asistencia; if (h.evento === 'cambio' && a && d && a !== d) { cambios.add(h.invitado_id); marca(fecha(h.creado), 'cam'); } });
    M.cambios = H ? cambios.size : I.filter(function (i) { return (i.ediciones || 0) > 1 && i.asistencia; }).length;
    var claves = Object.keys(dias).sort(), serie = [];
    if (claves.length) {
      var d0 = new Date(claves[0] + 'T12:00:00'), d1 = new Date(Math.max(new Date(claves[claves.length - 1] + 'T12:00:00'), ahora));
      for (var d = new Date(d0); d <= d1; d = new Date(d.getTime() + DIA)) { var c = clave(d); serie.push({ d: new Date(d), k: c, v: dias[c] || { reg: 0, vis: 0, resp: 0, msg: 0, wa: 0, cam: 0 } }); }
    }
    M.serie = serie.slice(-120);                                         // como máximo los últimos 4 meses
    M.inicio = fecha(I.map(function (i) { return i.fecha_registro; }).filter(Boolean).sort()[0]);
    M.ultimaAlta = fecha(I.map(function (i) { return i.fecha_registro; }).filter(Boolean).sort().pop());
    var picoR = M.serie.reduce(function (m, x) { return x.v.resp > (m ? m.v.resp : 0) ? x : m; }, null), picoV = M.serie.reduce(function (m, x) { return x.v.vis > (m ? m.v.vis : 0) ? x : m; }, null);
    M.picoResp = picoR; M.picoVis = picoV;

    /* ritmo: solo respuestas del PROPIO invitado (las que registraron los novios desde el panel no cuentan).
       Abrir → responder = primera apertura → PRIMERA respuesta (las reediciones no cuentan); se descartan respuestas anteriores a la
       apertura (RSVP directo/QR antes de abrir la invitación) y las de más de 7 días (volvió otro día). Mediana con 5 casos o más. */
    var propia = function (i) {
      if (!fecha(i.primera_respuesta)) return false;
      if (H) { var h1 = H.filter(function (h) { return h.invitado_id === i.id && h.despues && h.despues.asistencia; })[0]; if (h1) return h1.origen === 'invitado'; }
      return (i.ediciones || 0) >= 1;
    };
    var horas = new Array(24).fill(0), sem = new Array(7).fill(0), tiempos = [], primeros = [];
    I.forEach(function (i) {
      if (!propia(i)) return;
      var r = fecha(i.primera_respuesta), v = fecha(i.primera_vista);
      horas[r.getHours()]++; sem[r.getDay()]++; primeros.push({ i: i, t: r });
      if (v && r >= v && r - v <= 7 * DIA) tiempos.push(r - v);
    });
    M.respInv = primeros.length; M.horas = horas; M.semana = sem;
    M.horaPico = M.respInv ? horas.indexOf(Math.max.apply(null, horas)) : -1; M.diaPico = M.respInv ? sem.indexOf(Math.max.apply(null, sem)) : -1;
    tiempos.sort(function (a, b) { return a - b; });
    M.mediana = tiempos.length >= 5 ? tiempos[Math.floor(tiempos.length / 2)] : null;
    M.mismoDia = tiempos.length >= 5 ? pct(tiempos.filter(function (x) { return x <= DIA; }).length, tiempos.length) : null;
    M.rapido = tiempos.filter(function (x) { return x > 15e3; })[0] || null;
    primeros.sort(function (a, b) { return a.t - b.t; }); M.primeros = primeros.slice(0, 3).map(function (x) { return x.i; });

    /* grupos (categorías sin las etiquetas de idioma) e idiomas */
    var etq = function (i) { return String(i.categoria || '').split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean); };
    var grupos = {}, idiomas = {};
    I.forEach(function (i) {
      etq(i).forEach(function (e) {
        var k = norm(e), dest = IDIOMAS_ETQ.indexOf(k) >= 0 ? idiomas : grupos;
        var g = dest[k] = dest[k] || { nombre: e, n: 0, si: 0, no: 0, conf: 0, asig: 0 };
        g.n++; g.asig += i.pases_asignados || 0; if (i.asistencia === 'si') { g.si++; g.conf += i.pases_confirmados || i.pases_asignados; } if (i.asistencia === 'no') g.no++;
      });
    });
    M.grupos = Object.keys(grupos).map(function (k) { var g = grupos[k]; g.tasa = pct(g.si + g.no, g.n); return g; }).sort(function (a, b) { return b.n - a.n; });
    var cand = M.grupos.filter(function (g) { return g.n >= 3; });
    M.grupoTop = cand.slice().sort(function (a, b) { return b.tasa - a.tasa || b.n - a.n; })[0] || null;
    M.grupoBajo = cand.slice().sort(function (a, b) { return a.tasa - b.tasa || b.n - a.n; })[0] || null;
    if (M.grupoBajo && M.grupoTop && M.grupoBajo.nombre === M.grupoTop.nombre) M.grupoBajo = null;
    M.idiomas = Object.keys(idiomas).map(function (k) { var g = idiomas[k]; g.tasa = pct(g.si + g.no, g.n); return g; }).sort(function (a, b) { return b.n - a.n; });

    /* países: el código que trae cada teléfono YA normalizado («+51 945 …»), contando números DISTINTOS (un mismo número en varios
       invitados —p. ej. quien reparte las invitaciones de un grupo— cuenta una vez). Los dudosos no cuentan. Antes se adivinaba el país
       comparando el inicio de los dígitos y un celular peruano 91… podía salir como India (+91). */
    var paises = {}, vistos = {}, porCodigo = {};
    if (window.PYD_TEL) PYD_TEL.PAISES.forEach(function (x) { if (!porCodigo[x[2]]) porCodigo[x[2]] = x; });
    I.forEach(function (i) {
      var tx = String(i.telefono || '').trim(); if (!tx || !window.PYD_TEL) return;
      var r = PYD_TEL.normalizar(tx, P.pais_tel || 'PE');
      if (r.estado !== 'ok' && r.estado !== 'agregado') return;
      var m = /^\+(\d{1,3}) /.exec(r.texto || ''), dig = String(r.texto || '').replace(/\D/g, '');
      if (!m || vistos[dig]) return; vistos[dig] = 1;
      /* v1.3: el país lo da el número (en el +1, por su código de área) */
      var iso = (PYD_TEL.pais ? PYD_TEL.pais(tx, P.pais_tel || 'PE') : '') || r.pais || '', x = porCodigo[m[1]], k = iso || (x ? x[0] : '+' + m[1]);
      var nom = iso ? (L === TX.en ? (NOMBRES_EN[iso] || (PYD_TEL.nombrePais ? PYD_TEL.nombrePais(iso) : iso)) : (PYD_TEL.nombrePais ? PYD_TEL.nombrePais(iso) : iso)) : '+' + m[1];
      if (!paises[k]) paises[k] = { iso: /^[A-Z]{2}$/.test(k) ? k : '', nombre: nom, n: 0 };
      paises[k].n++;
    });
    M.paises = Object.keys(paises).map(function (k) { return paises[k]; }).sort(function (a, b) { return b.n - a.n; });

    /* preguntas del formulario con opciones */
    M.preguntas = ((P.formulario || {}).preguntas || []).filter(function (q) { return ['opcion', 'multiple', 'sino'].indexOf(q.tipo) >= 0; }).map(function (q) {
      var c = {}; I.forEach(function (i) { var v = (i.respuestas || {})[q.id]; if (v == null) return; (Array.isArray(v) ? v : [v]).forEach(function (x) { var t = q.tipo === 'sino' ? (x === 'si' ? (L === TX.en ? 'Yes' : 'Sí') : 'No') : x; c[t] = (c[t] || 0) + 1; }); });
      var l = Object.keys(c).map(function (k) { return { k: k, n: c[k] }; }).sort(function (a, b) { return b.n - a.n; });
      return { etiqueta: q.etiqueta, op: l, total: l.reduce(function (s, x) { return s + x.n; }, 0) };
    }).filter(function (q) { return q.total >= 2; }).slice(0, 3);

    /* mensajes: palabras y emojis */
    var msgs = I.filter(function (i) { return String(i.mensaje || '').trim().length >= 3; }).map(function (i) { return { de: i.nombre, t: String(i.mensaje).trim(), si: i.asistencia, cuando: fecha(i.ultima_modificacion) }; });
    M.mensajes = msgs;
    var pal = {}, emo = {}, reEmo = /\p{Extended_Pictographic}/gu;
    msgs.forEach(function (m) {
      (m.t.match(reEmo) || []).forEach(function (e) { emo[e] = (emo[e] || 0) + 1; });
      norm(m.t).replace(/[^a-z0-9ñ\s]/g, ' ').split(/\s+/).forEach(function (w) { if (w.length >= 4 && !STOP[w] && !/^\d+$/.test(w)) pal[w] = (pal[w] || 0) + 1; });
    });
    var original = {};                                                   // la palabra se muestra como la escribieron (con tildes) la primera vez
    msgs.forEach(function (m) { m.t.split(/[^\p{L}\p{N}]+/u).forEach(function (w) { var k = norm(w); if (pal[k] && !original[k]) original[k] = w.toLowerCase(); }); });
    M.palabras = Object.keys(pal).map(function (k) { return { w: original[k] || k, n: pal[k] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 60);
    M.emoji = Object.keys(emo).sort(function (a, b) { return emo[b] - emo[a]; })[0] || '';

    /* curiosidades */
    M.autoRegistro = I.filter(function (i) { return i.origen === 'invitacion'; }).length;
    M.sinContestar = I.filter(function (i) { return i.mensaje && !i.respuesta_novios; }).length;
    M.conMesa = si.filter(function (i) { return i.mesa; }).length;
    M.ingresos = sum(I, function (i) { return i.ingreso_pases; });
    M.conAcomp = I.filter(function (i) { return i.acompanantes; }).length;

    /* llegada (recepción): ingreso_pases e ingreso_fecha que registra staff.html. «En vivo» = estamos en la ventana del evento
       (8 h antes a 16 h después del inicio) o hubo un ingreso en las últimas 3 h. Llegadas por tramos de 15 minutos. */
    var lleg = I.filter(function (i) { return i.ingreso_pases > 0 && fecha(i.ingreso_fecha); }).map(function (i) { return { i: i, t: fecha(i.ingreso_fecha), n: i.ingreso_pases }; }).sort(function (a, b) { return a.t - b.t; });
    M.llegadas = lleg; M.ingInv = lleg.length;
    M.ingCompletas = lleg.filter(function (x) { return x.n >= (x.i.pases_confirmados || x.i.pases_asignados); }).length;
    M.porLlegar = si.filter(function (i) { return !(i.ingreso_pases > 0); }).length;
    var ultimaLl = lleg.length ? lleg[lleg.length - 1].t : null;
    M.enVivo = !!((M.evento && ahora >= M.evento - 8 * 36e5 && ahora <= M.evento.getTime() + 16 * 36e5) || (ultimaLl && ahora - ultimaLl < 3 * 36e5));
    var tramos = [];
    if (lleg.length) {
      var q0 = Math.floor(lleg[0].t / 9e5) * 9e5, q1 = Math.max(Math.floor(ultimaLl / 9e5) * 9e5, M.enVivo ? Math.floor(ahora / 9e5) * 9e5 : 0);
      for (var q = q0; q <= q1 && tramos.length < 48; q += 9e5) tramos.push({ t: new Date(q), n: 0 });
      lleg.forEach(function (x) { var k = Math.floor((Math.floor(x.t / 9e5) * 9e5 - q0) / 9e5); if (tramos[k]) tramos[k].n += x.n; });
    }
    M.tramos = tramos; M.tramoPico = tramos.reduce(function (m, x) { return x.n > (m ? m.n : 0) ? x : m; }, null);
    M.mesasN = Object.keys(si.reduce(function (o, i) { if (i.mesa) o[norm(i.mesa)] = 1; return o; }, {})).length;
    M.pasesConMesa = sum(si.filter(function (i) { return i.mesa; }), function (i) { return i.pases_confirmados || i.pases_asignados; });
    return M;
  }

  /* ================================================================ estilos */
  var CSS = '\
:host{all:initial}\
.h{position:fixed;inset:0;z-index:2147483600;background:#120b1a;color:#fff;font:400 16px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:manipulation}\
.h *{box-sizing:border-box}\
.esc{position:absolute;inset:0;display:flex;align-items:center;justify-content:center}\
.fondo{position:absolute;inset:-10%;transition:opacity .9s ease;background-size:200% 200%;animation:mover 16s ease-in-out infinite alternate}\
@keyframes mover{0%{background-position:0% 30%}100%{background-position:100% 70%}}\
.marco{position:relative;width:min(100vw,calc(100dvh*.5625),560px);height:min(100dvh,980px);margin:auto;overflow:hidden}\
@media (max-width:699px){.marco{width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0}}\
@media (min-width:700px){.marco{border-radius:22px;box-shadow:0 30px 80px rgba(0,0,0,.45);height:min(94dvh,980px)}}\
.lam{position:absolute;inset:0;padding:74px 26px 40px;display:flex;flex-direction:column;gap:14px;overflow:hidden}\
.barras{position:absolute;left:10px;right:10px;top:1px;padding:9px 0;display:flex;gap:4px;z-index:7;cursor:pointer}\
.barras i{flex:1;height:3px;border-radius:3px;background:rgba(255,255,255,.3);overflow:hidden}\
.barras i b{display:block;height:100%;width:0;background:#fff}\
.top{position:absolute;left:12px;right:8px;top:20px;z-index:6;display:flex;align-items:center;gap:8px}\
.top .ev{flex:1;min-width:0;font:600 12px/1.2 system-ui,sans-serif;opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
.btn{all:unset;cursor:pointer;width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:rgba(0,0,0,.22);font-size:16px}\
.btn:focus-visible{outline:2px solid #fff}\
.zona{position:absolute;top:60px;bottom:0;width:34%;z-index:4}.zona.izq{left:0}.zona.der{right:0;width:66%}\
#lam{position:absolute;inset:0;z-index:5;pointer-events:none}#lam button,#lam a{pointer-events:auto}\
.btn.idi{width:auto;padding:0 10px;border-radius:999px;font:700 11px/34px system-ui,sans-serif;letter-spacing:.08em}\
.ttl{font:italic 700 clamp(30px,8.6vw,46px)/1.04 Georgia,"Times New Roman",serif;letter-spacing:-.01em;margin:0;text-wrap:balance}\
.sub{font-size:15px;opacity:.92;margin:0;text-wrap:balance}\
.eti{font:800 11px/1 system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;opacity:.85}\
.big{font:800 clamp(64px,22vw,118px)/.95 system-ui,sans-serif;letter-spacing:-.04em;margin:0;font-variant-numeric:tabular-nums}\
.mid{font:800 clamp(34px,11vw,54px)/1 system-ui,sans-serif;letter-spacing:-.03em;font-variant-numeric:tabular-nums}\
.chip{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;background:rgba(255,255,255,.18);backdrop-filter:blur(6px);font-size:14px}\
.card{background:rgba(255,255,255,.16);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:18px;padding:14px 16px;box-shadow:0 8px 30px rgba(0,0,0,.12)}\
.fila{display:flex;gap:10px}.fila>*{flex:1}\
.col{display:flex;flex-direction:column;gap:10px}\
.ent{opacity:0;transform:translateY(22px) scale(.98);animation:ent .8s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(var(--d,0)*1s)}\
@keyframes ent{to{opacity:1;transform:none}}\
.pop{opacity:0;transform:scale(.4) rotate(var(--r,0deg));animation:pop .7s cubic-bezier(.3,1.5,.5,1) forwards;animation-delay:calc(var(--d,0)*1s)}\
@keyframes pop{to{opacity:1;transform:scale(1) rotate(var(--r,0deg))}}\
.late{animation:late 1.6s ease-in-out infinite}@keyframes late{0%,100%{transform:scale(1)}15%{transform:scale(1.12)}30%{transform:scale(1)}45%{transform:scale(1.07)}}\
.flota{position:absolute;bottom:-40px;font-size:22px;opacity:0;animation:flota linear infinite;pointer-events:none}\
@keyframes flota{0%{transform:translateY(0) rotate(0);opacity:0}10%{opacity:.42}90%{opacity:.42}100%{transform:translateY(-115vh) rotate(25deg);opacity:0}}\
.embudo{display:flex;flex-direction:column;gap:8px}\
.embudo .e{position:relative;height:50px;border-radius:14px;background:rgba(255,255,255,.14);overflow:hidden}\
.embudo .e b{position:absolute;inset:0 auto 0 0;width:0;background:rgba(255,255,255,.38);border-radius:14px;transition:width 1.3s cubic-bezier(.2,.8,.2,1)}\
.embudo .e>span{position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-weight:600;font-size:14px}\
.embudo .e>span em{font:800 20px/1 system-ui,sans-serif;font-style:normal}\
.barra{position:relative;height:12px;border-radius:9px;background:rgba(255,255,255,.18);overflow:hidden}\
.barra b{position:absolute;inset:0 auto 0 0;width:0;border-radius:9px;transition:width 1.4s cubic-bezier(.2,.8,.2,1)}\
.gr{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;font-size:13.5px}\
.gr .nom{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600}\
.gr .val{font-variant-numeric:tabular-nums;opacity:.9}\
.gr .barra{grid-column:1/-1;height:9px;margin-bottom:6px}\
svg text{font-family:system-ui,sans-serif}\
.traza{stroke-dasharray:var(--l);stroke-dashoffset:var(--l);animation:traza 2.2s cubic-bezier(.4,0,.2,1) forwards;animation-delay:calc(var(--d,0)*1s)}\
@keyframes traza{to{stroke-dashoffset:0}}\
.area{opacity:0;animation:aparece 1.2s ease forwards;animation-delay:calc(var(--d,0)*1s)}@keyframes aparece{to{opacity:1}}\
.nube{position:relative;width:100%;aspect-ratio:1/0.92;margin:4px auto 0}\
.nube span{position:absolute;white-space:nowrap;line-height:1;font-weight:800;opacity:0;transform:translate(-50%,-50%) scale(.2);animation:nube .7s cubic-bezier(.3,1.4,.5,1) forwards;animation-delay:calc(var(--d,0)*1s)}\
@keyframes nube{to{opacity:1;transform:translate(-50%,-50%) scale(1)}}\
.coll{position:relative;flex:1;min-height:0}\
.msg{position:absolute;width:62%;max-width:270px;background:#fffaf3;color:#3a2a24;border-radius:6px;padding:14px 14px 12px;box-shadow:0 12px 28px rgba(0,0,0,.28);font:italic 400 14px/1.4 Georgia,serif}\
.msg b{display:block;margin-top:8px;font:700 11px/1.2 system-ui,sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:#b0523c}\
.msg::before{content:"";position:absolute;left:50%;top:-9px;width:56px;height:18px;transform:translateX(-50%) rotate(-3deg);background:rgba(255,236,170,.75)}\
.reloj{display:flex;gap:8px;justify-content:center}.reloj div{background:rgba(255,255,255,.17);border-radius:16px;padding:12px 6px;min-width:68px;text-align:center}\
.reloj b{display:block;font:800 34px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums}.reloj small{font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.8}\
.acc{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;border-radius:999px;background:#fff;color:#3b1d3a;font-weight:700;font-size:14px;position:relative;z-index:7;box-shadow:0 8px 24px rgba(0,0,0,.2)}\
.acc.sec{background:rgba(255,255,255,.18);color:#fff}\
.vid{position:absolute;inset:0;z-index:20;display:grid;place-items:center;background:rgba(10,6,16,.72);backdrop-filter:blur(6px);padding:16px}\
.vbox{width:min(100%,380px);max-height:100%;overflow:auto;background:#1d1426;border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:12px;box-shadow:0 30px 80px rgba(0,0,0,.5)}\
.vbox h3{margin:0;font:700 18px/1.2 system-ui,sans-serif}.vbox canvas,.vbox video{display:block;width:100%;max-height:52dvh;object-fit:contain;border-radius:12px;background:#000}\
.vbox .vs{margin:0;font-size:13px;opacity:.85}.vbar{height:6px;border-radius:6px;background:rgba(255,255,255,.18);overflow:hidden}.vbar b{display:block;height:100%;width:0;background:#fff}\
.vbox a.acc{text-decoration:none}\
canvas.confeti{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}\
.pausado .barras i b{animation-play-state:paused!important}\
.hint{position:absolute;bottom:14px;left:0;right:0;text-align:center;font-size:12px;opacity:.7;z-index:5;animation:aparece 1s ease 2.5s both}\
';

  /* ================================================================ piezas gráficas */
  function flotantes(emojis, n) {
    var s = ''; for (var k = 0; k < (n || 10); k++) s += '<span class="flota" style="left:' + (Math.random() * 92) + '%;font-size:' + (16 + Math.random() * 18) + 'px;animation-duration:' + (9 + Math.random() * 9) + 's;animation-delay:calc(' + (-Math.random() * 12).toFixed(2) + 's - var(--T, 0s))">' + emojis[k % emojis.length] + '</span>';
    return s;
  }
  /* v1.3.2: icono del Gestor de Mesas (antes 🍽️). SVG en línea: también sale en el video fiel (foreignObject) */
  function iconoPlano(t) { var P = window.PYD || {}; return P.iconoPlano ? P.iconoPlano(t) : '\uD83D\uDDFA\uFE0F'; }
  var cuenta = function (n, sufijo) { return '<span data-n="' + n + '" data-suf="' + (sufijo || '') + '">0' + (sufijo || '') + '</span>'; };
  function dona(partes, tam, grosor, centro) {
    var r = (tam - grosor) / 2, C = 2 * Math.PI * r, tot = partes.reduce(function (s, p) { return s + p.v; }, 0) || 1, ac = 0, svg = '';
    partes.forEach(function (p, k) {
      var l = p.v / tot * C; if (!l) return;
      svg += '<circle cx="' + tam / 2 + '" cy="' + tam / 2 + '" r="' + r + '" fill="none" stroke="' + p.c + '" stroke-width="' + grosor + '" stroke-linecap="butt" ' +
        'stroke-dasharray="0 ' + C + '" data-dash="' + l + ' ' + (C - l) + '" stroke-dashoffset="' + (-ac) + '" style="transition:stroke-dasharray 1.4s cubic-bezier(.2,.8,.2,1) ' + (.3 + k * .35) + 's"/>';
      ac += l;
    });
    return '<svg viewBox="0 0 ' + tam + ' ' + tam + '" width="' + tam + '" height="' + tam + '" style="transform:rotate(-90deg);display:block;margin:auto;max-width:100%">' +
      '<circle cx="' + tam / 2 + '" cy="' + tam / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="' + grosor + '"/>' + svg + '</svg>' + (centro || '');
  }
  function curva(puntos) {                                                // línea suave (Catmull-Rom → Bézier)
    if (puntos.length < 2) return '';
    var d = 'M' + puntos[0][0].toFixed(1) + ',' + puntos[0][1].toFixed(1);
    for (var i = 0; i < puntos.length - 1; i++) {
      var p0 = puntos[i - 1] || puntos[i], p1 = puntos[i], p2 = puntos[i + 1], p3 = puntos[i + 2] || p2;
      d += ' C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d;
  }
  function grafico(serie, lineas, W, Hh, acumular) {
    var n = serie.length, pad = 10, max = 1;
    var vals = lineas.map(function (l) { var a = 0; return serie.map(function (x) { a = acumular ? a + x.v[l.k] : x.v[l.k]; return a; }); });
    vals.forEach(function (v) { max = Math.max.apply(null, [max].concat(v)); });
    var X = function (i) { return pad + (W - 2 * pad) * (n === 1 ? .5 : i / (n - 1)); }, Y = function (v) { return Hh - 22 - (Hh - 40) * v / max; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + Hh + '" width="100%" style="display:block;overflow:visible">';
    s += '<line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + (Hh - 22) + '" y2="' + (Hh - 22) + '" stroke="rgba(255,255,255,.25)"/>';
    lineas.forEach(function (l, j) {
      var pts = vals[j].map(function (v, i) { return [X(i), Y(v)]; }), d = curva(pts), lon = Math.round(n * (W / Math.max(1, n)) * 3 + 600);
      s += '<path class="area" style="--d:' + (1 + j * .3) + '" d="' + d + ' L' + X(n - 1) + ',' + (Hh - 22) + ' L' + X(0) + ',' + (Hh - 22) + 'Z" fill="' + l.c + '" fill-opacity=".14"/>';
      s += '<path class="traza" style="--l:' + lon + ';--d:' + (.3 + j * .3) + '" d="' + d + '" fill="none" stroke="' + l.c + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>';
    });
    var f = function (d) { return d.toLocaleDateString(L.loc, { day: 'numeric', month: 'short' }); };
    s += '<text x="' + pad + '" y="' + (Hh - 4) + '" fill="rgba(255,255,255,.75)" font-size="11">' + esc(f(serie[0].d)) + '</text>';
    s += '<text x="' + (W - pad) + '" y="' + (Hh - 4) + '" fill="rgba(255,255,255,.75)" font-size="11" text-anchor="end">' + esc(f(serie[n - 1].d)) + '</text>';
    return { svg: s + '</svg>', X: X, Y: Y, max: max };
  }
  function tiempoTxt(ms) {
    var m = ms / 6e4; if (m < 1) return Math.max(1, Math.round(ms / 1e3)) + ' ' + L.seg; if (m < 60) return Math.round(m) + ' ' + L.min;
    var h = m / 60; if (h < 24) return (h < 10 ? h.toFixed(1).replace('.0', '') : Math.round(h)) + ' ' + L.h; return Math.round(h / 24) + ' ' + L.d;
  }
  var bandera = function (iso) { return iso && iso.length === 2 ? String.fromCodePoint.apply(null, iso.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); })) : '🌎'; };
  var corto = function (nombre) { return String(nombre || '').replace(/\s*\(.*?\)\s*/g, ' ').trim(); };
  var lista = function (a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + L.y + ' ' + a[a.length - 1]; };

  /* Nube de palabras en forma de corazón: espiral desde el centro, cada palabra entra si sus 9 puntos de control están dentro del corazón
     y no choca con otra. Lo que queda libre se rellena con corazoncitos para que la silueta se lea aunque haya pocas palabras. */
  function nubeCorazon(palabras, W, H, colores) {
    var dentro = function (x, y) { var u = (x / W - .5) * 2.62, v = (.47 - y / H) * 2.75; var a = u * u + v * v - 1; return a * a * a - u * u * v * v * v <= 0; };
    /* ocupación en una rejilla de 3 px: comprobar un rectángulo es barato aunque haya cientos de piezas */
    var C = 3, GW = Math.ceil(W / C), GH = Math.ceil(H / C), occ = new Uint8Array(GW * GH);
    for (var gy = 0; gy < GH; gy++) for (var gx = 0; gx < GW; gx++) if (!dentro(gx * C + C / 2, gy * C + C / 2)) occ[gy * GW + gx] = 1;
    var libre = function (b) {
      var x0 = Math.floor(b.x / C), x1 = Math.ceil((b.x + b.w) / C), y0 = Math.floor(b.y / C), y1 = Math.ceil((b.y + b.h) / C);
      if (x0 < 0 || y0 < 0 || x1 > GW || y1 > GH) return false;
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) if (occ[y * GW + x]) return false; return true;
    };
    var marcar = function (b) { var x0 = Math.floor(b.x / C), x1 = Math.ceil((b.x + b.w) / C), y0 = Math.floor(b.y / C), y1 = Math.ceil((b.y + b.h) / C); for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) occ[y * GW + x] = 1; };
    var cv = document.createElement('canvas').getContext('2d'), out = [], maxN = palabras.length ? palabras[0].n : 1;
    var colocar = function (txt, fs, cx0, cy0) {
      cv.font = '800 ' + fs + 'px system-ui,sans-serif'; var w = cv.measureText(txt).width + 3, h = fs * .98;
      for (var t = 0; t < 3000; t++) {
        var ang = t * .31, rad = 3.2 * Math.sqrt(t), cx = cx0 + rad * Math.cos(ang), cy = cy0 + rad * Math.sin(ang) * .85;
        var b = { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
        if (libre(b)) { marcar(b); return { x: cx, y: cy }; }
      }
      return null;
    };
    /* tamaño de letra según la frecuencia; si hay pocas palabras, más grandes (llenan mejor el corazón) */
    var esc0 = palabras.length < 12 ? 1.35 : palabras.length < 25 ? 1.15 : 1;
    palabras.forEach(function (p, k) {
      var fs = Math.round(Math.max(11, (12 + 26 * Math.sqrt(p.n / maxN)) * esc0)), pos = colocar(p.w, fs, W / 2, H * .44);
      if (!pos && fs > 14) pos = colocar(p.w, fs = 13, W / 2, H * .44);
      if (pos) out.push({ t: p.w, x: pos.x, y: pos.y, fs: fs, c: colores[k % colores.length], d: .3 + out.length * .07 });
    });
    /* relleno: corazoncitos en los huecos que quedan dentro de la silueta */
    var pasos = [], paso = 12;
    for (var y = paso / 2; y < H; y += paso * .86) for (var x = paso / 2 + ((y / paso | 0) % 2) * paso / 2; x < W; x += paso) if (dentro(x, y)) pasos.push([x, y]);
    pasos.sort(function () { return Math.random() - .5; });
    pasos.forEach(function (q, k) {
      var fs = 9 + (k % 3) * 2, b = { x: q[0] - fs * .45, y: q[1] - fs * .45, w: fs * .9, h: fs * .9 };
      if (libre(b)) { marcar(b); out.push({ t: '♥', x: q[0], y: q[1], fs: fs, c: 'rgba(194,24,91,' + (.42 + (k % 4) * .14) + ')', d: 1 + Math.random() * 1.6 }); }
    });
    return out.map(function (o) { return '<span style="left:' + (o.x / W * 100).toFixed(2) + '%;top:' + (o.y / H * 100).toFixed(2) + '%;font-size:' + (o.fs / W * 100).toFixed(2) + 'cqw;color:' + o.c + ';--d:' + o.d.toFixed(2) + (o.t === '♥' ? ';font-weight:400' : '') + '">' + esc(o.t) + '</span>'; }).join('');
  }

  /* ================================================================ láminas */
  function laminas(M, opts) {
    var Ls = [], fecha = function (d, o) { return d.toLocaleDateString(L.loc, o || { day: 'numeric', month: 'long' }); };
    var add = function (fondo, html, extra) { Ls.push(Object.assign({ fondo: fondo, html: html, dur: 8 }, extra || {})); };
    var G = {
      rosa: 'linear-gradient(135deg,#ff5f6d,#ffc371,#ff7eb3)', uva: 'linear-gradient(135deg,#7f53ac,#647dee,#c471f5)', mar: 'linear-gradient(135deg,#0f9b8e,#00c6ff,#3a7bd5)',
      sol: 'linear-gradient(135deg,#f7971e,#ffd200,#ff6a88)', bosque: 'linear-gradient(135deg,#11998e,#38ef7d,#0bab64)', vino: 'linear-gradient(135deg,#8e2de2,#e94057,#f27121)',
      noche: 'linear-gradient(135deg,#232526,#414345,#6a3093)', durazno: 'linear-gradient(135deg,#ee9ca7,#ffdde1,#f6a6b2)', cielo: 'linear-gradient(135deg,#4facfe,#00f2fe,#43e97b)',
      fuego: 'linear-gradient(135deg,#ff416c,#ff4b2b,#ffb347)', lila: 'linear-gradient(135deg,#a18cd1,#fbc2eb,#8ec5fc)', oro: 'linear-gradient(135deg,#c79081,#dfa579,#f6d365)'
    };
    var cd = function () { if (!M.evento) return null; var ms = M.evento - M.ahora; return { ms: ms, d: Math.floor(ms / DIA), h: Math.floor(ms % DIA / 36e5) }; };

    /* 1 · portada */
    var c = cd();
    add(G.rosa, flotantes(['💛', '💍', '✨', '💛', '💌'], 14) +
      '<div class="col" style="margin:auto 0;text-align:center;align-items:center;gap:18px">' +
      '<div class="pop late" style="font-size:64px;--d:.2">💍</div>' +
      '<p class="eti ent" style="--d:.5">' + esc(T('titulo')) + '</p>' +
      '<h1 class="ttl ent" style="--d:.7;font-size:clamp(40px,12vw,62px)">' + esc(M.novios) + '</h1>' +
      (M.evento ? '<p class="chip ent" style="--d:1.1">📅 ' + esc(fecha(M.evento, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</p>' : M.fechaTexto ? '<p class="chip ent" style="--d:1.1">📅 ' + esc(M.fechaTexto) + '</p>' : '') +
      (c && c.ms > 0 ? '<p class="sub ent" style="--d:1.4">⏳ ' + (L === TX.en ? cuenta(c.d) + ' ' + T('dias') : T('faltan') + ' ' + cuenta(c.d) + ' ' + T('dias')) + '</p>' : '') +
      '<p class="sub ent" style="--d:1.8;opacity:.75;font-size:12.5px">' + esc(T('corte', { f: M.ahora.toLocaleString(L.loc, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) })) + '</p></div>' +
      '<p class="hint">' + esc(T('toca')) + ' →</p>', { dur: 6 });

    /* 1b · el gran día, en vivo (v1.3): el día del evento va justo después de la portada y se queda fija (tablero de llegadas) */
    if (M.enVivo && (M.ingresos || M.pasesSi)) add(G.vino, laminaVivo(M), { dur: 0, vivo: true });

    /* 2 · el comienzo */
    if (M.inicio && M.serie.length) {
      var gc = grafico(M.serie, [{ k: 'reg', c: '#fff' }], 320, 150, true);
      add(G.uva, flotantes(['📝', '💌', '✨'], 8) +
        '<p class="eti ent" style="--d:.2">' + esc(T('c_t')) + '</p><h2 class="ttl ent" style="--d:.4">' + esc(fecha(M.inicio, { day: 'numeric', month: 'long', year: 'numeric' })) + '</h2>' +
        '<p class="sub ent" style="--d:.7">' + T('c_s', { n: '<b>' + cuenta(M.n) + '</b>', p: '<b>' + cuenta(M.pases) + '</b>' }) + '</p>' +
        '<div class="card ent" style="--d:1;margin-top:auto"><p class="eti" style="margin:0 0 8px">' + esc(T('c_l')) + '</p>' + gc.svg + '</div>' +
        (M.ultimaAlta && M.ultimaAlta - M.inicio > DIA ? '<p class="sub ent" style="--d:1.6">🆕 ' + esc(T('c_ult', { f: fecha(M.ultimaAlta) })) + '</p>' : ''));
    }

    /* 3 · se corrió la voz (embudo) */
    var emb = [[T('v_inv'), M.n], M.enviados ? [T('v_wa'), M.enviados] : null, [T('v_ab'), M.abrieron], [T('v_re'), M.resp]].filter(Boolean);
    add(G.mar, flotantes(['📲', '👀', '💬'], 9) +
      '<p class="eti ent" style="--d:.2">📣 ' + esc(T('v_t')) + '</p>' +
      '<div class="embudo" style="margin-top:8px">' + emb.map(function (e, k) { return '<div class="e ent" style="--d:' + (.4 + k * .25) + '"><b data-w="' + pct(e[1], M.n) + '"></b><span>' + esc(e[0]) + '<em>' + cuenta(e[1]) + '</em></span></div>'; }).join('') + '</div>' +
      (M.vistas ? '<div class="card ent" style="--d:1.6;margin-top:auto;text-align:center"><div class="mid">' + cuenta(M.vistas) + '</div><p class="sub" style="margin-top:4px">👀 ' + esc(T('v_vis', { n: '' }).replace(/^\s+/, '')) + '</p></div>' : '') +
      (M.fan ? '<p class="chip ent" style="--d:2;align-self:center">' + esc(T('v_fan', { x: corto(M.fan.nombre), n: M.fan.vistas })) + '</p>' : ''));

    /* 4 · tasa de respuesta */
    add(G.sol, flotantes(['✅', '💌', '🎯'], 8) +
      '<p class="eti ent" style="--d:.2">' + esc(T('r_t')) + '</p>' +
      '<div class="ent" style="--d:.3;position:relative;margin:10px auto 0;width:min(100%,250px)">' + dona([{ v: M.si, c: '#2ecc71' }, { v: M.no, c: '#ff6b81' }, { v: M.pen, c: 'rgba(255,255,255,.35)' }], 250, 30,
        '<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><div class="big" style="font-size:64px">' + cuenta(M.tasa, '%') + '</div></div></div>') + '</div>' +
      '<p class="sub ent" style="--d:1;text-align:center">' + esc(T('r_s', { r: M.resp, n: M.n })) + '</p>' +
      '<div class="fila ent" style="--d:1.3;text-align:center;font-size:13px"><span>✅ ' + M.si + '</span><span>❌ ' + M.no + '</span><span>⏳ ' + M.pen + '</span></div>' +
      '<p class="chip ent" style="--d:1.8;align-self:center;margin-top:auto">' + esc(M.tasa >= 75 ? T('r_alta') : M.tasa >= 50 ? T('r_media') : T('r_baja')) + '</p>');

    /* 5 · sí 🎉 */
    if (M.si) add(G.bosque, flotantes(['🎉', '🥂', '💃', '🕺', '🎊'], 12) +
      '<p class="eti ent" style="--d:.2">🎉 ' + esc(T('s_t')) + '</p>' +
      '<div class="col" style="margin:auto 0;align-items:center;text-align:center">' +
      '<div class="big pop" style="--d:.4">' + cuenta(M.pasesSi) + '</div><p class="sub ent" style="--d:.8;font-size:18px">' + esc(T('s_pas')) + '</p>' +
      '<p class="chip ent" style="--d:1.1">💌 ' + cuenta(M.si) + ' ' + esc(T('s_inv')) + ' · ' + esc(T('s_pc', { p: pct(M.pasesSi, M.pases) + '%' })) + '</p></div>' +
      '<div class="ent" style="--d:1.4;display:flex;flex-wrap:wrap;gap:6px;justify-content:center">' + M.I.filter(function (i) { return i.asistencia === 'si'; }).slice(0, 18).map(function (i, k) {
        var ini = corto(i.nombre).split(/\s+/).filter(function (w) { return /^\p{L}/u.test(w) && !/^(y|and|&|sr|sra|srta|mr|mrs|ms)\.?$/i.test(w); }).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
        return '<span class="pop" style="--d:' + (1.5 + k * .07) + ';width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.25);font:700 13px system-ui">' + esc(ini || '♥') + '</span>';
      }).join('') + '</div>', { confeti: true });

    /* 6 · no, con lo positivo */
    if (M.no || M.parciales.length) add(G.lila, flotantes(['💛', '💛', '🌷'], 9) +
      '<p class="eti ent" style="--d:.2">' + esc(T('n_t')) + '</p>' +
      '<div class="fila" style="margin-top:6px"><div class="card ent" style="--d:.4;text-align:center"><div class="mid">' + cuenta(M.no) + '</div><p class="sub">' + esc(T('n_inv')) + '</p></div>' +
      '<div class="card ent" style="--d:.6;text-align:center"><div class="mid">' + cuenta(M.liberados) + '</div><p class="sub">🎟️ ' + esc(T('n_lib')) + '</p></div></div>' +
      '<div class="col" style="margin-top:auto">' +
      (M.liberados ? '<p class="card ent" style="--d:1;margin:0">' + esc(T('n_p1', { n: M.liberados })) + '</p>' : '') +
      (M.parciales.length ? '<p class="card ent" style="--d:1.3;margin:0">' + esc(T('n_p4', { n: M.parciales.length })) + '</p>' : '') +
      (M.noConMsg ? '<p class="card ent" style="--d:1.6;margin:0">' + esc(T('n_p3', { n: M.noConMsg })) + '</p>' : '') +
      (M.no ? '<p class="card ent" style="--d:1.9;margin:0">' + esc(T('n_p2')) + '</p>' : '') + '</div>');

    /* 7 · pendientes (accionable) */
    if (M.pen) add(G.oro, flotantes(['⏳', '🤔', '📭'], 8) +
      '<p class="eti ent" style="--d:.2">⏳ ' + esc(T('p_t')) + '</p>' +
      '<div class="big pop" style="--d:.4">' + cuenta(M.pen) + '</div><p class="sub ent" style="--d:.7">' + esc(T('p_s', { n: M.pen, p: M.pasesPen })) + '</p>' +
      '<div class="col" style="margin-top:14px">' +
      '<div class="card ent" style="--d:1"><div class="gr"><span class="nom">🤔 ' + esc(T('p_ind')) + '</span><span class="val">' + M.indecisos + '</span><div class="barra"><b data-w="' + pct(M.indecisos, M.pen) + '" style="background:#fff"></b></div>' +
      '<span class="nom">📭 ' + esc(T('p_na')) + '</span><span class="val">' + M.sinAbrir + '</span><div class="barra"><b data-w="' + pct(M.sinAbrir, M.pen) + '" style="background:#fff"></b></div>' +
      (M.enviados ? '<span class="nom">📲 ' + esc(T('p_sw')) + '</span><span class="val">' + M.penSinWa + '</span><div class="barra"><b data-w="' + pct(M.penSinWa, M.pen) + '" style="background:#fff"></b></div>' : '') + '</div></div></div>' +
      (M.limite && M.limite > M.ahora ? '<p class="chip ent" style="--d:1.4;align-self:flex-start">' + esc(T('p_cierre', { n: Math.ceil((M.limite - M.ahora) / DIA) })) + '</p>' : '') +
      (opts.ir ? '<button class="acc ent" style="--d:1.7;margin-top:auto" data-ir="pendiente">👉 ' + esc(T('p_ir')) + '</button>' : ''));

    /* 8 · línea de tiempo */
    if (M.serie.length >= 2 && (M.picoResp || M.picoVis)) {
      var lin = [{ k: 'vis', c: '#ffe066', n: T('t_vis') }, { k: 'resp', c: '#7CFFCB', n: T('t_resp') }];
      if (M.mensajes.length) lin.push({ k: 'msg', c: '#ff9ff3', n: T('t_msg') });
      var gt = grafico(M.serie, lin, 340, 210, false), pico = '';
      if (M.picoResp) { var ix = M.serie.indexOf(M.picoResp); pico = '<div class="pop" style="--d:2.4;position:absolute;left:' + (gt.X(ix) / 340 * 100) + '%;top:' + (gt.Y(M.picoResp.v.resp) / 210 * 100) + '%;transform:translate(-50%,-120%);font-size:22px">🔥</div>'; }
      add(G.noche, flotantes(['📈', '✨'], 6) +
        '<p class="eti ent" style="--d:.2">📈 ' + esc(T('t_t')) + '</p>' +
        '<div class="card ent" style="--d:.4;position:relative;padding:14px 12px">' + gt.svg + pico + '</div>' +
        '<div class="fila ent" style="--d:.8;flex-wrap:wrap;font-size:12.5px">' + lin.map(function (l) { return '<span style="flex:none;display:inline-flex;align-items:center;gap:6px"><i style="width:12px;height:4px;border-radius:2px;background:' + l.c + '"></i>' + esc(l.n) + '</span>'; }).join('') + '</div>' +
        '<div class="col" style="margin-top:auto">' +
        (M.picoResp && M.picoResp.v.resp ? '<p class="card ent" style="--d:1.6;margin:0">' + esc(T('t_pico', { f: fecha(M.picoResp.d), n: M.picoResp.v.resp })) + '</p>' : '') +
        (M.picoVis && M.picoVis.v.vis ? '<p class="card ent" style="--d:1.9;margin:0">' + esc(T('t_pv', { f: fecha(M.picoVis.d), n: M.picoVis.v.vis })) + '</p>' : '') + '</div>', { dur: 9 });
    }

    /* 9 · ritmo */
    if (M.respInv >= 3) {
      var hmax = Math.max.apply(null, M.horas) || 1, banda = M.horaPico < 6 ? 0 : M.horaPico < 9 ? 1 : M.horaPico < 12 ? 2 : M.horaPico < 15 ? 3 : M.horaPico < 19 ? 4 : 5;
      var hh = function (h) { return new Date(2000, 0, 1, h).toLocaleTimeString(L.loc, { hour: 'numeric' }); };
      add(G.vino, flotantes(['🕐', '⚡', '🦉'], 7) +
        '<p class="eti ent" style="--d:.2">🎵 ' + esc(T('h_t')) + '</p>' +
        '<div class="card ent" style="--d:.4"><p class="sub" style="opacity:.85;font-size:13px">' + esc(T('h_hora')) + '</p><div class="mid" style="margin:4px 0 2px">' + esc(hh(M.horaPico)) + '</div><p class="sub" style="font-weight:700">' + esc(L.h_k[banda]) + '</p>' +
        '<div style="display:flex;align-items:flex-end;gap:2px;height:54px;margin-top:10px">' + M.horas.map(function (v, h) { return '<i style="flex:1;border-radius:3px 3px 0 0;background:' + (h === M.horaPico ? '#fff' : 'rgba(255,255,255,.4)') + ';height:0;transition:height 1s cubic-bezier(.2,.8,.2,1) ' + (.6 + h * .03) + 's" data-h="' + Math.max(4, v / hmax * 100) + '"></i>'; }).join('') + '</div></div>' +
        '<div class="fila">' + (M.diaPico >= 0 ? '<div class="card ent" style="--d:.9"><p class="sub" style="opacity:.85;font-size:12.5px">' + esc(T('h_dia')) + '</p><div style="font:800 22px/1.1 system-ui;margin-top:4px;text-transform:capitalize">' + esc(L.semana[M.diaPico]) + '</div></div>' : '') +
        (M.mediana ? '<div class="card ent" style="--d:1.1"><p class="sub" style="opacity:.85;font-size:12.5px">' + esc(T('h_vel')) + '</p><div style="font:800 22px/1.1 system-ui;margin-top:4px">' + esc(tiempoTxt(M.mediana)) + '</div>' + (M.mismoDia != null ? '<p class="sub" style="font-size:11.5px;opacity:.85;margin-top:4px">' + esc(T('h_mismo', { p: M.mismoDia + '%' })) + '</p>' : '') + '</div>' : '') + '</div>' +
        '<div class="col" style="margin-top:auto">' + (M.rapido ? '<p class="chip ent" style="--d:1.5">' + esc(T('h_rap', { t: tiempoTxt(M.rapido) })) + '</p>' : '') +
        (M.primeros.length ? '<p class="chip ent" style="--d:1.8">' + esc(T('h_pri', { x: lista(M.primeros.map(function (i) { return corto(i.nombre); })) })) + '</p>' : '') + '</div>', { dur: 9 });
    }

    /* 10 · grupos */
    if (M.grupos.length >= 2) {
      var gmax = Math.max.apply(null, M.grupos.map(function (g) { return g.asig; })) || 1;
      add(G.cielo, flotantes(['👨‍👩‍👧', '🎓', '💼', '🏖️'], 7) +
        '<p class="eti ent" style="--d:.2">👥 ' + esc(T('g_t')) + '</p><p class="sub ent" style="--d:.3;font-size:12.5px;opacity:.85">' + esc(T('g_s')) + '</p>' +
        '<div class="card ent" style="--d:.5;padding:12px 14px"><div class="gr">' + M.grupos.slice(0, 9).map(function (g, k) {
          return '<span class="nom">' + esc(g.nombre) + '</span><span class="val"><b>' + g.conf + '</b>/' + g.asig + ' · ' + g.tasa + '%</span>' +
            '<div class="barra" style="background:rgba(255,255,255,.18)"><b data-w="' + (g.asig / gmax * 100) + '" style="background:rgba(255,255,255,.35);transition-delay:' + (.4 + k * .1) + 's"></b><b data-w="' + (g.conf / gmax * 100) + '" style="background:#fff;transition-delay:' + (.7 + k * .1) + 's"></b></div>';
        }).join('') + '</div></div>' +
        '<div class="col" style="margin-top:auto">' + (M.grupoTop ? '<p class="chip ent" style="--d:1.6">' + esc(T('g_top', { x: M.grupoTop.nombre, p: M.grupoTop.tasa + '%' })) + '</p>' : '') +
        (M.grupoBajo && M.grupoBajo.tasa < 100 ? '<p class="chip ent" style="--d:1.9">' + esc(T('g_bajo', { x: M.grupoBajo.nombre })) + '</p>' : '') + '</div>', { dur: 9 });
    }

    /* 11 · países e idiomas */
    if (M.paises.length >= 2 || M.idiomas.length >= 2) add(G.mar, flotantes(['✈️', '🌎', '💼'], 8) +
      '<p class="eti ent" style="--d:.2">🌎 ' + esc(T('l_t')) + '</p>' +
      (M.paises.length >= 2 ? '<div class="mid ent" style="--d:.4">' + esc(T('l_pais', { n: M.paises.length })) + '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">' + M.paises.slice(0, 12).map(function (p, k) { return '<span class="chip pop" style="--d:' + (.6 + k * .12) + '"><span style="font-size:20px">' + bandera(p.iso) + '</span>' + esc(p.nombre) + ' · <b>' + p.n + '</b></span>'; }).join('') + '</div>' : '') +
      (M.idiomas.length >= 2 ? '<div class="card ent" style="--d:1.4;margin-top:auto"><p class="eti" style="margin:0 0 8px">🗣️ ' + esc(T('l_idi')) + '</p><div class="gr">' + M.idiomas.map(function (g) {
        return '<span class="nom">' + esc(g.nombre) + '</span><span class="val">' + g.n + ' · ' + g.tasa + '%</span><div class="barra"><b data-w="' + pct(g.n, M.n) + '" style="background:#fff"></b></div>'; }).join('') + '</div></div>' : ''));

    /* 12 · preguntas del formulario */
    if (M.preguntas.length) {
      var col = ['#fff', '#ffe066', '#7CFFCB', '#ff9ff3', '#74b9ff', '#fab1a0'];
      add(G.fuego, flotantes(['🍽️', '🎶', '📝'], 7) + '<p class="eti ent" style="--d:.2">📝 ' + esc(T('q_t')) + '</p>' +
        M.preguntas.map(function (q, j) { return '<div class="card ent" style="--d:' + (.4 + j * .4) + '"><p style="margin:0 0 8px;font-weight:700">' + esc(q.etiqueta) + '</p><div class="gr">' + q.op.slice(0, 5).map(function (o, k) {
          return '<span class="nom">' + esc(o.k) + '</span><span class="val">' + o.n + ' · ' + pct(o.n, q.total) + '%</span><div class="barra"><b data-w="' + pct(o.n, q.total) + '" style="background:' + col[k % col.length] + '"></b></div>'; }).join('') + '</div></div>'; }).join(''));
    }

    /* 13 · nube de palabras en forma de corazón */
    if (M.mensajes.length >= 3 && M.palabras.length >= 3) {
      add(G.durazno, '<p class="eti ent" style="--d:.2;color:#7a2440">💗 ' + esc(T('w_t')) + '</p><p class="sub ent" style="--d:.3;color:#7a2440">' + esc(T('w_s', { n: M.mensajes.length })) + '</p>' +
        '<div class="nube" style="container-type:inline-size">' + nubeCorazon(M.palabras, 340, 312, ['#c2185b', '#e91e63', '#ad1457', '#f06292', '#880e4f', '#ff4081', '#d81b60']) + '</div>' +
        (M.emoji ? '<p class="chip ent" style="--d:2.6;align-self:center;margin-top:auto;background:rgba(122,36,64,.18);color:#7a2440">' + esc(T('w_emo', { e: M.emoji })) + '</p>' : ''), { dur: 10 });
    }

    /* 14 · collage: TODOS los mensajes, del más antiguo al más reciente, uno tras otro (se apilan como notas sobre una mesa) */
    if (M.mensajes.length >= 1) {
      var ms = M.mensajes.slice().sort(function (a, b) { return (a.cuando || 0) - (b.cuando || 0); }), paso = ms.length > 14 ? .9 : 1.4, col = [4, 34, 16, 30, 2, 36, 20];
      if (opts.videoCorto) { ms = ms.slice(-12); paso = .7; }                // video corto: los 12 más recientes
      add(G.rosa, flotantes(['\uD83D\uDC8C', '\uD83D\uDC9B', '✨'], 8) +
        '<p class="eti ent" style="--d:.2">\uD83D\uDC8C ' + esc(T('m_t')) + '</p><p class="sub ent" style="--d:.3">' + esc(T('m_s', { n: ms.length })) + '</p>' +
        '<div class="coll">' + ms.map(function (m, k) {
          var t = m.t.length > 240 ? m.t.slice(0, 237) + '…' : m.t, top = (k * 23) % 72, rot = ((k * 37) % 11) - 5;
          return '<div class="msg pop" style="left:' + col[k % col.length] + '%;top:' + top + '%;--r:' + rot + 'deg;--d:' + (.6 + k * paso).toFixed(2) +
            ';z-index:' + (k + 1) + (t.length > 140 ? ';font-size:12.5px' : '') + '">“' + esc(t) + '”<b>— ' + esc(corto(m.de)) + '</b></div>';
        }).join('') + '</div>', { dur: Math.round(3 + ms.length * paso + 3) });
    }

    /* 15 · curiosidades */
    var cur = [[M.cambios, T('x_cam'), '🔄'], [M.autoRegistro, T('x_reg'), '🙋'], [M.sinContestar, T('x_sin'), '💬'], [M.conMesa, T('x_mes'), iconoPlano(30)], [M.conAcomp, T('x_acomp'), '👯'], [M.ingresos, T('x_ing'), '🚪']].filter(function (x) { return x[0] > 0; });
    if (cur.length >= 2) add(G.uva, flotantes(['🤓', '💡', '✨'], 7) + '<p class="eti ent" style="--d:.2">💡 ' + esc(T('x_t')) + '</p>' +
      '<div class="col" style="margin-top:8px">' + cur.map(function (x, k) { return '<div class="card ent" style="--d:' + (.4 + k * .3) + ';display:flex;align-items:center;gap:14px"><span style="font-size:30px">' + x[2] + '</span><div><div class="mid" style="font-size:34px">' + cuenta(x[0]) + '</div><p class="sub" style="margin-top:2px">' + esc(x[1]) + '</p></div></div>'; }).join('') + '</div>');

    /* 16 · cuenta regresiva */
    c = cd();
    add(G.vino, flotantes(['💍', '⏳', '🥂', '💐'], 12) +
      '<div class="col" style="margin:auto 0;text-align:center;align-items:center;gap:16px">' +
      '<p class="eti ent" style="--d:.2">⏳ ' + esc(T('f_t')) + '</p>' +
      (c ? (c.ms > 0 ? '<div class="big pop" style="--d:.4">' + cuenta(c.d) + '</div><p class="sub ent" style="--d:.7;font-size:18px">' + esc(c.d === 1 ? T('dia') : T('dias')) + ' ' + esc(L === TX.en ? '' : T('f_s')) + '</p>' +
        '<div class="reloj ent" style="--d:1" data-reloj="' + M.evento.getTime() + '"><div><b>0</b><small>' + esc(L === TX.en ? 'days' : 'días') + '</small></div><div><b>0</b><small>' + esc(T('horas')) + '</small></div><div><b>0</b><small>min</small></div><div><b>0</b><small>' + esc(L === TX.en ? 'sec' : 'seg') + '</small></div></div>'
        : '<div class="ttl pop" style="--d:.4">' + esc(c.ms > -DIA ? T('esHoy') : T('yaFue')) + '</div>')
        : '<p class="sub ent" style="--d:.5">' + esc(T('f_sin')) + '</p>') +
      (M.evento ? '<p class="chip ent" style="--d:1.4">📅 ' + esc(fecha(M.evento, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + '</p>' : '') + '</div>', { dur: 7 });

    /* 16b · así fue la llegada (después del evento, si la recepción registró ingresos) */
    if (!M.enVivo && M.ingresos) add(G.vino, laminaVivo(M), { dur: 9 });

    /* 17 · resumen */
    add(G.rosa, flotantes(['💛', '✨', '💍', '💛'], 14) +
      '<p class="eti ent" style="--d:.2">✨ ' + esc(T('z_t')) + '</p><h2 class="ttl ent" style="--d:.3">' + esc(M.novios) + '</h2>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">' +
      [[M.n, T('v_inv'), '💌'], [M.tasa + '%', T('r_t'), '🎯'], [M.pasesSi, T('s_pas'), '🎉'], [M.pen, T('p_t'), '⏳'], [M.liberados, T('n_lib'), '🎟️'], [M.mensajes.length, T('t_msg'), '💬']].map(function (x, k) {
        return '<div class="card pop" style="--d:' + (.5 + k * .15) + ';text-align:center"><div style="font-size:22px">' + x[2] + '</div><div class="mid" style="font-size:32px">' + esc(String(x[0])) + '</div><p class="sub" style="font-size:12px;opacity:.9">' + esc(x[1]) + '</p></div>'; }).join('') + '</div>' +
      '<p class="sub ent" style="--d:1.6;text-align:center;margin-top:auto">' + esc(T('z_g')) + '</p>' +
      '<div class="fila ent" style="--d:1.8"><button class="acc sec" data-repetir>↺ ' + esc(T('z_rep')) + '</button><button class="acc" data-cerrar>' + esc(T('z_cerrar')) + '</button></div>', { dur: 0, confeti: true });
    return Ls;
  }

  /* ================================================================ lámina «el gran día, en vivo» (v1.3)
     Muestra los ingresos que registra la recepción. Con opts.fuente (función que devuelve la lista actual, el panel la mantiene al día
     por Realtime) se refresca cada 5 s sin volver a animar la lámina; el día del evento se queda fija (dur 0) como tablero. */
  var hora = function (d) { return d.toLocaleTimeString(L.loc, { hour: '2-digit', minute: '2-digit' }); };
  function vivoAnillo(M) {
    var p = M.ingresos, y = Math.max(1, M.pasesSi), r = 92, C = 2 * Math.PI * r, l = Math.min(1, p / y) * C;
    return '<svg viewBox="0 0 220 220" width="200" height="200" style="display:block;margin:0 auto"><circle cx="110" cy="110" r="' + r + '" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="20"/>' +
      '<circle data-vk="anillo" cx="110" cy="110" r="' + r + '" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" transform="rotate(-90 110 110)" stroke-dasharray="' + l.toFixed(1) + ' ' + (C - l).toFixed(1) + '" style="transition:stroke-dasharray 1.2s cubic-bezier(.2,.8,.2,1)"/>' +
      '<text x="110" y="112" text-anchor="middle" font-size="54" font-weight="800" fill="#fff" data-vk="n">' + num(p) + '</text><text x="110" y="142" text-anchor="middle" font-size="14" fill="rgba(255,255,255,.85)" data-vk="pc">' + pct(p, y) + '%</text></svg>';
  }
  function vivoBarras(M) {
    if (M.tramos.length < 2) return '';
    var max = Math.max.apply(null, M.tramos.map(function (x) { return x.n; }).concat([1]));
    return '<div style="display:flex;align-items:flex-end;gap:3px;height:70px">' + M.tramos.map(function (x) { return '<i title="' + esc(hora(x.t)) + ' · ' + x.n + '" style="flex:1;min-width:3px;border-radius:4px 4px 0 0;background:' + (x === M.tramoPico ? '#ffe08a' : 'rgba(255,255,255,.75)') + ';height:' + Math.max(4, x.n / max * 100) + '%"></i>'; }).join('') + '</div>' +
      '<div style="display:flex;justify-content:space-between;font-size:11px;opacity:.75;margin-top:4px"><span>' + esc(hora(M.tramos[0].t)) + '</span><span>' + esc(hora(M.tramos[M.tramos.length - 1].t)) + '</span></div>';
  }
  function vivoUltimos(M) {
    return M.llegadas.slice(-4).reverse().map(function (x) { return '<div style="display:flex;justify-content:space-between;gap:10px;font-size:13.5px;padding:3px 0"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(corto(x.i.nombre)) + (x.i.mesa ? ' · ' + iconoPlano(14) + ' ' + esc(x.i.mesa) : '') + '</span><b style="font-variant-numeric:tabular-nums">' + esc(hora(x.t)) + '</b></div>'; }).join('');
  }
  function laminaVivo(M) {
    return flotantes(['🥂', '💃', '🕺', '✨', '🎶'], 10) +
      '<p class="eti ent" style="--d:.1">' + (M.enVivo ? '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#ff3b5c;margin-right:6px;animation:late 1.2s infinite"></span>' + esc(T('vivo_eti')) : '🚪 ' + esc(T('vivo_post'))) + '</p>' +
      '<h2 class="ttl ent" style="--d:.25">' + esc(M.enVivo ? T('vivo_t') : T('vivo_post')) + '</h2>' +
      '<div class="pop" style="--d:.45">' + vivoAnillo(M) + '</div>' +
      '<p class="sub ent" style="--d:.7;text-align:center"><b>' + esc(T('vivo_s')) + '</b> · <span data-vk="de">' + esc(T('vivo_de', { n: num(M.pasesSi) })) + '</span></p>' +
      '<div class="fila ent" style="--d:.9;justify-content:center;flex-wrap:wrap"><span class="chip" data-vk="fal">⏳ ' + esc(T('vivo_fal', { n: num(M.porLlegar) })) + '</span><span class="chip" data-vk="fin">' + esc(T('vivo_fin', { n: num(M.ingCompletas) })) + '</span></div>' +
      '<div class="card ent" style="--d:1.1"><p class="eti" style="margin:0 0 8px">' + esc(T('vivo_ritmo')) + '</p><div data-vk="barras">' + vivoBarras(M) + '</div>' +
      '<p class="sub" data-vk="pico" style="font-size:12.5px;margin-top:6px">' + (M.tramoPico && M.tramoPico.n ? esc(T('vivo_pico', { h: hora(M.tramoPico.t), n: M.tramoPico.n })) : '') + '</p></div>' +
      '<div class="card ent" style="--d:1.3"><p class="eti" style="margin:0 0 6px">' + esc(T('vivo_ult')) + '</p><div data-vk="ult">' + vivoUltimos(M) + '</div></div>' +
      (M.enVivo ? '<p class="hint" style="animation-delay:1s">' + esc(T('vivo_act')) + ' →</p>' : '');
  }
  function actualizarVivo(sec, M) {
    var q = function (k) { return sec.querySelector('[data-vk="' + k + '"]'); }, r = 92, C = 2 * Math.PI * r, l = Math.min(1, M.ingresos / Math.max(1, M.pasesSi)) * C;
    if (!q('n')) return;
    q('n').textContent = num(M.ingresos); q('pc').textContent = pct(M.ingresos, Math.max(1, M.pasesSi)) + '%';
    q('anillo').setAttribute('stroke-dasharray', l.toFixed(1) + ' ' + (C - l).toFixed(1));
    q('de').textContent = T('vivo_de', { n: num(M.pasesSi) }); q('fal').textContent = '⏳ ' + T('vivo_fal', { n: num(M.porLlegar) }); q('fin').textContent = T('vivo_fin', { n: num(M.ingCompletas) });
    q('barras').innerHTML = vivoBarras(M); q('ult').innerHTML = vivoUltimos(M);
    q('pico').textContent = M.tramoPico && M.tramoPico.n ? T('vivo_pico', { h: hora(M.tramoPico.t), n: M.tramoPico.n }) : '';
  }

  /* ================================================================ música (v1.3 · catálogo v1.3.1)
     Elección del evento en proyectos.tarjeta.historia.musica (Panel › Configuración › General):
       'auto' (por defecto) → /<evento>/assets/musica.mp3 → PYD.MUSICA_HISTORIA → pista «defecto» de v1/musica/catalogo.json → caja musical
       '<id>' de una pista del catálogo → esa pista (si no carga: lo mismo que 'auto') · 'caja' → la caja musical generada · 'ninguna' → sin música
     Todo pasa por un GainNode que también alimenta un MediaStreamDestination: así el video se graba con la misma música.
     Encendida/apagada se recuerda en localStorage. PYD_HISTORIA.catalogo() devuelve el catálogo (lo usa el panel). */
  var catalogoMusica = null;
  function catalogo() {
    var P = window.PYD || {};
    if (!catalogoMusica) catalogoMusica = (P.ruta ? fetch(P.ruta('musica') + 'catalogo.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : { pistas: [] }; }) : Promise.resolve({ pistas: [] }))
      .then(function (j) { return (j.pistas || []).filter(function (x) { return x && x.id && x.archivo; }).map(function (x) { return Object.assign({ url: P.ruta('musica') + x.archivo }, x); }); })
      .catch(function () { return []; });
    return catalogoMusica;
  }
  function cajaMusical(ctx, out) {
    var negra = 60 / 72, prog = [[48, 55, 60, 64, 67], [43, 50, 55, 59, 62], [45, 52, 57, 60, 64], [41, 48, 53, 57, 60]];   // Do · Sol · Lam · Fa
    var penta = [72, 74, 76, 79, 81, 84], vivo = true, siguiente = ctx.currentTime + .15, compas = 0;
    var rev = ctx.createConvolver(), seco = ctx.createGain(), mojado = ctx.createGain(), largo = 2.6 * ctx.sampleRate, imp = ctx.createBuffer(2, largo, ctx.sampleRate);
    for (var c = 0; c < 2; c++) { var d = imp.getChannelData(c); for (var k = 0; k < largo; k++) d[k] = (Math.random() * 2 - 1) * Math.pow(1 - k / largo, 2.4); }
    rev.buffer = imp; seco.gain.value = .75; mojado.gain.value = .38; seco.connect(out); rev.connect(mojado); mojado.connect(out);
    var nota = function (t, midi, dur, vol, tipo) {
      var f = 440 * Math.pow(2, (midi - 69) / 12), o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
      o.type = tipo || 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2.01; g2.gain.value = .25;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(seco); g.connect(rev); o.start(t); o2.start(t); o.stop(t + dur + .05); o2.stop(t + dur + .05);
    };
    function programar() {
      if (!vivo) return;
      while (siguiente < ctx.currentTime + .6) {
        var ch = prog[compas % 4], t = siguiente;
        nota(t, ch[0] - 12, negra * 4.2, .16, 'sine');                                                   // bajo
        var arp = [ch[2], ch[3], ch[4], ch[3] + 12, ch[4] + 12, ch[3] + 12, ch[4], ch[3]];
        arp.forEach(function (m, j) { nota(t + j * negra / 2, m + 12, negra * 2.2, .055 + (j === 0 ? .03 : 0), 'triangle'); });
        if (compas % 2 === 1 || Math.random() < .5) { var mel = penta.filter(function (m) { return ch.some(function (x) { return (m - x) % 12 === 0; }) || Math.random() < .3; }); nota(t + negra * (Math.random() < .5 ? 2 : 2.5), mel[Math.floor(Math.random() * mel.length)] || 76, negra * 2.5, .07, 'sine'); }
        siguiente += negra * 4; compas++;
      }
    }
    var id = setInterval(programar, 120); programar();
    return { detener: function () { vivo = false; clearInterval(id); try { seco.disconnect(); mojado.disconnect(); } catch (e) {} } };
  }
  function crearMusica(opts) {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ctx, master, dest = null, el = null, sint = null, encendida = localStorage.getItem('pyd.historia.musica') !== '0', origen = '';
    try { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination); if (ctx.createMediaStreamDestination) { dest = ctx.createMediaStreamDestination(); master.connect(dest); } } catch (e) { return null; }
    var P = window.PYD || {}, slug = (opts.proyecto || {}).slug || P.slug || '', modo = (((opts.proyecto || {}).tarjeta || {}).historia || {}).musica || 'auto';
    var cand = [], credito = '';
    function probar(k) {
      if (k >= cand.length) { sint = cajaMusical(ctx, master); origen = 'sintetizada'; credito = ''; return Promise.resolve(); }
      return new Promise(function (ok) {
        var a = new Audio(), fin = function (bien) { clearTimeout(t); a.oncanplay = a.onerror = null; ok(bien); }, t = setTimeout(function () { fin(false); }, 4500);
        a.preload = 'auto'; a.loop = true; a.oncanplay = function () { fin(true); }; a.onerror = function () { fin(false); }; a.src = cand[k].url;
        el = a;
      }).then(function (bien) {
        if (!bien) { el = null; return probar(k + 1); }
        try { ctx.createMediaElementSource(el).connect(master); } catch (e) { el.volume = .7; }
        origen = cand[k].origen; credito = cand[k].credito || '';
        return el.play().catch(function () {});
      });
    }
    if (modo === 'caja') modo = 'auto';                                // v1.3.2: «Caja musical» ya no se elige en Configuración (queda solo como último respaldo sin red)
    var lista = catalogo().then(function (cat) {
      var pista = function (x) { return x ? { url: x.url, credito: x.credito, origen: 'catalogo' } : null; };
      var elegida = pista(cat.filter(function (x) { return x.id === modo; })[0]), defecto = pista(cat.filter(function (x) { return x.defecto; })[0] || cat[0]);
      cand = [opts.musica ? { url: opts.musica, origen: 'opcion' } : null, elegida,
        slug && P.SITIO ? { url: P.SITIO + slug + '/assets/musica.mp3', origen: 'evento' } : null,
        P.MUSICA_HISTORIA ? { url: P.MUSICA_HISTORIA, origen: 'motor' } : null, defecto].filter(Boolean);
      return probar(0);
    });
    function volumen(v, s) { try { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(master.gain.value, ctx.currentTime); master.gain.linearRampToValueAtTime(v, ctx.currentTime + (s || 1.2)); } catch (e) {} }
    function activar(si) {
      encendida = si; localStorage.setItem('pyd.historia.musica', si ? '1' : '0');
      if (ctx.state === 'suspended') ctx.resume();
      volumen(si ? .8 : 0, si ? 1.5 : .4);
    }
    lista.then(function () { if (encendida) activar(true); });
    return {
      activar: activar, encendida: function () { return encendida; }, origen: function () { return origen; }, credito: function () { return credito; }, lista: lista,
      despertar: function () { if (ctx.state === 'suspended') ctx.resume(); },
      pista: function () { return dest && dest.stream.getAudioTracks()[0]; },
      detener: function () { volumen(0, .5); setTimeout(function () { if (sint) sint.detener(); if (el) { el.pause(); el.src = ''; } try { ctx.close(); } catch (e) {} }, 600); }
    };
  }

  /* ================================================================ video (v1.3)
     La historia está hecha de HTML/SVG animado, que no se puede «filmar» directamente. El video se dibuja aparte, en un lienzo vertical
     de 720 × 1280 con las mismas cifras (M) y paleta, y se graba en tiempo real con MediaRecorder (+ la pista de la música).
     MP4 si el navegador lo permite (Safari, Chrome reciente); si no, WebM. Se comparte (navigator.share) o se descarga. */
  var VG = { rosa: ['#ff5f6d', '#ffc371', '#ff7eb3'], uva: ['#7f53ac', '#647dee', '#c471f5'], mar: ['#0f9b8e', '#00c6ff', '#3a7bd5'], sol: ['#f7971e', '#ffd200', '#ff6a88'],
    bosque: ['#11998e', '#38ef7d', '#0bab64'], vino: ['#8e2de2', '#e94057', '#f27121'], noche: ['#232526', '#414345', '#6a3093'], cielo: ['#4facfe', '#00f2fe', '#43e97b'], oro: ['#c79081', '#dfa579', '#f6d365'], lila: ['#a18cd1', '#fbc2eb', '#8ec5fc'] };
  var EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  /* v1.3.3 · Peso del video. Antes: 5 Mbps a 30 fps → ~3 min ≈ 110–120 MB (difícil de compartir; WhatsApp igual lo recomprime).
     Se mantiene 720 × 1280 (la resolución de las historias de Instagram/WhatsApp: el texto no se reescala) y se ajusta el caudal al
     contenido (degradados, texto y animaciones suaves, que comprimen muy bien): 25 fps y ~1,8 Mbps con VP9 o ~2,5 Mbps con H.264/VP8
     (menos eficientes) + audio 128 kbps → ~3 min ≈ 40–58 MB; el corto (~1 min) ≈ 14–19 MB. Al terminar se muestra el peso real. */
  var VIDEO_FPS = 25;
  function kbpsVideo(tipo) { return /vp9|av01/i.test(tipo || '') ? 1800 : 2500; }
  function tipoVideo() {
    if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return null;
    var c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (var k = 0; k < c.length; k++) if (MediaRecorder.isTypeSupported(c[k])) return c[k];
    return '';
  }
  function escenas(M) {
    var E = [], W = 720, H = 1280, fec = function (d, o) { return d.toLocaleDateString(L.loc, o || { day: 'numeric', month: 'long' }); };
    var ease = function (p) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, p)), 3); };
    var ent = function (t, d) { return ease((t - (d || 0)) / .7); };
    function txt(c, s, x, y, f, color, al, a) { c.save(); c.globalAlpha = a == null ? 1 : a; c.font = f; c.fillStyle = color || '#fff'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); c.restore(); }
    function par(c, s, x, y, maxW, lh, f, a, color) {
      c.save(); c.font = f; var w = String(s).split(/\s+/), l = '', ls = [];
      w.forEach(function (p) { var t = l ? l + ' ' + p : p; if (c.measureText(t).width > maxW && l) { ls.push(l); l = p; } else l = t; }); if (l) ls.push(l);
      ls.forEach(function (x0, k) { txt(c, x0, x, y + (k - (ls.length - 1) / 2) * lh, f, color, 'center', a); }); c.restore(); return ls.length;
    }
    function eti(c, s, y, a) { txt(c, String(s).toUpperCase(), W / 2, y, '800 26px system-ui,sans-serif', 'rgba(255,255,255,.88)', 'center', a); }
    function tit(c, s, y, a, tam) { par(c, s, W / 2, y, W - 110, (tam || 64) * 1.08, 'italic 700 ' + (tam || 64) + 'px Georgia,serif', a); }
    function grande(c, n, y, a, suf, tam) { txt(c, num(Math.round(n)) + (suf || ''), W / 2, y, '800 ' + (tam || 170) + 'px system-ui,sans-serif', '#fff', 'center', a); }
    function tarjeta(c, x, y, w, h, a) { c.save(); c.globalAlpha = .2 * (a == null ? 1 : a); c.fillStyle = '#fff'; if (c.roundRect) { c.beginPath(); c.roundRect(x, y, w, h, 28); c.fill(); } else c.fillRect(x, y, w, h); c.restore(); }
    function barra(c, x, y, w, h, p, a) { tarjeta(c, x, y, w, h, a); c.save(); c.globalAlpha = .55 * (a == null ? 1 : a); c.fillStyle = '#fff'; if (c.roundRect) { c.beginPath(); c.roundRect(x, y, Math.max(h, w * p), h, 24); c.fill(); } else c.fillRect(x, y, w * p, h); c.restore(); }
    function emo(c, s, x, y, tam, a) { txt(c, s, x, y, tam + 'px ' + EMO, '#fff', 'center', a); }
    function plano(c, x, y, tam, a) {                                  // v1.3.2: icono del Gestor de Mesas dibujado (mismo trazo que PYD.ICONO_PLANO)
      var k = tam / 24; c.save(); c.globalAlpha = a == null ? 1 : a; c.translate(x - 12 * k, y - 12 * k); c.scale(k, k); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 1.6; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); if (c.roundRect) c.roundRect(2.5, 2.5, 19, 19, 2.6); else c.rect(2.5, 2.5, 19, 19); c.stroke();
      c.beginPath(); c.arc(9, 9, 2.5, 0, 7); c.stroke(); c.beginPath(); c.rect(14, 14.4, 5.4, 4); c.stroke();
      [[9, 4.9, 1], [13.1, 9, 1], [9, 13.1, 1], [4.9, 9, 1], [15.2, 12.6, .9], [18.2, 12.6, .9]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, 7); c.fill(); });
      c.setLineDash([1.2, 1.9]); c.beginPath(); c.moveTo(5, 17.6); c.lineTo(10.5, 17.6); c.stroke(); c.restore();
    }
    var add = function (pal, dur, draw) { E.push({ pal: pal, dur: dur, draw: draw }); };

    add(VG.rosa, 4.5, function (c, t) {
      emo(c, '💍', W / 2, 360 - 20 * Math.sin(t * 3), 130, ent(t, .1)); eti(c, T('titulo'), 520, ent(t, .4)); tit(c, M.novios, 630, ent(t, .6), 78);
      if (M.evento || M.fechaTexto) txt(c, '📅 ' + (M.evento ? fec(M.evento, { day: 'numeric', month: 'long', year: 'numeric' }) : M.fechaTexto), W / 2, 790, '600 32px system-ui,' + EMO, '#fff', 'center', ent(t, 1));
    });
    if (M.inicio) add(VG.uva, 4.5, function (c, t) {
      eti(c, T('c_t'), 330, ent(t, .1)); tit(c, fec(M.inicio, { day: 'numeric', month: 'long', year: 'numeric' }), 420, ent(t, .3), 56);
      grande(c, M.n * ent(t, .6), 640, ent(t, .6)); txt(c, T('v_inv'), W / 2, 760, '600 36px system-ui', '#fff', 'center', ent(t, .8));
      txt(c, num(M.pases) + ' ' + (L === TX.en ? 'seats' : 'pases'), W / 2, 820, '400 30px system-ui', 'rgba(255,255,255,.85)', 'center', ent(t, 1));
    });
    var emb = [[T('v_inv'), M.n], M.enviados ? [T('v_wa'), M.enviados] : null, [T('v_ab'), M.abrieron], [T('v_re'), M.resp]].filter(Boolean);
    add(VG.mar, 5, function (c, t) {
      eti(c, '📣 ' + T('v_t'), 300, ent(t, .1));
      emb.forEach(function (e, k) { var y = 420 + k * 140, a = ent(t, .3 + k * .25); barra(c, 70, y, W - 140, 100, (e[1] / Math.max(1, M.n)) * ease((t - .3 - k * .25) / 1.2), a);
        txt(c, e[0], 105, y + 50, '600 30px system-ui', '#fff', 'left', a); txt(c, num(e[1]), W - 105, y + 50, '800 44px system-ui', '#fff', 'right', a); });
    });
    add(VG.sol, 4.5, function (c, t) {
      eti(c, '🎯 ' + T('r_t'), 300, ent(t, .1));
      var p = ease((t - .3) / 1.6) * M.tasa / 100; c.save(); c.lineWidth = 46; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(W / 2, 600, 200, 0, 7); c.stroke();
      c.strokeStyle = '#fff'; c.beginPath(); c.arc(W / 2, 600, 200, -Math.PI / 2, -Math.PI / 2 + p * 2 * Math.PI); c.stroke(); c.restore();
      txt(c, Math.round(p * 100) + '%', W / 2, 600, '800 120px system-ui', '#fff');
      par(c, T('r_s', { r: num(M.resp), n: num(M.n) }).replace(/<[^>]+>/g, ''), W / 2, 900, W - 140, 44, '500 34px system-ui', ent(t, 1));
    });
    if (M.si) add(VG.bosque, 5, function (c, t) {
      emo(c, '🎉', W / 2, 300, 110, ent(t, .1)); eti(c, T('s_t'), 420, ent(t, .3)); grande(c, M.pasesSi * ent(t, .5), 600, ent(t, .5), '', 190);
      par(c, T('s_pas'), W / 2, 760, W - 140, 46, '600 38px system-ui', ent(t, .8)); txt(c, M.si + ' ' + T('s_inv'), W / 2, 850, '400 30px system-ui', 'rgba(255,255,255,.85)', 'center', ent(t, 1));
      for (var k = 0; k < 70; k++) { var tt = t - .5 - (k % 10) * .05; if (tt < 0) continue; c.save(); c.fillStyle = ['#ffd166', '#ef476f', '#fff', '#06d6a0', '#118ab2'][k % 5]; c.translate(W / 2 + Math.sin(k * 7.3) * 300 * Math.min(1, tt), 250 + tt * tt * 260 + (k % 7) * 30 - Math.min(tt, .6) * 400 * Math.abs(Math.cos(k))); c.rotate(tt * 4 + k); c.fillRect(-9, -5, 18, 10); c.restore(); }
    });
    if (M.no) add(VG.lila, 4.5, function (c, t) {
      eti(c, '💛 ' + T('n_t'), 320, ent(t, .1)); grande(c, M.no * ent(t, .3), 500, ent(t, .3), '', 150); txt(c, T('n_inv'), W / 2, 610, '600 34px system-ui', '#fff', 'center', ent(t, .5));
      tarjeta(c, 90, 700, W - 180, 170, ent(t, .8)); txt(c, '🎟️ ' + num(M.liberados) + ' ' + T('n_lib'), W / 2, 785, '700 38px system-ui,' + EMO, '#fff', 'center', ent(t, .8));
    });
    var serie = M.serie.filter(function (x, k, a) { return k >= a.findIndex(function (y) { return y.v.resp || y.v.vis; }); });
    if (serie.length >= 3) add(VG.noche, 5, function (c, t) {
      eti(c, '📈 ' + T('t_t'), 300, ent(t, .1));
      var acum = 0, pts = serie.map(function (x) { acum += x.v.resp; return acum; }), max = Math.max(1, acum), x0 = 80, x1 = W - 80, y0 = 820, y1 = 440, p = ease((t - .3) / 2.4);
      c.save(); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineJoin = 'round'; c.beginPath();
      var hasta = Math.max(1, Math.floor(p * (pts.length - 1)));
      for (var k = 0; k <= hasta; k++) { var x = x0 + (x1 - x0) * k / (pts.length - 1), y = y0 - (y0 - y1) * pts[k] / max; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
      c.stroke(); c.lineTo(x0 + (x1 - x0) * hasta / (pts.length - 1), y0); c.lineTo(x0, y0); c.globalAlpha = .18; c.fillStyle = '#fff'; c.fill(); c.restore();
      txt(c, fec(serie[0].d), x0, y0 + 40, '500 24px system-ui', 'rgba(255,255,255,.8)', 'left'); txt(c, fec(serie[serie.length - 1].d), x1, y0 + 40, '500 24px system-ui', 'rgba(255,255,255,.8)', 'right');
      if (M.picoResp && M.picoResp.v.resp) par(c, T('t_pico', { f: fec(M.picoResp.d), n: M.picoResp.v.resp }), W / 2, 960, W - 140, 42, '600 32px system-ui,' + EMO, ent(t, 1.6));
    });
    if (M.horaPico >= 0) add(VG.cielo, 4.5, function (c, t) {
      eti(c, '⏰ ' + T('h_t'), 300, ent(t, .1)); txt(c, T('h_hora'), W / 2, 420, '500 30px system-ui', '#fff', 'center', ent(t, .3));
      txt(c, ('0' + M.horaPico).slice(-2) + ':00', W / 2, 520, '800 120px system-ui', '#fff', 'center', ent(t, .4));
      txt(c, T('h_dia'), W / 2, 680, '500 30px system-ui', '#fff', 'center', ent(t, .7)); tit(c, L.semana[M.diaPico], 760, ent(t, .8), 70);
      if (M.mismoDia != null) par(c, '⚡ ' + T('h_mismo', { p: M.mismoDia + '%' }).replace(/<[^>]+>/g, ''), W / 2, 900, W - 140, 40, '500 30px system-ui,' + EMO, ent(t, 1.1));
    });
    if (M.paises.length >= 2) add(VG.mar, 4.5, function (c, t) {
      eti(c, '🌎 ' + T('l_t'), 300, ent(t, .1)); tit(c, T('l_pais', { n: M.paises.length }), 400, ent(t, .3), 60);
      M.paises.slice(0, 6).forEach(function (p, k) { var y = 520 + k * 100, a = ent(t, .5 + k * .15); tarjeta(c, 110, y - 40, W - 220, 80, a); emo(c, bandera(p.iso), 170, y, 44, a); txt(c, p.nombre, 220, y, '600 32px system-ui', '#fff', 'left', a); txt(c, String(p.n), W - 150, y, '800 38px system-ui', '#fff', 'right', a); });
    });
    var msgs = M.mensajes.filter(function (m) { return m.t.length <= 150; }).slice(-3);
    if (msgs.length) add(VG.durazno || VG.oro, 3 + msgs.length * 1.6, function (c, t) {
      eti(c, '💌 ' + T('m_t'), 220, ent(t, .1));
      msgs.forEach(function (m, k) {
        var a = ent(t, .4 + k * 1.4), y = 380 + k * 290, rot = (k % 2 ? 1 : -1) * .03;
        c.save(); c.globalAlpha = a; c.translate(W / 2, y + 110 + (1 - a) * 40); c.rotate(rot); c.fillStyle = '#fffaf3'; c.shadowColor = 'rgba(0,0,0,.25)'; c.shadowBlur = 30; c.fillRect(-290, -120, 580, 240); c.restore();
        c.save(); c.globalAlpha = a; c.translate(W / 2, y + 110 + (1 - a) * 40); c.rotate(rot); par(c, '“' + m.t + '”', 0, -18, 520, 36, 'italic 28px Georgia,serif', 1, '#3a2a24'); txt(c, '— ' + corto(m.de), 0, 90, '700 22px system-ui', '#b0523c'); c.restore();
      });
    });
    if (M.ingresos) add(VG.vino, 5, function (c, t) {
      eti(c, '🚪 ' + (M.enVivo ? T('vivo_t') : T('vivo_post')), 300, ent(t, .1)); grande(c, M.ingresos * ent(t, .3), 520, ent(t, .3), '', 170);
      txt(c, T('vivo_s'), W / 2, 650, '600 36px system-ui', '#fff', 'center', ent(t, .5)); txt(c, T('vivo_de', { n: num(M.pasesSi) }), W / 2, 705, '400 30px system-ui', 'rgba(255,255,255,.85)', 'center', ent(t, .6));
      if (M.tramos.length > 1) { var mx = Math.max.apply(null, M.tramos.map(function (x) { return x.n; })), bw = (W - 160) / M.tramos.length; M.tramos.forEach(function (x, k) { var h = 220 * x.n / mx * ease((t - .8 - k * .03) / .6); c.save(); c.globalAlpha = .85; c.fillStyle = x === M.tramoPico ? '#ffe08a' : '#fff'; c.fillRect(80 + k * bw + 2, 1040 - h, bw - 4, h); c.restore(); }); txt(c, T('vivo_ritmo'), W / 2, 1080, '500 26px system-ui', 'rgba(255,255,255,.85)', 'center', ent(t, .8)); }
    });
    if (M.mesasN) add(VG.oro, 4, function (c, t) {
      plano(c, W / 2, 360, 120, ent(t, .1)); eti(c, T('vid_mesas'), 500, ent(t, .3)); grande(c, M.mesasN * ent(t, .4), 650, ent(t, .4), '', 160);
      par(c, T('vid_mesas_s', { n: M.mesasN, p: num(M.pasesConMesa) }), W / 2, 790, W - 140, 42, '500 32px system-ui', ent(t, .7));
    });
    add(VG.rosa, 6, function (c, t) {
      eti(c, '✨ ' + T('z_t'), 220, ent(t, .1)); tit(c, M.novios, 310, ent(t, .2), 58);
      [[M.n, T('v_inv'), '💌'], [M.tasa + '%', T('r_t'), '🎯'], [M.pasesSi, T('s_pas'), '🎉'], [M.mensajes.length, T('t_msg'), '💬']].forEach(function (x, k) {
        var cx = k % 2 ? W * .73 : W * .27, cy = 520 + Math.floor(k / 2) * 290, a = ent(t, .5 + k * .2); tarjeta(c, cx - 150, cy - 120, 300, 240, a);
        emo(c, x[2], cx, cy - 60, 46, a); txt(c, typeof x[0] === 'number' ? num(x[0]) : x[0], cx, cy + 10, '800 58px system-ui', '#fff', 'center', a); par(c, x[1], cx, cy + 80, 260, 28, '500 22px system-ui', a);
      });
      txt(c, T('vid_hecho'), W / 2, 1170, '600 26px system-ui', 'rgba(255,255,255,.9)', 'center', ent(t, 1.6));
    });
    return E;
  }
  function dibujarVideo(c, E, t) {
    var W = 720, H = 1280, acc = 0, k = 0; while (k < E.length - 1 && t >= acc + E[k].dur) { acc += E[k].dur; k++; }
    var e = E[k], lt = t - acc, pal = e.pal, ang = lt * .25, g = c.createLinearGradient(W / 2 - Math.cos(ang) * W, H / 2 - Math.sin(ang) * H, W / 2 + Math.cos(ang) * W, H / 2 + Math.sin(ang) * H);
    g.addColorStop(0, pal[0]); g.addColorStop(.5, pal[1]); g.addColorStop(1, pal[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, W, H);
    e.draw(c, lt);
    var bw = (W - 40 - (E.length - 1) * 6) / E.length;                       // barras de progreso, como en la historia
    E.forEach(function (x, j) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(20 + j * (bw + 6), 24, bw, 6); c.fillStyle = '#fff'; c.fillRect(20 + j * (bw + 6), 24, j < k ? bw : j === k ? bw * Math.min(1, lt / x.dur) : 0, 6); });
    if (lt < .35 && k) { c.fillStyle = 'rgba(255,255,255,' + (1 - lt / .35) * .5 + ')'; c.fillRect(0, 0, W, H); }   // destello de transición
  }
  /* ================================================================ video fiel (v1.3.1)
     El video ya no es un dibujo aparte: graba LAS MISMAS láminas de la historia (mismo HTML, CSS, nube de palabras, notas de los mensajes…).
     Cómo: cada lámina se monta en un contenedor oculto de 360 × 640 y, en cada cuadro, su HTML se dibuja en el lienzo de 720 × 1280 como
     imagen SVG (<foreignObject>) con las animaciones CSS pausadas en el instante T (retardo negativo); lo que mueve JavaScript en la
     historia (contadores, barras, donas) se calcula para T. El confeti se simula aparte en el lienzo.
     Si el navegador no permite dibujar HTML en el lienzo (lo marca como «contaminado», p. ej. algunos Safari), se usa el video dibujado de v1.3. */
  var VFIEL = { W: 360, H: 640, SW: 720, SH: 1280 };
  function transicionDe(st, prop) {                                   // duración y retardo (s) de una transición escrita en el atributo style
    var m = new RegExp((prop || '') + '[^;,]*?(\\d*\\.?\\d+)s[^;,]*?(\\d*\\.?\\d+)s').exec(st || '') || /(\d*\.?\d+)s[^;,]*?(\d*\.?\d+)s/.exec(st || '');
    var d = /transition-delay:\s*(\d*\.?\d+)s/.exec(st || '');
    return { dur: m ? +m[1] : 1.3, ret: d ? +d[1] : m ? +m[2] : .15 };
  }
  var easeSal = function (p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); };
  function montarFiel() {
    var host = document.createElement('div'); host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + VFIEL.W + 'px;height:' + VFIEL.H + 'px;overflow:hidden;pointer-events:none';
    document.body.appendChild(host);
    var r = host.attachShadow({ mode: 'open' });
    r.innerHTML = '<style>' + CSS + CSS_VIDEO + '</style><div class="h"><div class="marco" id="vm"><div class="fondo" id="vf" style="inset:0"></div><div id="lam"></div></div></div>';
    return { host: host, raiz: r, lam: r.getElementById('lam'), fondo: r.getElementById('vf') };
  }
  /* En el video el marco mide siempre 360 × 640 (sin unidades de la pantalla) y sin controles */
  var CSS_VIDEO = '.h{position:absolute!important;inset:0}.marco{width:360px!important;height:640px!important;border-radius:0!important;box-shadow:none!important}' +
    '.ttl{font-size:38px}.big{font-size:92px}.mid{font-size:44px}.lam{padding-top:52px!important}.hint,[data-ir],[data-repetir],[data-cerrar]{display:none!important}' +
    /* en el video, sombras y desenfoques más livianos (el lienzo se dibuja ~20 veces por segundo; visualmente casi igual) */
    '.card,.chip,.acc.sec{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}.msg{box-shadow:0 3px 8px rgba(0,0,0,.22)!important;contain:layout style}.marco{box-shadow:none!important}';
  function prepararLamina(F, Lm) {
    F.fondo.style.background = Lm.fondo; F.fondo.style.backgroundSize = '200% 200%';
    F.lam.innerHTML = '<section class="lam">' + Lm.html + '</section>';
    var sec = F.lam.firstChild;
    sec.querySelectorAll('[data-repetir],[data-cerrar],[data-ir]').forEach(function (b) { var f = b.closest('.fila') || b; f.remove(); });
    /* lo que en la historia mueve JavaScript (contadores, barras, alturas, donas) se calcula en cada cuadro */
    var js = [];
    sec.querySelectorAll('[data-n]').forEach(function (n) { js.push({ t: 'n', el: n, v: +n.dataset.n, suf: n.dataset.suf || '' }); });
    sec.querySelectorAll('[data-w]').forEach(function (b) { var x = transicionDe(b.getAttribute('style') || ''); js.push({ t: 'w', el: b, v: +b.dataset.w, dur: x.dur, ret: x.ret }); });
    sec.querySelectorAll('[data-h]').forEach(function (b) { var x = transicionDe(b.getAttribute('style') || '', 'height'); js.push({ t: 'h', el: b, v: +b.dataset.h, dur: x.dur, ret: x.ret }); });
    sec.querySelectorAll('[data-dash]').forEach(function (c) { var x = transicionDe(c.getAttribute('style') || '', 'stroke-dasharray'), p = c.dataset.dash.split(' ').map(Number); js.push({ t: 'd', el: c, a: p[0], b: p[1], dur: x.dur, ret: x.ret }); });
    /* v1.3.2: la cuenta regresiva (días · horas · min · seg) en la historia la mueve un reloj; en el video quedaba en 0. Ahora se graba el
       tiempo que faltaba AL CORTE (cuando se montó la lámina) y los segundos corren durante la lámina, como en pantalla. */
    sec.querySelectorAll('[data-reloj]').forEach(function (r) { js.push({ t: 'r', b: r.querySelectorAll('b'), resta: Math.max(0, +r.dataset.reloj - Date.now()) }); });
    /* collage de mensajes: las notas ya tapadas por más de 20 notas nuevas no se dibujan (casi no se ven y son lo más caro del cuadro) */
    var notas = [].slice.call(sec.querySelectorAll('.coll .msg')).map(function (n) { return { el: n, d: parseFloat((/--d:\s*([\d.]+)/.exec(n.getAttribute('style')) || [0, 0])[1]) }; });
    return { sec: sec, js: js, confeti: !!Lm.confeti, notas: notas };
  }
  /* Las animaciones CSS se «congelan» en el instante T DENTRO de la imagen SVG: pausadas y con retardo negativo (retardo original − T).
     No hace falta leer estilos calculados: armar un cuadro es solo texto (rápido incluso con 72 notas). */
  var CSS_CONGELAR = '.lam *,.lam{animation-play-state:paused!important;transition:none!important}' +
    '.ent,.pop,.traza,.area,.nube span{animation-delay:calc(var(--d,0) * 1s - var(--T))!important}.late{animation-delay:calc(0s - var(--T))!important}' +
    '.fondo{animation-play-state:paused!important;animation-delay:calc(0s - var(--T))!important}';
  var CSS_IMAGEN = null;
  function cuadroFiel(F, P, t) {
    P.js.forEach(function (x) {
      if (x.t === 'n') x.el.textContent = num(Math.round(x.v * easeSal(t / 1.3))) + x.suf;
      else if (x.t === 'w') x.el.style.width = Math.max(0, Math.min(100, x.v * easeSal((t - x.ret) / x.dur))) + '%';
      else if (x.t === 'h') x.el.style.height = x.v * easeSal((t - x.ret) / x.dur) + '%';
      else if (x.t === 'r') { var ms = Math.max(0, x.resta - Math.floor(t) * 1000); x.b[0].textContent = Math.floor(ms / DIA); x.b[1].textContent = Math.floor(ms % DIA / 36e5); x.b[2].textContent = Math.floor(ms % 36e5 / 6e4); x.b[3].textContent = Math.floor(ms % 6e4 / 1e3); }
      else { var l = x.a * easeSal((t - x.ret) / x.dur), tot = x.a + x.b; x.el.setAttribute('stroke-dasharray', l.toFixed(1) + ' ' + (tot * 2 - l).toFixed(1)); }
    });
    if (P.notas.length > 24) { var vis = P.notas.filter(function (n) { return n.d <= t; }).length; P.notas.forEach(function (n, k) { n.el.style.display = k < vis - 20 ? 'none' : ''; }); }
    if (!CSS_IMAGEN) CSS_IMAGEN = (CSS.replace(/:host\{[^}]*\}/, '') + CSS_VIDEO + CSS_CONGELAR).replace(/</g, '\\3c ');
    if (!P.xml) P.xser = new XMLSerializer();
    var html = P.xser.serializeToString(P.sec);
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + VFIEL.SW + '" height="' + VFIEL.SH + '" viewBox="0 0 360 640"><foreignObject x="0" y="0" width="360" height="640">' +
      '<div xmlns="http://www.w3.org/1999/xhtml" class="h" style="position:absolute;inset:0;--T:' + t.toFixed(3) + 's"><style>' + CSS_IMAGEN + '</style><div class="marco">' +
      '<div class="fondo" style="inset:0;background:' + F.fondo.style.background + ';background-size:200% 200%"></div><div id="lam">' + html + '</div></div></div></foreignObject></svg>';
  }
  function svgAImagen(svg) {
    return new Promise(function (ok, ko) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = ko; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  }
  function confetiCuadro(c, t, semilla) {                              // confeti determinista (mismo en cada grabación)
    var col = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#fff', '#ff9ff3', '#feca57'], s = semilla || 7, rnd = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
    var t0 = t - .4; if (t0 <= 0 || t0 > 4.5) return;
    for (var i = 0; i < 160; i++) {
      var vx = (rnd() - .5) * 26 * 30, vy = (-rnd() * 30 - 8) * 30, r = (rnd() * 6 + 5), a0 = rnd() * 6, va = (rnd() - .5) * 12, f = rnd() < .5, x0 = 360 + (rnd() - .5) * 216;
      var x = x0 + vx * t0 * .9, y = 576 + vy * t0 + .5 * 810 * t0 * t0; if (y > 1300) continue;
      c.save(); c.translate(x, y); c.rotate(a0 + va * t0); c.fillStyle = col[i % col.length]; if (f) c.fillRect(-r, -r / 2, r * 2, r); else { c.beginPath(); c.arc(0, 0, r / 1.4, 0, 7); c.fill(); } c.restore();
    }
  }
  /* Graba la historia tal cual (corto = cada lámina dura máx. 4,5 s y solo los últimos 12 mensajes) */
  function grabarFiel(cv, opts, corto, alProgreso) {
    var Ls = laminas(calcular(opts), Object.assign({}, opts, { ir: null, videoCorto: !!corto }));
    Ls.forEach(function (x) { x.durV = x.dur || (x.vivo ? 8 : 6); if (corto) x.durV = Math.min(x.durV, x.html.indexOf('class="coll"') >= 0 ? 12 : 4.5); });
    var total = Ls.reduce(function (s, x) { return s + x.durV; }, 0), cx = cv.getContext('2d'), F = montarFiel(), P = null, k = -1, vivo = true, ultimo = -1;
    function barras(t, j, lt) {
      var bw = (720 - 40 - (Ls.length - 1) * 6) / Ls.length;
      Ls.forEach(function (x, i) { cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(20 + i * (bw + 6), 14, bw, 5); cx.fillStyle = '#fff'; cx.fillRect(20 + i * (bw + 6), 14, i < j ? bw : i === j ? bw * Math.min(1, lt / x.durV) : 0, 5); });
    }
    return {
      total: total, laminas: Ls.length, lams: Ls,
      probar: function () {                                             // ¿el navegador deja leer el lienzo después de dibujar HTML?
        P = prepararLamina(F, Ls[0]); k = 0;
        return svgAImagen(cuadroFiel(F, P, 2)).then(function (im) { cx.drawImage(im, 0, 0, 720, 1280); cx.getImageData(0, 0, 1, 1); return true; }).catch(function () { return false; });
      },
      cuadro: function (t) {                                             // dibuja el cuadro del segundo t; devuelve una promesa
        var acc = 0, j = 0; while (j < Ls.length - 1 && t >= acc + Ls[j].durV) { acc += Ls[j].durV; j++; }
        if (j !== k) { P = prepararLamina(F, Ls[j]); k = j; }
        var lt = t - acc;
        var svg = cuadroFiel(F, P, lt), conf = P.confeti;
        return svgAImagen(svg).then(function (im) {
          if (!vivo || t < ultimo) return; ultimo = t; cx.drawImage(im, 0, 0, 720, 1280);
          if (conf) confetiCuadro(cx, lt, 11 + j);
          barras(t, j, lt); if (alProgreso) alProgreso(t / total);
        });
      },
      cerrar: function () { vivo = false; F.host.remove(); }
    };
  }

  function grabarVideo(raiz, opts, musica, slug, alTerminar) {
    var M = calcular(opts), tipo = tipoVideo(), caja = document.createElement('div');
    caja.className = 'vid'; raiz.querySelector('.h').appendChild(caja);
    var cerrarCaja = function () { if (G) G.cerrar(); caja.remove(); if (alTerminar) alTerminar(); }, G = null;
    if (tipo === null) { caja.innerHTML = '<div class="vbox"><p>' + esc(T('vid_err')) + '</p><button class="acc" data-x>' + esc(T('vid_cerrar')) + '</button></div>'; caja.querySelector('[data-x]').onclick = cerrarCaja; return; }
    var largo = grabarFiel(document.createElement('canvas'), opts, false), cortoD = grabarFiel(document.createElement('canvas'), opts, true);
    var dl = Math.round(largo.total), dc = Math.round(cortoD.total); largo.cerrar(); cortoD.cerrar();
    caja.innerHTML = '<div class="vbox"><h3>🎬 ' + esc(T('vid_t')) + '</h3><canvas width="720" height="1280"></canvas><p class="vs">' + esc(T('vid_s', { s: '…' })) + '</p>' +
      '<div class="vbar"><b></b></div><div class="fila" style="justify-content:center;flex-wrap:wrap">' +
      '<button class="acc" data-ir="corto">⏺ ' + esc(T('vid_corto', { s: dc })) + '</button><button class="acc" data-ir="largo">⏺ ' + esc(T('vid_largo', { s: dl })) + '</button><button class="acc sec" data-x>' + esc(T('vid_cerrar')) + '</button></div></div>';
    var cv = caja.querySelector('canvas'), cx = cv.getContext('2d'), rec = null, vivo = true, fiel = true, E = null;
    G = grabarFiel(cv, opts, true);
    G.probar().then(function (ok) { fiel = ok; if (!ok) { G.cerrar(); G = null; E = escenas(M); dibujarVideo(cx, E, 0); } });
    caja.querySelector('[data-x]').onclick = function () { vivo = false; if (rec && rec.state !== 'inactive') rec.stop(); cerrarCaja(); };
    caja.querySelectorAll('[data-ir]').forEach(function (bt) { bt.onclick = function () {
      caja.querySelectorAll('[data-ir]').forEach(function (b) { b.disabled = true; b.style.opacity = '.5'; });
      var corto = bt.dataset.ir === 'corto';
      if (fiel) { if (G) G.cerrar(); G = grabarFiel(cv, opts, corto); }
      var total = fiel ? G.total : E.reduce(function (s, e) { return s + e.dur; }, 0), credito = musica && musica.encendida() && musica.credito ? musica.credito() : '';
      var stream = cv.captureStream(VIDEO_FPS), pista = musica && musica.encendida() && musica.pista(), partes = [];
      if (musica) musica.despertar();
      var ms = new MediaStream(stream.getVideoTracks().concat(pista ? [pista] : []));
      var bps = { videoBitsPerSecond: kbpsVideo(tipo) * 1000, audioBitsPerSecond: 128000 };
      try { rec = new MediaRecorder(ms, tipo ? Object.assign({ mimeType: tipo }, bps) : bps); } catch (e) { rec = new MediaRecorder(ms); }
      rec.ondataavailable = function (e) { if (e.data && e.data.size) partes.push(e.data); };
      rec.onstop = function () {
        if (!vivo) return;
        var mime = (rec.mimeType || tipo || 'video/webm').split(';')[0], ext = /mp4/.test(mime) ? 'mp4' : 'webm', blob = new Blob(partes, { type: mime });
        var nombre = 'story_' + (slug || 'evento') + (corto ? '_corto' : '') + '.' + ext, url = URL.createObjectURL(blob), file = null;
        try { file = new File([blob], nombre, { type: mime }); } catch (e) {}
        var share = file && navigator.canShare && navigator.canShare({ files: [file] });
        caja.querySelector('.vbox').innerHTML = '<h3>🎉 ' + esc(T('vid_listo')) + '</h3><video src="' + url + '" controls playsinline></video><p class="vs">' + esc(T('vid_fmt', { f: ext.toUpperCase() })) + ' · ' + (blob.size / 1048576).toFixed(1) + ' MB' + (ext === 'webm' ? ' · ' + esc(T('vid_webm')) : '') + '</p>' +
          '<div class="fila" style="justify-content:center;flex-wrap:wrap">' + (share ? '<button class="acc" data-sh>📤 ' + esc(T('vid_comp')) + '</button>' : '') + '<a class="acc' + (share ? ' sec' : '') + '" href="' + url + '" download="' + esc(nombre) + '">⬇ ' + esc(T('vid_desc')) + '</a><button class="acc sec" data-x>' + esc(T('vid_cerrar')) + '</button></div>';
        caja.querySelector('[data-x]').onclick = function () { URL.revokeObjectURL(url); cerrarCaja(); };
        var sh = caja.querySelector('[data-sh]'); if (sh) sh.onclick = function () { navigator.share({ files: [file], title: T('titulo') + ' ' + M.novios }).catch(function () {}); };
      };
      rec.start(1000);
      var t0 = performance.now(), barra = caja.querySelector('.vbar b'), vs = caja.querySelector('.vs'), ocupado = 0;
      var pie = function (t) { if (credito && t > total - 6) { cx.save(); cx.font = '500 20px system-ui,sans-serif'; cx.fillStyle = 'rgba(255,255,255,.85)'; cx.textAlign = 'center'; cx.fillText('♪ ' + credito, 360, 1250); cx.restore(); } };
      (function paso() {
        if (!vivo) return;
        var t = (performance.now() - t0) / 1000;
        barra.style.width = Math.min(100, t / total * 100) + '%'; vs.textContent = T('vid_grab', { p: Math.min(100, Math.round(t / total * 100)) });
        if (t >= total) { setTimeout(function () { rec.stop(); }, 300); return; }
        if (!fiel) { dibujarVideo(cx, E, t); pie(t); }
        else if (ocupado < 3) { ocupado++; G.cuadro(t).then(function () { pie(t); ocupado--; }, function () { ocupado--; }); }   // hasta 3 cuadros en preparación; si tardan, el video repite el anterior (el tiempo no se estira)
        if (document.hidden) setTimeout(paso, 33); else requestAnimationFrame(paso);
      })();
    }; });
  }

  /* ================================================================ confeti */
  function confeti(cv) {
    var ctx = cv.getContext('2d'), W = cv.width = cv.offsetWidth * 2, H = cv.height = cv.offsetHeight * 2, P = [], col = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#fff', '#ff9ff3', '#feca57'];
    for (var i = 0; i < 160; i++) P.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .45, vx: (Math.random() - .5) * 26, vy: -Math.random() * 30 - 8, r: Math.random() * 6 + 5, c: col[i % col.length], a: Math.random() * 6, va: (Math.random() - .5) * .4, f: Math.random() < .5 });
    var t0 = performance.now();
    (function paso(t) {
      if (!cv.isConnected) return; var dt = Math.min(2, (t - t0) / 16.7); t0 = t; ctx.clearRect(0, 0, W, H); var vivos = 0;
      P.forEach(function (p) { p.vy += .9 * dt; p.vx *= .99; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y < H + 20) vivos++;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; if (p.f) ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); else { ctx.beginPath(); ctx.arc(0, 0, p.r / 1.4, 0, 7); ctx.fill(); } ctx.restore(); });
      if (vivos) requestAnimationFrame(paso);
    })(t0);
  }

  /* ================================================================ reproductor */
  function abrir(opts) {
    L = TX[opts.idioma] || TX.es;
    var M = calcular(opts), Ls = laminas(M, opts);
    var otro = function () { return L === TX.en ? 'es' : 'en'; };
    var host = document.createElement('div'); host.id = 'pyd-historia'; document.body.appendChild(host);
    var raiz = host.attachShadow({ mode: 'open' });
    raiz.innerHTML = '<style>' + CSS + '</style><div class="h" role="dialog" aria-modal="true" aria-label="' + esc(T('titulo') + ' ' + M.novios) + '" lang="' + (L === TX.en ? 'en' : 'es') + '">' +
      '<div class="fondo" id="f1"></div><div class="fondo" id="f2" style="opacity:0"></div>' +
      '<div class="esc"><div class="marco" id="marco"><div class="fondo" id="m1" style="inset:0"></div><div class="fondo" id="m2" style="inset:0;opacity:0"></div>' +
      '<div class="barras" id="barras">' + Ls.map(function () { return '<i><b></b></i>'; }).join('') + '</div>' +
      '<div class="top"><span class="ev">💍 ' + esc(M.novios) + '</span><button class="btn idi" id="idioma" aria-label="Español / English">' + otro().toUpperCase() + '</button><button class="btn" id="musica" aria-label="' + esc(T('musica')) + '" title="' + esc(T('musica')) + '">🔇</button><button class="btn" id="video" aria-label="' + esc(T('video')) + '" title="' + esc(T('video')) + '">🎬</button><button class="btn" id="pausa" aria-label="' + esc(T('pausa')) + '">❚❚</button><button class="btn" id="cerrar" aria-label="' + esc(T('cerrar')) + '">✕</button></div>' +
      '<div class="zona izq" id="zi"></div><div class="zona der" id="zd"></div><div id="lam"></div></div></div></div>';
    var $ = function (id) { return raiz.getElementById(id); }, h = raiz.querySelector('.h'), idx = -1, t0 = 0, dur = 0, rest = 0, pausado = false, raf = 0, capa = 0, reloj = 0, vivoT = 0;
    /* música (v1.3): se crea al abrir (la apertura viene de un clic: el navegador permite el audio) */
    var modoM = (((opts.proyecto || {}).tarjeta || {}).historia || {}).musica;
    var musica = opts.musica === false || modoM === 'ninguna' ? null : crearMusica(opts);
    var pintarMusica = function () { var b = $('musica'); if (!musica) { b.hidden = true; return; } b.textContent = musica.encendida() ? '🔊' : '🔇'; };
    var fresco = function () { return opts.fuente ? Object.assign({}, opts, { invitados: opts.fuente() || opts.invitados }) : opts; };
    var prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';

    function animarNumeros(el) {
      el.querySelectorAll('[data-n]').forEach(function (n) {
        var fin = +n.dataset.n, suf = n.dataset.suf || '', ini = performance.now(), D = 1300;
        (function paso(t) { var p = Math.min(1, (t - ini) / D), e = 1 - Math.pow(1 - p, 3); n.textContent = num(Math.round(fin * e)) + suf; if (p < 1 && n.isConnected) requestAnimationFrame(paso); })(ini);
      });
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        el.querySelectorAll('[data-w]').forEach(function (b) { b.style.width = Math.max(0, Math.min(100, +b.dataset.w)) + '%'; });
        el.querySelectorAll('[data-h]').forEach(function (b) { b.style.height = b.dataset.h + '%'; });
        el.querySelectorAll('[data-dash]').forEach(function (c) { c.setAttribute('stroke-dasharray', c.dataset.dash); });
      }); });
    }
    function relojVivo(el) {
      clearInterval(reloj); var r = el.querySelector('[data-reloj]'); if (!r) return; var fin = +r.dataset.reloj, b = r.querySelectorAll('b');
      var pinta = function () { var ms = Math.max(0, fin - Date.now()); b[0].textContent = Math.floor(ms / DIA); b[1].textContent = Math.floor(ms % DIA / 36e5); b[2].textContent = Math.floor(ms % 36e5 / 6e4); b[3].textContent = Math.floor(ms % 6e4 / 1e3); };
      pinta(); reloj = setInterval(pinta, 1000);
    }
    function ir(k) {
      if (k < 0) k = 0; if (k >= Ls.length) { k = Ls.length - 1; }
      idx = k; var Lm = Ls[k];
      /* fondo: fundido entre dos capas (dentro del marco y detrás, desenfocado en escritorio) */
      capa = 1 - capa; var a = $(capa ? 'm2' : 'm1'), b = $(capa ? 'm1' : 'm2'), fa = $(capa ? 'f2' : 'f1'), fb = $(capa ? 'f1' : 'f2');
      a.style.background = fa.style.background = Lm.fondo; a.style.backgroundSize = fa.style.backgroundSize = '200% 200%'; a.style.opacity = fa.style.opacity = 1; b.style.opacity = fb.style.opacity = 0;
      fa.style.filter = 'blur(40px) brightness(.6)';
      var cont = $('lam'); cont.innerHTML = '<section class="lam">' + Lm.html + '</section>' + (Lm.confeti ? '<canvas class="confeti"></canvas>' : '');
      var sec = cont.firstChild; animarNumeros(sec); relojVivo(sec);
      if (Lm.confeti) setTimeout(function () { var cv = cont.querySelector('canvas'); if (cv) confeti(cv); }, 400);
      clearInterval(vivoT);
      if (Lm.vivo && opts.fuente) vivoT = setInterval(function () { if (!sec.isConnected) return clearInterval(vivoT); actualizarVivo(sec, calcular(fresco())); }, 5000);
      sec.querySelectorAll('[data-ir]').forEach(function (bt) { bt.addEventListener('click', function (e) { e.stopPropagation(); var s = bt.dataset.ir; cerrar(); if (opts.ir) opts.ir(s); }); });
      sec.querySelectorAll('[data-repetir]').forEach(function (bt) { bt.addEventListener('click', function (e) { e.stopPropagation(); ir(0); }); });
      sec.querySelectorAll('[data-cerrar]').forEach(function (bt) { bt.addEventListener('click', function (e) { e.stopPropagation(); cerrar(); }); });
      $('barras').querySelectorAll('b').forEach(function (bb, j) { bb.style.width = j < k ? '100%' : '0'; });
      dur = (Lm.dur || 0) * 1000; rest = dur; t0 = performance.now(); pausar(false);
    }
    function avanzar(t) {
      if (pausado || !dur) return;
      var p = Math.min(1, 1 - (rest - (t - t0)) / dur), bar = $('barras').querySelectorAll('b')[idx]; if (bar) bar.style.width = (p * 100) + '%';
      if (p >= 1) { if (idx < Ls.length - 1) ir(idx + 1); else { dur = 0; } }
    }
    function bucle(t) { avanzar(t); raf = requestAnimationFrame(bucle); }
    function pausar(si) {
      var ahora = performance.now();
      if (si && !pausado) { rest -= ahora - t0; pausado = true; }
      else if (!si && pausado) { t0 = ahora; pausado = false; }
      h.classList.toggle('pausado', pausado); $('pausa').textContent = pausado ? '▶' : '❚❚'; $('pausa').setAttribute('aria-label', pausado ? T('seguir') : T('pausa'));
      h.querySelectorAll('.lam *').forEach(function (n) { n.style.animationPlayState = pausado ? 'paused' : ''; });
    }
    function cerrar() {
      cancelAnimationFrame(raf); clearInterval(reloj); clearInterval(vivoT); document.removeEventListener('keydown', teclas, true);
      if (musica) musica.detener();
      h.style.transition = 'opacity .35s ease'; h.style.opacity = '0'; document.documentElement.style.overflow = prevOverflow;
      setTimeout(function () { host.remove(); }, 380);
    }
    function teclas(e) {
      var vid = raiz.querySelector('.vid'); if (vid) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); var x = vid.querySelector('[data-x]'); if (x) x.click(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); cerrar(); } else if (e.key === 'ArrowRight') ir(idx + 1); else if (e.key === 'ArrowLeft') ir(idx - 1);
      else if (e.key === ' ') { e.preventDefault(); pausar(!pausado); } else return; e.stopPropagation();
    }
    /* tocar: izquierda = atrás · derecha = adelante · mantener = pausa */
    var apretado = 0, largo = false;
    [['zi', -1], ['zd', 1]].forEach(function (z) {
      var el = $(z[0]);
      el.addEventListener('pointerdown', function () { largo = false; apretado = setTimeout(function () { largo = true; pausar(true); }, 220); });
      el.addEventListener('pointerup', function () { clearTimeout(apretado); if (largo) pausar(false); else ir(idx + z[1]); });
      el.addEventListener('pointerleave', function () { clearTimeout(apretado); if (largo) { largo = false; pausar(false); } });
    });
    $('cerrar').addEventListener('click', cerrar);
    /* barra superior: tocar un segmento lleva a esa lámina */
    $('barras').addEventListener('click', function (e) {
      e.stopPropagation(); var r = this.getBoundingClientRect();
      ir(Math.max(0, Math.min(Ls.length - 1, Math.floor((e.clientX - r.left) / r.width * Ls.length))));
    });
    /* idioma: se vuelven a armar las láminas en el otro idioma y se queda en la misma (o la más cercana) */
    $('idioma').addEventListener('click', function (e) {
      e.stopPropagation(); L = TX[otro()];
      M = calcular(fresco()); var antes = idx; Ls = laminas(M, opts);
      $('musica').setAttribute('aria-label', T('musica')); $('video').setAttribute('aria-label', T('video'));
      $('barras').innerHTML = Ls.map(function () { return '<i><b></b></i>'; }).join('');
      $('idioma').textContent = otro().toUpperCase(); h.setAttribute('lang', L === TX.en ? 'en' : 'es');
      $('cerrar').setAttribute('aria-label', T('cerrar'));
      ir(Math.min(antes, Ls.length - 1));
    });
    $('pausa').addEventListener('click', function () { pausar(!pausado); });
    $('musica').addEventListener('click', function (e) { e.stopPropagation(); if (musica) { musica.activar(!musica.encendida()); pintarMusica(); } });
    $('video').addEventListener('click', function (e) {
      e.stopPropagation(); var estaba = pausado; pausar(true);
      grabarVideo(raiz, fresco(), musica, (opts.proyecto || {}).slug, function () { if (!estaba) pausar(false); });
    });
    h.addEventListener('pointerdown', function () { if (musica) musica.despertar(); }, true);
    pintarMusica();
    document.addEventListener('keydown', teclas, true);
    ir(0); raf = requestAnimationFrame(bucle);
    return { cerrar: cerrar, ir: ir, laminas: Ls.length };
  }

  window.PYD_HISTORIA = { abrir: abrir, calcular: calcular, catalogo: catalogo, video: { escenas: function (M, idioma) { L = TX[idioma] || L; return escenas(M); }, dibujar: dibujarVideo, fiel: function (cv, o, c) { L = TX[o.idioma] || L; var g = grabarFiel(cv, o, c); return g; }, tipo: tipoVideo } };
})();
