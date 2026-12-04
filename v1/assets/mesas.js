/* mesas.js — «Gestor de Mesas»: plano interactivo de mesas, asientos y espacios · Parte y Detalles · v1.3.2
 *
 *   PYD_MESAS.abrir({ proyecto, invitados, idioma: 'es'|'en', soloLectura, vivo, fuente, guardar: async ({ cambios, plano }) => bool })
 *     · Edición: el panel (botón «Gestor de Mesas»). Solo lectura: la recepción (staff.html) para responder «¿dónde se sienta…?».
 *     · vivo (v1.3.1): «modo presentación» para una pantalla el día del evento: el plano con ✓ en los asientos de quienes llegan y la lista
 *       de las últimas llegadas. fuente() devuelve la lista al día (panel: Realtime; recepción: se vuelve a leer cada pocos segundos).
 *     · cambios = [{ id, codigo, mesa }] (la mesa de cada invitado sigue viviendo en invitados.mesa: RSVP, recepción y Excel la ven igual)
 *     · plano   = { v: 1, mesas: [{ id, nombre, forma, asientos, x, y }], orden: { <mesa>: [asiento|null, …] }, zonas: [...], actualizado }
 *                 zonas (v1.3.2) = espacios reservados del salón que no son mesas: DJ, pista de baile, barra, lounge…
 *                 { id, nombre, forma: 'circulo'|'rect'|'poligono', x, y (centro), w, h, pts: [[dx, dy], …] (polígono, desde el centro),
 *                   color, comodin } · comodin = «mesa lounge comodín»: allí van quienes llegan sin lugar en el plano (recepción y pantalla).
 *                 se guarda en proyectos.tarjeta.mesas (campo aditivo). Desde v1.3.1 NO se publica al invitado (ver rsvp_obtener › mesaPlano).
 *   PYD_MESAS.personas(invitado, idioma) → { n, nombres } · PYD_MESAS.svgMesa(mesa, sillas, opciones) → SVG de una mesa (zoom del plano y RSVP).
 *
 * Reglas
 *   · Una invitación (un registro: «Sr. Juan Pérez y Sra.», 2 pases) se sienta COMPLETA en una misma mesa y en asientos contiguos; los
 *     asientos de una misma invitación se unen con un arco de su color. Dentro de la mesa se intercambian asientos uno a uno.
 *   · Colores = grupos de afinidad: la primera etiqueta de la Categoría (sin las de idioma). Leyenda en el lateral (tocar = resaltar).
 *   · Si alguien con mesa cambia a «no asistiré», su asiento NO se libera solo: conserva su nombre con BORDE ROJO (v1.3.2; antes ✕) hasta
 *     que se toque «Liberar». Así un cambio de último momento no desordena la mesa, y si igual llega, en recepción se marca ✓ (con el
 *     borde rojo: respondió que no). Quien llega sin lugar en el plano va al espacio «comodín» (lounge), si los novios lo marcaron.
 *   · Nombres de cada asiento (personas): ver las reglas en personas() — «y esposa», «y familia», «y Sra.», pases sin nombre…
 *   · Identificador de un asiento = «CÓDIGO.k» (k = 1…n). El orden de cada mesa se guarda en el sentido de las agujas del reloj.
 *   · Arrastrar con el dedo o el mouse, o tocar para elegir y tocar el destino; Ctrl/⌘ + clic (o Mayús) elige varias invitaciones.
 */
(function () {
  'use strict';
  if (window.PYD_MESAS) return;

  /* ================================================================ textos */
  var TX = {
    es: {
      titulo: 'Gestor de Mesas', persona: 'persona', porUbicar: 'Por ubicar', buscar: 'Buscar invitado…', pendientes: 'Incluir pendientes', incluirNo: 'Incluir «No asistirá»', vacio: '¡Todos tienen mesa! 🎉',
      mesa: 'Mesa', agregar: '＋ Mesa', sugerir: '✨ Sugerir', deshacer: 'Deshacer', imprimir: 'Imprimir', guardar: 'Guardar', guardando: 'Guardando…',
      cerrar: 'Cerrar', ajustar: 'Ajustar', sentados: 'sentados', personas: 'personas', mesas: 'mesas', libres: 'libres',
      noCaben: 'No caben: la mesa tiene {n} asientos libres.', noCabenVarios: 'Se ubicaron {a}; no cupieron {b} (la mesa se llenó).', mismoPase: 'Una invitación va completa en una misma mesa: se movió con su acompañante.',
      sugeridos: 'Se ubicaron {n} invitaciones en {m} mesas nuevas y existentes. Revisa y ajusta a tu gusto.', nadaQueSugerir: 'No hay invitaciones por ubicar.',
      guardado: 'Plano guardado', errGuardar: 'No se pudo guardar el plano.', salirSin: 'Hay cambios sin guardar. ¿Cerrar sin guardar?',
      nombreMesa: 'Nombre o número', forma: 'Forma', asientos: 'Asientos', redonda: 'Redonda', rectangular: 'Rectangular', imperial: 'Imperial',
      borrarMesa: 'Quitar mesa', listo: 'Listo', mesaExiste: 'Ya hay una mesa con ese nombre.', menosAsientos: 'Hay {n} personas sentadas: no puedes dejar menos asientos.',
      noAsisten: '{n} respondieron que no y conservan su asiento (borde rojo)', liberar: 'Liberar esos asientos', separados: 'Invitación separada: {n}',
      completa: '¡Mesa completa!', todos: '¡Todos los confirmados tienen mesa!', llego: 'llegó', lectura: 'Solo lectura', baja: 'respondió que no',
      buscarDonde: 'Escribe un nombre para ver su mesa y su asiento.', acomp: 'Acompañante', cancelar: 'Cancelar', asiento: 'Asiento', asientosN: 'asientos',
      enPlano: 'En el plano', coincid: 'coincidencias', sinCoinc: 'Nadie con ese nombre en el plano.', elegidas: '{n} elegidas · {p} personas · toca una mesa', quitarSel: 'Quitar selección',
      plano: 'Plano de mesas', lista: 'Lista por mesa', hoja: 'Generado el {f}', grupos: 'Grupos', sinGrupo: 'Sin categoría', ayuda: 'Ayuda',
      ay1: 'Arrastra una invitación a una mesa (o tócala y luego toca la mesa). Con Ctrl/⌘ + clic eliges varias y las llevas juntas.',
      ay2: 'Arrastra un asiento sobre otro para intercambiarlos; a otra mesa, para mover la invitación completa; a la izquierda, para quitarle la mesa.',
      ay3: 'Toca el nombre de una mesa para verla en grande con los nombres completos (y editarla). Arrástralo para mover la mesa.', ay4: '«Sugerir» llena mesas completas agrupando por categoría. «＋ Espacio» reserva lugares del salón (DJ, pista, barra, lounge…). Arrastra sobre el plano vacío para elegir varios y moverlos o borrarlos juntos.',
      zEditar: 'Editar mesa', zAnt: 'Mesa anterior', zSig: 'Mesa siguiente', zToca: 'Toca un asiento y luego otro para cambiarlos de lugar.',
      sgTit: 'Sugerir mesas', sgSillas: 'Sillas por mesa (promedio)', sgAgrupar: 'Mantener juntos a los de la misma categoría', sgExist: 'Usar primero las mesas ya dibujadas en el plano (vacías o con sitios libres)',
      sgNota: 'Se crean mesas completas por grupo; los que sobran se completan con otros grupos para no dejar mesas casi vacías. Puedes deshacer.', sgIr: 'Sugerir',
      vivoT: 'Llegadas en vivo', vivoS: 'llegaron', vivoDe: 'de {n}', vivoUlt: 'Últimas llegadas', vivoBien: '¡Bienvenidos!', vivoEsp: 'Esperando las primeras llegadas…', pantalla: 'Pantalla completa',
      mesaDe: 'Mesa {m}',
      /* v1.3.2 · espacios reservados, comodín y leyenda */
      espacio: '＋ Espacio', espTit: 'Espacio reservado', espNombre: 'Nombre del espacio', espForma: 'Forma', circulo: 'Círculo', rect: 'Rectángulo', poligono: 'Polígono libre',
      espColor: 'Color', espComodin: 'Comodín: aquí se ubica a quien llega sin lugar en el plano (p. ej. mesa lounge)', espQuitar: 'Quitar espacio',
      espNota: 'Arrástralo para moverlo; el punto de la esquina (o cada vértice del polígono) cambia su tamaño y forma.', espSug: ['DJ', 'Pista de baile', 'Mesa lounge', 'Barra', 'Escenario', 'Mesa de dulces', 'Torta', 'Photobooth', 'Mesa de regalos', 'Entrada'],
      dibujar: 'Toca el plano para marcar cada vértice. Toca el primer punto o «Terminar» para cerrar.', terminar: 'Terminar', faltanPuntos: 'Marca al menos 3 puntos.',
      comodin: 'comodín', sinLugar: 'Sin lugar en el plano', sinLugarN: '{n} llegaron sin lugar asignado', aComodin: '→ {z}',
      selTool: 'Seleccionar', selTip: 'Arrastra sobre el plano para elegir varias mesas y espacios (con el mouse también funciona sin activar esta herramienta)',
      gN: '{n} elementos elegidos', gMover: 'Arrástralos para moverlos juntos · flechas = 10 px', gBorrar: 'Borrar', gQuitar: 'Deseleccionar',
      gConfirma: '¿Borrar {m} mesas y {z} espacios? {p} personas quedarán sin mesa (puedes deshacer).',
      verLista: 'ver lista ▲', ocultarLista: 'ver plano ▼', tocaMesa: 'Toca una mesa en el plano para sentar a {n}',
      lyT: 'Leyenda', lyLlego: 'Llegó', lyEspera: 'Por llegar', lyNo: 'Respondió que no', lyLibre: 'Libre', asignadosDe: 'de {n} lugares asignados'
    },
    en: {
      titulo: 'Table Planner', persona: 'person', porUbicar: 'To be seated', buscar: 'Search guest…', pendientes: 'Include pending', incluirNo: 'Include “Not attending”', vacio: 'Everyone has a table! 🎉',
      mesa: 'Table', agregar: '＋ Table', sugerir: '✨ Suggest', deshacer: 'Undo', imprimir: 'Print', guardar: 'Save', guardando: 'Saving…',
      cerrar: 'Close', ajustar: 'Fit', sentados: 'seated', personas: 'people', mesas: 'tables', libres: 'free',
      noCaben: 'It doesn’t fit: the table has {n} free seats.', noCabenVarios: '{a} seated; {b} didn’t fit (the table is full).', mismoPase: 'An invitation stays together at one table: it moved with their guest.',
      sugeridos: '{n} invitations were seated in {m} new and existing tables. Review and adjust as you like.', nadaQueSugerir: 'There are no invitations left to seat.',
      guardado: 'Seating plan saved', errGuardar: 'The seating plan could not be saved.', salirSin: 'There are unsaved changes. Close without saving?',
      nombreMesa: 'Name or number', forma: 'Shape', asientos: 'Seats', redonda: 'Round', rectangular: 'Rectangular', imperial: 'Banquet',
      borrarMesa: 'Remove table', listo: 'Done', mesaExiste: 'There is already a table with that name.', menosAsientos: '{n} people are seated: you can’t leave fewer seats.',
      noAsisten: '{n} replied no and keep their seat (red border)', liberar: 'Free those seats', separados: 'Split invitation: {n}',
      completa: 'Table full!', todos: 'Every confirmed guest has a table!', llego: 'arrived', lectura: 'Read only', baja: 'replied no',
      buscarDonde: 'Type a name to see their table and seat.', acomp: 'Guest', cancelar: 'Cancel', asiento: 'Seat', asientosN: 'seats',
      enPlano: 'On the plan', coincid: 'matches', sinCoinc: 'Nobody with that name on the plan.', elegidas: '{n} selected · {p} people · tap a table', quitarSel: 'Clear selection',
      plano: 'Seating plan', lista: 'List by table', hoja: 'Generated on {f}', grupos: 'Groups', sinGrupo: 'No category', ayuda: 'Help',
      ay1: 'Drag an invitation onto a table (or tap it, then the table). Ctrl/⌘ + click selects several to move them together.',
      ay2: 'Drag a seat onto another to swap them; onto another table to move the whole invitation; to the left to remove its table.',
      ay3: 'Tap a table name to see it large with full names (and edit it). Drag it to move the table.', ay4: '“Suggest” fills whole tables grouping by category. “＋ Area” reserves parts of the venue (DJ, dance floor, bar, lounge…). Drag over empty space to pick several items and move or delete them together.',
      zEditar: 'Edit table', zAnt: 'Previous table', zSig: 'Next table', zToca: 'Tap a seat and then another to swap them.',
      sgTit: 'Suggest tables', sgSillas: 'Seats per table (average)', sgAgrupar: 'Keep people of the same category together', sgExist: 'Use the tables already on the plan first (empty or with free seats)',
      sgNota: 'Whole tables are created per group; leftovers are combined with other groups so no table is left almost empty. You can undo.', sgIr: 'Suggest',
      vivoT: 'Live arrivals', vivoS: 'arrived', vivoDe: 'of {n}', vivoUlt: 'Latest arrivals', vivoBien: 'Welcome!', vivoEsp: 'Waiting for the first arrivals…', pantalla: 'Full screen',
      mesaDe: 'Table {m}',
      espacio: '＋ Area', espTit: 'Reserved area', espNombre: 'Area name', espForma: 'Shape', circulo: 'Circle', rect: 'Rectangle', poligono: 'Free polygon',
      espColor: 'Colour', espComodin: 'Fallback: guests arriving without a seat on the plan go here (e.g. lounge table)', espQuitar: 'Remove area',
      espNota: 'Drag it to move it; the corner dot (or each polygon vertex) changes its size and shape.', espSug: ['DJ', 'Dance floor', 'Lounge table', 'Bar', 'Stage', 'Dessert table', 'Cake', 'Photobooth', 'Gift table', 'Entrance'],
      dibujar: 'Tap the plan to place each vertex. Tap the first point or “Finish” to close.', terminar: 'Finish', faltanPuntos: 'Place at least 3 points.',
      comodin: 'fallback', sinLugar: 'No seat on the plan', sinLugarN: '{n} arrived without an assigned seat', aComodin: '→ {z}',
      selTool: 'Select', selTip: 'Drag over the plan to pick several tables and areas (with a mouse it also works without this tool)',
      gN: '{n} items selected', gMover: 'Drag them to move them together · arrows = 10 px', gBorrar: 'Delete', gQuitar: 'Deselect',
      gConfirma: 'Delete {m} tables and {z} areas? {p} people will be left without a table (you can undo).',
      verLista: 'see list ▲', ocultarLista: 'see plan ▼', tocaMesa: 'Tap a table on the plan to seat {n}',
      lyT: 'Legend', lyLlego: 'Arrived', lyEspera: 'Not yet', lyNo: 'Replied no', lyLibre: 'Free', asignadosDe: 'of {n} assigned seats'
    }
  };
  var L = TX.es;
  function T(k, v) { var s = L[k] != null ? L[k] : TX.es[k]; return v ? String(s).replace(/\{(\w+)\}/g, function (m, x) { return v[x] != null ? v[x] : m; }) : s; }
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); };

  /* ================================================================ invitaciones, asientos y grupos */
  var TRATO = /^(sr|sra|srta|sres|srs|señor|señora|señorita|senor|senora|senorita|don|doña|dona|dr|dra|ing|lic|mr|mrs|ms|miss|niña|niño|nina|nino|joven|familia|fam)\.?\s+/i;
  /* Acepta la forma del panel (snake_case) y la de recepción (camelCase) */
  function leer(i) {
    return { id: i.id, codigo: i.codigo, nombre: i.nombre || '', categoria: i.categoria || '', asistencia: i.asistencia || '',
      asig: i.pases_asignados != null ? i.pases_asignados : (i.pases || 1), conf: i.pases_confirmados != null ? i.pases_confirmados : i.pasesConfirmados,
      acomp: i.acompanantes || '', mesa: String(i.mesa || '').trim(), ingreso: (i.ingreso_pases != null ? i.ingreso_pases : i.ingresoPases) || 0,
      ingresoF: i.ingreso_fecha || i.ingresoFecha || null };
  }
  /* Nombres de cada asiento de una invitación (v1.3.2). Reglas, en este orden:
       1) Nombres reales escritos en la invitación: «Juan y María Pérez», «Mr. & Mrs. Robert Carter» → uno por asiento
          («Sr. y Sra. Pérez» → «Sr. Pérez» / «Sra. Pérez»).
       2) Acompañantes que escribió el invitado en el RSVP (o que vinieron en la importación): tienen prioridad sobre las etiquetas genéricas.
          Si faltan nombres (información incompleta) se completa con las reglas 3–5; si sobran, se usan los primeros.
       3) Trato después del nombre: «Gino Massa y Sra.» → «Sr…» / «Sra. de Gino Massa» (en inglés: «John Smith and Mrs.» → «Mrs. John Smith»).
       4) Palabra de rol (un asiento): «Sr. Aldo Barrios y esposa» → «Sr. Aldo Barrios» / «Esposa»; «Claudia Ugarte y pareja» → «Pareja».
       5) Palabra colectiva (el resto de asientos): «Sra. Diana Yauri León y familia» (4) → «… / Familiar(1) / Familiar(2) / Familiar(3)»;
          «Familia Tam» (4) → «Familia Tam / Familiar(1) / Familiar(2) / Familiar(3)».
       6) Lo que siga faltando: «Acompañante» (uno) o «Acompañante(1)», «Acompañante(2)»… («Luis Humberto Vargas» (3)).
     Una etiqueta se numera solo si se repite. idioma: el de las etiquetas por defecto (Acompañante / Guest, Familiar / Family member). */
  var SOLO_TRATO = /^(sr|sra|srta|sres|srs|señor|señora|señorita|don|doña|dr|dra|ing|lic|mr|mrs|ms|miss)\.?$/i, TRATO_EN = /^(mr|mrs|ms|miss)\.?$/i;
  var ROL1 = { esposa: 1, esposo: 1, pareja: 1, novia: 1, novio: 1, enamorada: 1, enamorado: 1, prometida: 1, prometido: 1, acompanante: 1, invitado: 1, invitada: 1,
    wife: 1, husband: 1, partner: 1, fiancee: 1, fiance: 1, girlfriend: 1, boyfriend: 1, guest: 1, date: 1, companion: 1, 'plus one': 1, '+1': 1 };
  var COLECTIVO = { familia: 'Familiar', hijos: 'Hijo', hijas: 'Hija', ninos: 'Niño', chicos: 'Hijo', family: 'Family member', kids: 'Child', children: 'Child', sons: 'Son', daughters: 'Daughter' };
  var ETQ = { es: { acomp: 'Acompañante', fam: 'Familiar' }, en: { acomp: 'Guest', fam: 'Family member' } };
  function mayus(t) { t = String(t || '').trim(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function personas(i, idioma) {
    var g = i.asig != null ? i : leer(i), E = ETQ[idioma] || (L === TX.en ? ETQ.en : ETQ.es);
    var n = Math.max(1, g.asistencia === 'si' ? (g.conf || g.asig) : g.asig);
    var ac = String(g.acomp || '').split(/[,;\n]+/).map(function (x) { return x.trim(); }).filter(Boolean);
    var nom = String(g.nombre || '').trim();
    var reales = [], roles = [], colectivo = '';
    /* «Familia Tam», «Family Smith», «Fam. Pérez»: el titular es la familia y el resto, sus familiares */
    if (/^(familia|family|fam\.?)\s+\S/i.test(nom) || /\s+family$/i.test(nom)) { reales = [nom]; colectivo = /^fam(ilia|\.)?\s/i.test(nom) && !/^family/i.test(nom) ? 'Familiar' : 'Family member'; }
    else {
      var partes = nom.split(/\s*(?:,|&|\s+y\s+|\s+e\s+|\s+and\s+)\s*/i).map(function (x) { return x.trim(); }).filter(Boolean);
      var hayNombre = false;
      partes.forEach(function (x, k) {
        var w = norm(x).replace(/[.]/g, '').replace(/^(su|sus|tu|his|her|their|mi)\s+/, '').trim();
        if (SOLO_TRATO.test(x)) {
          if (!hayNombre) { reales.push({ trato: x }); return; }                     // «Sr. y Sra. Pérez»: se completa con el apellido (abajo)
          var base = String(reales.filter(function (r) { return typeof r === 'string'; })[0] || '').replace(TRATO, '').replace(TRATO, '').trim();
          roles.push(TRATO_EN.test(x) ? x + ' ' + base : x + ' de ' + base); return;   // «Gino Massa y Sra.» → «Sra. de Gino Massa»
        }
        if (ROL1[w] || ROL1[w.replace(/\s+/g, ' ')]) { roles.push(mayus(x.replace(/^(su|sus|tu|his|her|their|mi)\s+/i, ''))); return; }
        if (COLECTIVO[w]) { colectivo = COLECTIVO[w]; return; }
        hayNombre = true; reales.push(x);
      });
      /* tratos sueltos al inicio: «Sr. y Sra. Pérez» → «Sr. Pérez» y «Sra. Pérez»; «Mr. & Mrs. Robert Carter» → «Mr. Robert Carter»… */
      var ultimo = reales.filter(function (x) { return typeof x === 'string'; }).pop() || '', apellido = ultimo.replace(TRATO, '').replace(TRATO, '').trim();
      reales = reales.map(function (x) { return typeof x === 'string' ? x : (x.trato + ' ' + apellido).trim(); });
      if (!reales.length) reales = [nom];
    }
    if (colectivo && idioma === 'en' && colectivo === 'Familiar') colectivo = E.fam;
    var nombres = ac.length ? [reales[0]] : reales.slice();
    /* acompañantes escritos (prioridad sobre las etiquetas genéricas); sin repetir a alguien que ya está en el nombre */
    ac.forEach(function (a) { if (!nombres.some(function (x) { return norm(x) === norm(a); })) nombres.push(a); });
    if (!ac.length || nombres.length < n) roles.forEach(function (r) { if (nombres.length < n) nombres.push(r); });
    var faltan = n - nombres.length, etq = colectivo || E.acomp;
    for (var k = 1; k <= faltan; k++) nombres.push(faltan === 1 ? etq : etq + '(' + k + ')');
    return { n: n, nombres: nombres.slice(0, n) };
  }
  function iniciales(nombre) {
    var w = String(nombre || '').replace(TRATO, '').replace(TRATO, '').split(/\s+/).filter(function (x) { return x && !/^(de|del|la|las|los|y)$/i.test(x); });
    return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase();
  }
  function corto(nombre) { var w = String(nombre || '').replace(TRATO, '').replace(TRATO, '').trim().split(/\s+/); return w.length > 2 ? w[0] + ' ' + w[1] : w.join(' '); }
  var IDIOMA_ETQ = { es: 1, esp: 1, espanol: 1, spanish: 1, castellano: 1, en: 1, eng: 1, ingles: 1, english: 1 };
  /* grupo de afinidad = primera etiqueta de la Categoría que no sea de idioma */
  function grupoDe(g) { var e = String(g.categoria || '').split(/[,;]/).map(function (x) { return x.trim(); }).filter(function (x) { return x && !IDIOMA_ETQ[norm(x)]; }); return e[0] || ''; }
  var PALETA = ['#c2410c', '#0f766e', '#7c3aed', '#be185d', '#2563eb', '#65a30d', '#b45309', '#0891b2', '#9333ea', '#dc2626', '#4d7c0f', '#0369a1', '#a21caf', '#15803d', '#ca8a04', '#4338ca'];

  /* ================================================================ geometría */
  var FORMAS = ['redonda', 'rectangular', 'imperial'];
  function radio(m) { return 30 + m.asientos * 3.4; }
  function medida(m) {                                                          // caja de la mesa (sin los asientos)
    if (m.forma === 'redonda') { var r = radio(m); return { w: 2 * r, h: 2 * r }; }
    var lados = m.forma === 'imperial' ? m.asientos - 2 : m.asientos, porLado = Math.max(1, Math.ceil(lados / 2));
    return { w: porLado * 38 + 22, h: 58 };
  }
  /* Posición de cada asiento respecto del centro, en el sentido de las agujas del reloj (empieza arriba) */
  function posiciones(m) {
    var n = m.asientos, out = [], k;
    if (m.forma === 'redonda') {
      var r = radio(m) + 19;
      for (k = 0; k < n; k++) { var a = -Math.PI / 2 + k * 2 * Math.PI / n; out.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, a: a, lado: 'r' }); }
      return out;
    }
    var md = medida(m), cab = m.forma === 'imperial' && n >= 4 ? 1 : 0, lados = n - 2 * cab, arriba = Math.ceil(lados / 2), abajo = lados - arriba;
    var x0 = -md.w / 2 + 30, paso = 38;
    for (k = 0; k < arriba; k++) out.push({ x: x0 + k * paso, y: -md.h / 2 - 17, lado: 't' });
    if (cab) out.push({ x: md.w / 2 + 17, y: 0, lado: 'd' });
    for (k = abajo - 1; k >= 0; k--) out.push({ x: x0 + k * paso + (arriba - abajo) * paso / 2, y: md.h / 2 + 17, lado: 'b' });
    if (cab) out.push({ x: -md.w / 2 - 17, y: 0, lado: 'i' });
    return out;
  }
  /* Arco que une dos asientos vecinos de una misma invitación (vienen juntos) */
  function arcoEntre(m, p, q, k, j) {
    if (m.forma === 'redonda') {
      var r = radio(m) + 19, a1 = p.a, a2 = q.a; if (j === 0 && k === m.asientos - 1) { a2 += 2 * Math.PI; }
      return 'M' + (Math.cos(a1) * r).toFixed(1) + ',' + (Math.sin(a1) * r).toFixed(1) + ' A' + r.toFixed(1) + ',' + r.toFixed(1) + ' 0 0 1 ' + (Math.cos(a2) * r).toFixed(1) + ',' + (Math.sin(a2) * r).toFixed(1);
    }
    return 'M' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ' L' + q.x.toFixed(1) + ',' + q.y.toFixed(1);
  }
  function vecinos(m, k, N) { var j = k + 1; if (j < N) return j; return m.forma === 'redonda' ? 0 : -1; }

  /* SVG de UNA mesa, grande y con nombres (zoom del plano y RSVP del invitado).
     sillas[k] = { txt, nombre, color, clase: 'libre'|'ocupado'|'mio'|'pend'|'baja'|'llego'|'hit', grupo, no }  ·  o = { nombres: bool, ancho, titulo }
     v1.3.2: 'baja' (respondió que no) ya no se tacha ni se cambia por ✕: conserva color e iniciales con BORDE ROJO; no = true agrega el borde
     rojo a cualquier clase (p. ej. «llegó» aunque había dicho que no). */
  function svgMesa(m, sillas, o) {
    o = o || {};
    var pos = posiciones(m), md = medida(m), R = 15, ext = o.nombres ? (o.ext || 128) : 40;
    var minX = -md.w / 2 - ext, maxX = md.w / 2 + ext, minY = -md.h / 2 - (o.nombres ? (m.forma === 'redonda' ? Math.min(ext, 78) : 92) : 40), maxY = md.h / 2 + (o.nombres ? (m.forma === 'redonda' ? Math.min(ext, 78) : 92) : 40);
    var w = maxX - minX, h = maxY - minY, s = '';
    s += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + minX.toFixed(0) + ' ' + minY.toFixed(0) + ' ' + w.toFixed(0) + ' ' + h.toFixed(0) + '" width="100%" style="display:block;max-height:' + (o.alto || 70) + 'vh" role="img" aria-label="' + esc(o.titulo || '') + '">';
    s += m.forma === 'redonda' ? '<circle r="' + (md.w / 2) + '" fill="#fffdf8" stroke="#d9c7a6" stroke-width="2"/>'
      : '<rect x="' + (-md.w / 2) + '" y="' + (-md.h / 2) + '" width="' + md.w + '" height="' + md.h + '" rx="10" fill="#fffdf8" stroke="#d9c7a6" stroke-width="2"/>';
    if (o.titulo) s += '<text y="6" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="' + Math.min(22, md.h * .42) + '" fill="#5b4423">' + esc(o.titulo) + '</text>';
    pos.forEach(function (p, k) { var j = vecinos(m, k, pos.length), a = sillas[k], b = j >= 0 ? sillas[j] : null;
      if (a && b && a.grupo && a.grupo === b.grupo) s += '<path d="' + arcoEntre(m, p, pos[j], k, j) + '" fill="none" stroke="' + (a.color || '#b08d57') + '" stroke-opacity=".55" stroke-width="12" stroke-linecap="round"/>'; });
    pos.forEach(function (p, k) {
      var x = sillas[k] || { clase: 'libre' }, c = x.clase, rojo = c === 'baja' || !!x.no, fill = c === 'libre' ? '#fff' : (x.color || '#b08d57'), st = c === 'libre' ? '#ddd2c0' : rojo ? '#dc2626' : c === 'mio' || c === 'hit' ? '#292524' : '#fff';
      var op = c === 'pend' ? .6 : c === 'ocupado' ? .55 : c === 'baja' ? .7 : 1;
      s += '<g' + (o.clic ? ' data-k="' + k + '" class="s-' + c + '" style="cursor:' + (x.toca === false ? 'not-allowed' : 'pointer') + '"' : '') + '><circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (c === 'mio' || c === 'hit' ? R + 2 : R) + '" fill="' + fill + '" fill-opacity="' + op + '" stroke="' + st + '" stroke-width="' + (rojo ? 3 : c === 'mio' || c === 'hit' ? 3 : 1.5) + '"/>';
      s += '<text x="' + p.x.toFixed(1) + '" y="' + (p.y + 4).toFixed(1) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="10.5" fill="' + (c === 'libre' ? '#c4b8a6' : '#fff') + '">' + esc(c === 'libre' ? (o.sinNumeros ? '' : k + 1) : x.txt || '') + '</text>';
      if (c === 'llego') s += '<circle cx="' + (p.x + 11).toFixed(1) + '" cy="' + (p.y + 11).toFixed(1) + '" r="7" fill="#16a34a" stroke="#fff" stroke-width="1.5"/><text x="' + (p.x + 11).toFixed(1) + '" y="' + (p.y + 14.5).toFixed(1) + '" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">✓</text>';
      if (o.nombres && x.nombre) {
        var lx, ly, anc, rot = 0;
        if (m.forma === 'redonda') { var cs = Math.cos(p.a), sn = Math.sin(p.a), rr = radio(m) + 19 + R + 8; lx = cs * rr; ly = sn * rr + 4; anc = Math.abs(cs) < .3 ? 'middle' : cs > 0 ? 'start' : 'end'; if (Math.abs(cs) < .3) ly += sn > 0 ? 8 : -4; }
        else if (p.lado === 't') { lx = p.x; ly = p.y - R - 6; anc = 'start'; rot = -55; }
        else if (p.lado === 'b') { lx = p.x; ly = p.y + R + 6; anc = 'end'; rot = -55; }
        else { lx = p.x + (p.lado === 'd' ? R + 6 : -R - 6); ly = p.y + 4; anc = p.lado === 'd' ? 'start' : 'end'; }
        var nom = String(x.nombre); if (nom.length > 26) nom = nom.slice(0, 25) + '…';
        s += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anc + '"' + (rot ? ' transform="rotate(' + rot + ' ' + lx.toFixed(1) + ' ' + ly.toFixed(1) + ')"' : '') +
          ' font-family="system-ui,sans-serif" font-size="11" font-weight="' + (c === 'mio' || c === 'hit' ? 800 : 500) + '" fill="' + (rojo ? '#b91c1c' : c === 'mio' || c === 'hit' ? '#111' : '#44403c') + '">' + esc(nom) + '</text>';
      }
      s += '</g>';
    });
    return s + '</svg>';
  }

  /* ================================================================ plano: leer, completar y validar */
  function normalizarPlano(plano, invs) {
    var P = plano && typeof plano === 'object' ? JSON.parse(JSON.stringify(plano)) : {};
    var mesas = Array.isArray(P.mesas) ? P.mesas.filter(function (m) { return m && m.nombre != null && String(m.nombre).trim(); }) : [];
    mesas.forEach(function (m, k) {
      m.nombre = String(m.nombre).trim(); m.id = m.id || 'm' + k + '-' + Math.random().toString(36).slice(2, 6);
      m.forma = FORMAS.indexOf(m.forma) >= 0 ? m.forma : 'redonda'; m.asientos = Math.max(2, Math.min(30, parseInt(m.asientos, 10) || 10));
      m.x = isFinite(+m.x) ? +m.x : 0; m.y = isFinite(+m.y) ? +m.y : 0;
    });
    var porNombre = {}; mesas.forEach(function (m) { porNombre[norm(m.nombre)] = m; });
    var nuevas = [];
    invs.forEach(function (g) { if (g.mesa && !porNombre[norm(g.mesa)]) { var m = { id: 'm-' + norm(g.mesa).replace(/\W+/g, '') + '-' + nuevas.length, nombre: g.mesa, forma: 'redonda', asientos: 10, x: 0, y: 0, nueva: true }; porNombre[norm(g.mesa)] = m; mesas.push(m); nuevas.push(m); } });
    nuevas.sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es', { numeric: true }); });
    return { v: 1, mesas: mesas, orden: P.orden && typeof P.orden === 'object' ? P.orden : {}, porNombre: porNombre, zonas: normalizarZonas(P.zonas) };
  }
  /* v1.3.2 · espacios reservados (DJ, pista, barra, lounge…). Un plano sin «zonas» (v1.3.1) se lee igual: lista vacía. */
  var FORMAS_Z = ['circulo', 'rect', 'poligono'], COLORES_Z = ['#0f766e', '#7c3aed', '#be185d', '#b45309', '#2563eb', '#57534e'];
  function normalizarZonas(zs) {
    return (Array.isArray(zs) ? zs : []).filter(function (z) { return z && String(z.nombre || '').trim(); }).map(function (z, k) {
      var f = FORMAS_Z.indexOf(z.forma) >= 0 ? z.forma : 'rect', o = { id: z.id || 'z' + k + '-' + Math.random().toString(36).slice(2, 6), nombre: String(z.nombre).trim().slice(0, 40), forma: f,
        x: isFinite(+z.x) ? +z.x : 300, y: isFinite(+z.y) ? +z.y : 300, w: Math.max(40, +z.w || 160), h: Math.max(40, +z.h || 110), color: /^#[0-9a-f]{6}$/i.test(z.color) ? z.color : COLORES_Z[0], comodin: !!z.comodin };
      if (f === 'circulo') o.h = o.w;
      if (f === 'poligono') { o.pts = (Array.isArray(z.pts) ? z.pts : []).filter(function (p) { return Array.isArray(p) && isFinite(+p[0]) && isFinite(+p[1]); }).map(function (p) { return [+p[0], +p[1]]; }); if (o.pts.length < 3) { o.forma = 'rect'; delete o.pts; } }
      return o;
    });
  }
  function cajaZona(z) {                                                       // límites de un espacio (relativos al plano)
    if (z.forma !== 'poligono') return { x0: z.x - z.w / 2, y0: z.y - z.h / 2, x1: z.x + z.w / 2, y1: z.y + z.h / 2 };
    var xs = z.pts.map(function (p) { return z.x + p[0]; }), ys = z.pts.map(function (p) { return z.y + p[1]; });
    return { x0: Math.min.apply(0, xs), y0: Math.min.apply(0, ys), x1: Math.max.apply(0, xs), y1: Math.max.apply(0, ys) };
  }
  function svgZonas(zonas, edicion, contar) {                                 // capa de espacios (debajo de las mesas)
    return zonas.map(function (z) {
      var forma, c = z.color, sw = z.comodin ? ' stroke-dasharray="10 6"' : '', comun = ' fill="' + c + '" fill-opacity=".1" stroke="' + c + '" stroke-opacity=".7" stroke-width="2.5"' + sw;
      if (z.forma === 'circulo') forma = '<circle cx="' + z.x + '" cy="' + z.y + '" r="' + z.w / 2 + '"' + comun + '/>';
      else if (z.forma === 'rect') forma = '<rect x="' + (z.x - z.w / 2) + '" y="' + (z.y - z.h / 2) + '" width="' + z.w + '" height="' + z.h + '" rx="14"' + comun + '/>';
      else forma = '<polygon points="' + z.pts.map(function (p) { return (z.x + p[0]).toFixed(1) + ',' + (z.y + p[1]).toFixed(1); }).join(' ') + '"' + comun + '/>';
      var n = contar ? contar(z) : 0, txt = '<text x="' + z.x + '" y="' + (z.y + 6) + '" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="18" fill="' + c + '">' + esc(z.nombre) + '</text>' +
        (z.comodin ? '<text x="' + z.x + '" y="' + (z.y + 24) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" font-weight="600" letter-spacing="1.5" fill="' + c + '" fill-opacity=".8">' + esc(T('comodin').toUpperCase()) + '</text>' : '') +
        (n ? '<g><circle cx="' + (z.x + 0) + '" cy="' + (z.y - 30) + '" r="15" fill="#16a34a"/><text x="' + z.x + '" y="' + (z.y - 25.5) + '" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="800" fill="#fff">+' + n + '</text></g>' : '');
      var asas = '';
      if (edicion) {
        if (z.forma === 'poligono') asas = z.pts.map(function (p, k) { return '<circle class="za" data-zv="' + k + '" data-zid="' + esc(z.id) + '" cx="' + (z.x + p[0]).toFixed(1) + '" cy="' + (z.y + p[1]).toFixed(1) + '" r="7" fill="#fff" stroke="' + c + '" stroke-width="2.5"/>'; }).join('');
        else { var b = cajaZona(z), ax = z.forma === 'circulo' ? z.x + z.w / 2 * Math.SQRT1_2 : b.x1, ay = z.forma === 'circulo' ? z.y + z.w / 2 * Math.SQRT1_2 : b.y1; asas = '<circle class="za" data-zh="1" data-zid="' + esc(z.id) + '" cx="' + ax.toFixed(1) + '" cy="' + ay.toFixed(1) + '" r="8" fill="#fff" stroke="' + c + '" stroke-width="2.5"/>'; }
      }
      return '<g class="zona' + (z.comodin ? ' comodin' : '') + '" data-zona="' + esc(z.id) + '">' + forma + txt + '</g>' + asas;
    }).join('');
  }
  function icono(t) { var P = window.PYD || {}; return P.iconoPlano ? P.iconoPlano(t) : '<span aria-hidden="true">▦</span>'; }
  function acomodar(mesas) {                                                    // en cuadrícula las mesas que no tienen lugar
    var sinLugar = mesas.filter(function (m) { return m.nueva || (!m.x && !m.y); });
    if (!sinLugar.length) return;
    var ocupadas = mesas.filter(function (m) { return sinLugar.indexOf(m) < 0; }), y0 = ocupadas.reduce(function (s, m) { return Math.max(s, m.y + 140); }, 0);
    var col = 6, k = 0;
    sinLugar.forEach(function (m) { m.x = 150 + (k % col) * 230; m.y = Math.max(y0, 0) + 150 + Math.floor(k / col) * 230; delete m.nueva; k++; });
  }

  /* ================================================================ estilos */
  var CSS = '\
:host{all:initial}\
.m{position:fixed;inset:0;z-index:2147483500;display:flex;flex-direction:column;background:#f5f3ef;color:#292524;font:400 14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-font-smoothing:antialiased}\
.m *{box-sizing:border-box}.m [hidden]{display:none!important}\
.cab{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 14px;background:#fff;border-bottom:1px solid #e7e5e4}\
@media (max-width:1500px){.cab .ocl{display:none}}\
.cab .logo{height:40px;width:auto;max-width:72px;flex:none;display:block;object-fit:contain}.cab .sep{align-self:stretch;width:1px;margin:2px 6px 2px 2px;background:#d6d3d1;flex:none}\
.vivo .cab .logo{height:46px;max-width:none}\
.cab h1{margin:0;font:italic 700 22px/1.1 Georgia,serif;color:#7a5c2e}.cab .stats{display:flex;gap:6px;flex-wrap:wrap;margin-right:auto}\
.chip{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;background:#f5f0e6;color:#6d5434;font-size:12.5px;white-space:nowrap}\
.chip b{font-variant-numeric:tabular-nums}.chip.ok{background:#e7f5ea;color:#2f6b3a}.chip.al{background:#fdecea;color:#a1352a}\
.b{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;background:#fff;color:#44403c;box-shadow:inset 0 0 0 1px #d6d3d1;font-size:13.5px;font-weight:500;white-space:nowrap}\
.b:hover{background:#fafaf9}.b:focus-visible{outline:2px solid #b08d57;outline-offset:2px}.b.p{background:#b08d57;color:#fff;box-shadow:none}.b.p:hover{background:#9a7846}\
.b[disabled]{opacity:.45;cursor:default}.b.punto::after{content:"";width:7px;height:7px;border-radius:50%;background:#e11d48}\
.cuerpo{flex:1;min-height:0;display:flex}\
.lado{width:300px;flex:none;display:flex;flex-direction:column;background:#fff;border-right:1px solid #e7e5e4;min-height:0;min-width:0}\
.lado .top{padding:10px;display:grid;gap:6px;border-bottom:1px solid #f0eeec;min-width:0}\
.lado input[type=search]{all:unset;box-sizing:border-box;display:block;width:100%;min-width:0;padding:8px 10px;border-radius:10px;box-shadow:inset 0 0 0 1px #d6d3d1;font-size:14px;background:#fff}\
.lado input[type=search]:focus{box-shadow:inset 0 0 0 2px #b08d57}\
.lado label{display:flex;align-items:center;gap:6px;font-size:12.5px;color:#57534e}\
.selinfo{height:18px;font-size:12px;color:#7a5c2e;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden}.selinfo span{overflow:hidden;text-overflow:ellipsis}.selinfo button{all:unset;cursor:pointer;color:#b3402f;font-weight:600}\
.leyenda{display:flex;flex-wrap:wrap;gap:4px;padding:6px 10px;border-bottom:1px solid #f0eeec;max-height:96px;overflow:auto}\
.leyenda button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border-radius:999px;font-size:11.5px;background:#fafaf9;box-shadow:inset 0 0 0 1px #e7e5e4}\
.leyenda button i{width:9px;height:9px;border-radius:50%;background:var(--c)}.leyenda button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--c);background:#fff}\
.ubicar{flex:1;overflow:auto;padding:8px 10px 20px;display:flex;flex-direction:column;gap:6px;min-width:0}.ubicar.sobre{background:#fdf6e8}\
.grupo{margin:8px 2px 2px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#a8a29e}\
.grupo.hits{color:#be185d}\
.inv{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:12px;background:#fafaf9;box-shadow:inset 0 0 0 1px #e7e5e4;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;min-width:0}\
.inv:hover{background:#f5f0e6}.inv.sel{box-shadow:inset 0 0 0 2px #b08d57;background:#fbf4e6}.inv.pend{opacity:.75}.inv.no{opacity:.6;text-decoration:line-through}\
.inv.hit{cursor:pointer;background:#fdf2f8;box-shadow:inset 0 0 0 1px #fbcfe8}\
.inv .pts{display:flex;gap:2px;flex:none}.inv .pts i{width:9px;height:9px;border-radius:50%;background:var(--c)}\
.inv .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}.inv .n{font-size:12px;color:#78716c;white-space:nowrap}\
.vacio{margin:24px 8px;text-align:center;color:#78716c}\
.aviso{margin:8px 10px 0;padding:8px 10px;border-radius:10px;background:#fdecea;color:#8f2d22;font-size:12.5px;display:grid;gap:6px}\
.lienzo{position:relative;flex:1;min-width:0;overflow:auto;background:radial-gradient(circle,#e7e2d9 1px,transparent 1.2px) 0 0/22px 22px;touch-action:pan-x pan-y}\
.escala{position:relative;transform-origin:0 0}\
.mesa{position:absolute;transform:translate(-50%,-50%)}\
.arcos{position:absolute;left:50%;top:50%;overflow:visible;pointer-events:none}\
.tabla{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;background:#fffdf8;box-shadow:0 1px 0 #fff inset,0 6px 18px rgba(87,64,30,.13),inset 0 0 0 1.5px #d9c7a6;transition:box-shadow .2s,background .2s}\
.tabla.redonda{border-radius:50%}.tabla.rectangular,.tabla.imperial{border-radius:12px}\
.mesa.sobre .tabla{background:#fbf1dc;box-shadow:0 0 0 4px rgba(176,141,87,.35),0 8px 24px rgba(87,64,30,.2)}\
.mesa.llena .tabla{box-shadow:0 0 0 3px #86c59a,0 6px 18px rgba(87,64,30,.13)}.mesa.exceso .tabla{box-shadow:0 0 0 3px #e57366}\
.mesa.conhit .tabla{box-shadow:0 0 0 4px #f9a8d4,0 6px 18px rgba(87,64,30,.13)}\
.etq{all:unset;cursor:pointer;text-align:center;line-height:1.1;padding:4px 6px;border-radius:8px;touch-action:none;user-select:none;-webkit-user-select:none}\
.etq b{display:block;font:italic 700 17px/1.05 Georgia,serif;color:#5b4423}.etq small{display:block;margin-top:2px;font-size:11px;color:#8a7f75;font-variant-numeric:tabular-nums}\
.etq:hover{background:rgba(176,141,87,.1)}\
.as{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;display:grid;place-items:center;font:700 10.5px/1 system-ui,sans-serif;color:#fff;background:var(--c);box-shadow:0 2px 5px rgba(0,0,0,.18);cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;transition:transform .15s,opacity .2s}\
.as.libre{background:#fff;color:#c4b8a6;box-shadow:inset 0 0 0 1.5px #ddd2c0;cursor:default}.as.pend{opacity:.62;outline:2px dashed var(--c);outline-offset:1px}\
.as.baja{opacity:.72;outline:none}.as.rojo{box-shadow:0 0 0 3px #dc2626,0 2px 5px rgba(0,0,0,.18)}.as.rojo.hit,.as.rojo.sel{box-shadow:0 0 0 3px #dc2626,0 0 0 6px #ec4899}\
.zonas{position:absolute;left:0;top:0;overflow:visible}.zonas .zona{cursor:grab;touch-action:none}.zonas .za{cursor:nwse-resize;touch-action:none}.lectura .zonas,.vivo .zonas{pointer-events:none}\
.zonas .zona:hover>:first-child{fill-opacity:.18}.zonas .borrador{pointer-events:none}\
.dibujo{position:absolute;left:50%;top:12px;z-index:6;transform:translateX(-50%);display:flex;align-items:center;gap:8px;max-width:calc(100% - 24px);padding:8px 10px 8px 14px;border-radius:14px;background:#292524;color:#fff;font-size:13px;box-shadow:0 10px 30px rgba(0,0,0,.25)}\
.dibujo .b{padding:5px 10px}.lienzo.dibujando{cursor:crosshair}\
.lazo{position:absolute;z-index:5;border:1.5px dashed #b08d57;background:rgba(176,141,87,.1);border-radius:4px;pointer-events:none}.lienzo.lazoon{cursor:crosshair;touch-action:none}\
.mesa.gsel>.tabla{outline:3px dashed #b08d57;outline-offset:10px}.mesa.gsel .etq{cursor:move}.zona.gsel>:first-child{stroke-dasharray:8 5;stroke-width:4;fill-opacity:.22}\
.cuerpo{position:relative}.dibujo.grupo{top:auto;bottom:64px}.dibujo.grupo span{white-space:nowrap;line-height:1.25}.dibujo.grupo b,.dibujo.grupo small{text-transform:none;letter-spacing:0;font-weight:700}.dibujo.grupo small{opacity:.75;font-size:11.5px;font-weight:400}.b.on{background:#292524;color:#fff;border-color:#292524}\
.cab h1{display:flex;align-items:center;gap:8px}.cab h1 svg{color:#b08d57}\
.caja .colores{display:flex;gap:6px}.caja .colores button{all:unset;cursor:pointer;width:26px;height:26px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 2px #fff}.caja .colores button[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,0 0 0 2px var(--c)}\
.lyvivo{position:absolute;left:12px;bottom:12px;z-index:3;max-width:min(560px,calc(100% - 150px));display:flex;flex-wrap:wrap;gap:4px 12px;padding:9px 12px;border-radius:14px;background:rgba(255,255,255,.94);box-shadow:0 6px 20px rgba(0,0,0,.12);font-size:12.5px;color:#44403c}\
.lyvivo b{width:100%;font-size:10.5px;letter-spacing:.16em;text-transform:uppercase;color:#a8a29e}.lyvivo span{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}\
.lyvivo i{width:12px;height:12px;border-radius:50%;background:var(--c);flex:none}.lyvivo i.ok{background:#16a34a;color:#fff;font:700 8px/12px system-ui;text-align:center;font-style:normal}\
.lyvivo i.esp{background:#d6d3d1}.lyvivo i.no{background:#fff;box-shadow:inset 0 0 0 2.5px #dc2626}.lyvivo i.cm{border-radius:3px;background:transparent;box-shadow:inset 0 0 0 2px #0f766e;border:0}\
.marcador .extra{font-size:13px;color:#b45309;font-weight:600}\
.as.sobre{transform:scale(1.28);box-shadow:0 0 0 3px #b08d57}.as.sel{transform:scale(1.2);box-shadow:0 0 0 3px #292524}\
.as.hit{transform:scale(1.25);box-shadow:0 0 0 3px #fff,0 0 0 6px #ec4899;z-index:2;animation:late 1.6s ease-in-out infinite}@keyframes late{50%{box-shadow:0 0 0 3px #fff,0 0 0 9px rgba(236,72,153,.45)}}\
.escala.atenua .as:not(.hit):not(.libre){opacity:.28}.escala.atenua .arcos{opacity:.25}\
.escala.cat .as:not(.encat):not(.libre){opacity:.22}.escala.cat .arcos path:not(.encat){opacity:.15}\
.as.llego::after{content:"✓";position:absolute;right:-4px;bottom:-4px;width:14px;height:14px;border-radius:50%;background:#16a34a;color:#fff;font-size:9px;display:grid;place-items:center}\
.as.sep{box-shadow:0 0 0 2px #f59e0b}\
.pop{animation:pop .45s cubic-bezier(.3,1.6,.5,1)}@keyframes pop{0%{transform:scale(.3)}100%{transform:scale(1)}}\
.mesa.no{animation:no .4s}@keyframes no{20%,60%{transform:translate(calc(-50% - 7px),-50%)}40%,80%{transform:translate(calc(-50% + 7px),-50%)}}\
.fantasma{position:fixed;z-index:10;pointer-events:none;padding:6px 10px;border-radius:999px;background:#292524;color:#fff;font-size:13px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.3);transform:translate(-50%,-130%);white-space:nowrap}\
.zoom{position:absolute;right:12px;bottom:12px;display:flex;gap:4px;z-index:3}.zoom .b{padding:6px 10px;background:rgba(255,255,255,.95)}\
.tip{position:fixed;z-index:11;pointer-events:none;padding:5px 9px;border-radius:8px;background:#292524;color:#fff;font-size:12.5px;white-space:nowrap;transform:translate(-50%,-140%)}\
.toast{position:fixed;left:50%;bottom:22px;z-index:12;transform:translateX(-50%);max-width:92vw;padding:10px 14px;border-radius:12px;background:#292524;color:#fff;font-size:13.5px;box-shadow:0 10px 30px rgba(0,0,0,.25);animation:sube .25s ease}\
@keyframes sube{from{opacity:0;transform:translate(-50%,10px)}}\
.velo{position:absolute;inset:0;z-index:8;display:grid;place-items:center;background:rgba(41,37,36,.45);padding:12px}\
.caja{width:min(100%,720px);max-height:100%;overflow:auto;background:#fff;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.35);padding:14px 16px;display:grid;gap:10px}\
.caja.chica{width:min(100%,380px)}\
.caja .ct{display:flex;align-items:center;gap:8px}.caja h2{margin:0;font:italic 700 24px/1.1 Georgia,serif;color:#5b4423;flex:1}\
.caja label{display:grid;gap:3px;font-size:12.5px;color:#57534e}.caja label.chk{display:flex;align-items:center;gap:8px}\
.caja input[type=number],.caja input[type=text],.caja select{all:unset;box-sizing:border-box;padding:8px 10px;border-radius:9px;box-shadow:inset 0 0 0 1px #d6d3d1;font-size:14px;background:#fff}\
.caja .nota{margin:0;font-size:12px;color:#78716c}.caja .err{color:#b3402f;font-size:12px;margin:0;min-height:0}.caja .fila{display:flex;gap:6px;justify-content:flex-end;flex-wrap:wrap}\
.caja .lienzo-z{background:radial-gradient(circle,#efe9de 1px,transparent 1.2px) 0 0/18px 18px;border-radius:14px;padding:6px}\
.caja .lienzo-z svg g{cursor:pointer}\
.ayuda{margin:0;padding:10px 14px;background:#fbf6ea;border-bottom:1px solid #efe3c6;font-size:12.5px;color:#5b4a33;display:grid;gap:3px}\
canvas.confeti{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:13}\
.vivo .lado{display:none}.vivo .cab{padding:10px 18px}\
.marcador{display:flex;align-items:baseline;gap:8px;margin-right:auto}.marcador b{font:800 34px/1 system-ui,sans-serif;color:#15803d;font-variant-numeric:tabular-nums}.marcador span{color:#57534e;font-size:15px}\
.marcador .barra{width:180px;height:10px;border-radius:9px;background:#e7e5e4;overflow:hidden;align-self:center}.marcador .barra i{display:block;height:100%;background:#16a34a;transition:width 1s ease}\
.reloj{font:700 20px/1 system-ui,sans-serif;color:#44403c;font-variant-numeric:tabular-nums}\
.llegadas{width:330px;flex:none;background:#1c1917;color:#fff;display:flex;flex-direction:column;min-height:0}\
.llegadas h3{margin:0;padding:14px 16px 8px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#a8a29e}\
.llegadas ol{list-style:none;margin:0;padding:0 10px 14px;overflow:auto;display:flex;flex-direction:column;gap:6px}\
.llegadas li{display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;align-items:center;padding:9px 10px;border-radius:12px;background:#292524}\
.llegadas li.nuevo{animation:entra .7s cubic-bezier(.2,.8,.2,1);background:#14532d}@keyframes entra{from{opacity:0;transform:translateY(-14px) scale(.96)}}\
.llegadas li i{width:12px;height:12px;border-radius:50%;background:var(--c)}.llegadas li b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\
.llegadas li span{font-size:12.5px;color:#d6d3d1;grid-column:2}.llegadas li time{grid-row:1/3;grid-column:3;font:700 14px system-ui;color:#86efac;font-variant-numeric:tabular-nums}\
.vivo .as.hit{transform:scale(1.7);z-index:3}.vivo .as:not(.llego):not(.libre){opacity:.38}.vivo .as.llego{opacity:1}.vivo .as.recien{animation:recien 1.6s ease 2}@keyframes recien{30%{transform:scale(1.8);box-shadow:0 0 0 10px rgba(22,163,74,.35)}}\
.bienvenida{position:absolute;left:50%;top:18px;z-index:14;transform:translateX(-50%);padding:14px 22px;border-radius:18px;background:#14532d;color:#fff;box-shadow:0 20px 50px rgba(0,0,0,.35);text-align:center;animation:baja .5s cubic-bezier(.2,.8,.2,1)}\
.bienvenida small{display:block;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#bbf7d0}.bienvenida b{display:block;font:italic 700 28px/1.15 Georgia,serif;margin-top:4px}.bienvenida span{display:block;margin-top:4px;font-size:15px;color:#dcfce7}\
@keyframes baja{from{opacity:0;transform:translate(-50%,-20px)}}\
@media (max-width:760px){.cuerpo{flex-direction:column-reverse}.lectura .lado{height:30%}.lado{width:auto;height:38%;border-right:0;border-top:1px solid #e7e5e4}.cab h1{font-size:18px}.oculta-movil{display:none}.llegadas{width:auto;height:35%}.vivo .cuerpo{flex-direction:column}}\
.asa{display:none}.tipsel{display:none}\
@media (max-width:760px){\
.m:not(.vivo) .cab{gap:6px;padding:6px 10px}.m:not(.vivo) .cab .b{padding:6px 10px;font-size:13px}.m:not(.vivo) .cab h1{font-size:16px}.m:not(.vivo) .cab .logo,.m:not(.vivo) .cab .sep{display:none}\
.m:not(.vivo):not(.lectura) .cuerpo{display:block;position:relative}.m:not(.vivo):not(.lectura) .lienzo{position:absolute;inset:0}\
.m:not(.vivo):not(.lectura) .lado{position:absolute;left:0;right:0;bottom:0;z-index:6;height:min(64%,520px);border-top:0;border-radius:18px 18px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.18);transform:translateY(calc(100% - 54px));transition:transform .28s cubic-bezier(.2,.8,.2,1)}\
.m.hoja .lado{transform:none!important}\
.asa{display:flex;align-items:center;justify-content:center;gap:8px;flex:none;height:54px;width:100%;border:0;background:none;font:700 14px/1.2 system-ui,sans-serif;color:#292524;cursor:pointer}\
.asa i{position:absolute;top:7px;left:50%;width:42px;height:5px;margin-left:-21px;border-radius:5px;background:#d6d3d1}.asa b{color:#b45309}\
.m:not(.vivo):not(.lectura) .zoom{bottom:66px}.zoom .b{min-width:42px;min-height:40px}\
.tipsel{position:absolute;left:10px;right:10px;top:10px;z-index:5;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;background:#292524;color:#fff;font:600 13.5px/1.3 system-ui,sans-serif;box-shadow:0 10px 26px rgba(0,0,0,.25)}\
.tipsel[hidden]{display:none}.tipsel button{all:unset;cursor:pointer;flex:none;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.16)}\
.lectura .asa{display:none}}\
';

  /* ================================================================ confeti (pequeño, para «¡todos tienen mesa!») */
  function confeti(raiz) {
    var cv = document.createElement('canvas'); cv.className = 'confeti'; raiz.querySelector('.m').appendChild(cv);
    var ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, P = [], col = ['#b08d57', '#e11d48', '#16a34a', '#0ea5e9', '#f59e0b', '#a855f7'];
    for (var i = 0; i < 140; i++) P.push({ x: W / 2, y: H * .4, vx: (Math.random() - .5) * 18, vy: -Math.random() * 18 - 4, r: 3 + Math.random() * 4, c: col[i % col.length], a: 0, va: (Math.random() - .5) * .3 });
    var t0 = performance.now();
    (function paso(t) {
      var dt = Math.min(2, (t - t0) / 16.7); t0 = t; ctx.clearRect(0, 0, W, H); var vivos = 0;
      P.forEach(function (p) { p.vy += .55 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va; if (p.y < H + 20) vivos++; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
      if (vivos && cv.isConnected) requestAnimationFrame(paso); else cv.remove();
    })(t0);
  }

  /* ================================================================ abrir */
  function abrir(opts) {
    opts = opts || {}; L = TX[opts.idioma] || TX.es;
    var vivo = !!opts.vivo, lectura = !!opts.soloLectura || vivo, proyecto = opts.proyecto || {};
    var G = (opts.invitados || []).map(leer).filter(function (g) { return g.codigo; });
    var porCod = {}; G.forEach(function (g) { porCod[g.codigo] = g; g.mesa0 = g.mesa; g.p = personas(g); });
    var PL = normalizarPlano((proyecto.tarjeta || {}).mesas, G);
    var mesas = PL.mesas, zonas = PL.zonas; acomodar(mesas);
    var orden = {};                                                             // nombre de mesa → [ 'COD.k' | null, … ]
    var st = { pend: false, no: false, q: '', zoom: 1, sel: null, cat: '', sucio: false, hist: [], guardando: false, celebrado: false, dibujo: null, grupo: null, lazo: false };

    /* ---------- grupos de afinidad y colores (el más numeroso recibe el primer color) */
    var GRUPOS = {}, colorDe = {};
    G.forEach(function (g) { var k = grupoDe(g) || ''; (GRUPOS[k] = GRUPOS[k] || { nombre: k || T('sinGrupo'), n: 0 }).n += g.p.n; g.grupo = k; });
    Object.keys(GRUPOS).sort(function (a, b) { return (a === '') - (b === '') || GRUPOS[b].n - GRUPOS[a].n; }).forEach(function (k, i) { colorDe[k] = k === '' ? '#a8a29e' : PALETA[i % PALETA.length]; });
    var col = function (g) { return colorDe[g.grupo] || '#a8a29e'; };

    /* ---------- reconstruye el orden de cada mesa a partir de lo guardado y de invitados.mesa.
       Quien tiene mesa la conserva aunque haya cambiado a «no» (su asiento queda marcado ✕ hasta liberarlo). */
    function reconstruir(guardado) {
      orden = {};
      mesas.forEach(function (m) {
        var prev = (guardado && guardado[m.nombre]) || [], arr = new Array(m.asientos).fill(null), puestos = {};
        prev.forEach(function (s, k) {
          if (!s || k >= m.asientos) return; var c = String(s).split('.'), g = porCod[c[0]], j = +c[1];
          if (g && norm(g.mesa) === norm(m.nombre) && j >= 1 && j <= g.p.n && !puestos[s]) { arr[k] = s; puestos[s] = 1; }
        });
        orden[m.nombre] = arr;
        G.forEach(function (g) {
          if (norm(g.mesa) !== norm(m.nombre)) return;
          var faltan = []; for (var j = 1; j <= g.p.n; j++) if (!puestos[g.codigo + '.' + j]) faltan.push(g.codigo + '.' + j);
          if (!faltan.length) return;
          var k0 = bloqueLibre(m, faltan.length);
          if (k0 < 0) { while (libres(m) < faltan.length) { m.asientos++; arr.push(null); } k0 = bloqueLibre(m, faltan.length); if (k0 < 0) k0 = 0; }
          sentar(m, faltan, k0);
        });
      });
    }
    function libres(m) { return orden[m.nombre].filter(function (x) { return !x; }).length; }
    function ocupados(m) { return orden[m.nombre].filter(Boolean).length; }
    function bloqueLibre(m, n, desde) {
      var a = orden[m.nombre], N = a.length, circ = m.forma === 'redonda';
      for (var s = 0; s < N; s++) {
        var k0 = ((desde || 0) + s) % N, ok = true;
        for (var j = 0; j < n; j++) { var k = k0 + j; if (k >= N) { if (!circ) { ok = false; break; } k %= N; } if (a[k]) { ok = false; break; } }
        if (ok) return k0;
      }
      return -1;
    }
    function sentar(m, lista, k0) {
      var a = orden[m.nombre], N = a.length, k = k0;
      lista.forEach(function (s) { var vueltas = 0; while (a[k % N] && vueltas < N) { k++; vueltas++; } a[k % N] = s; k++; });
    }
    function quitar(g) { Object.keys(orden).forEach(function (n) { orden[n] = orden[n].map(function (s) { return s && s.split('.')[0] === g.codigo ? null : s; }); }); }
    function enZona(x, y, r) { return zonas.some(function (z) { var b = cajaZona(z); return x + r > b.x0 && x - r < b.x1 && y + r > b.y0 && y - r < b.y1; }); }
    function zonaDe(id) { return zonas.filter(function (z) { return z.id === id; })[0]; }
    function comodines() { return zonas.filter(function (z) { return z.comodin; }); }
    /* llegaron sin lugar en el plano (sin mesa, o con una mesa que no existe): personas que «van al comodín» */
    function sinLugar(g) { return g.ingreso > 0 && !(g.mesa && mesaDe(g.mesa)); }
    function contarComodin(z) { var cs = comodines(); if (!cs.length || cs[0] !== z) return 0; return G.reduce(function (s, g) { return s + (sinLugar(g) ? g.ingreso : 0); }, 0); }
    function mesaDe(nombre) { return PL.porNombre[norm(nombre)] || mesas.filter(function (m) { return norm(m.nombre) === norm(nombre); })[0]; }
    function asientosDe(g) { return (orden[g.mesa] || []).map(function (x, k) { return x && x.split('.')[0] === g.codigo ? k + 1 : 0; }).filter(Boolean); }
    function elegible(g) { return g.asistencia === 'si' || (st.pend && !g.asistencia) || (st.no && g.asistencia === 'no'); }

    /* ---------- historial para «Deshacer» */
    function foto() { return JSON.stringify({ mesas: mesas, orden: orden, zonas: zonas, asig: G.map(function (g) { return [g.codigo, g.mesa]; }) }); }
    function guardarFoto() { st.hist.push(foto()); if (st.hist.length > 60) st.hist.shift(); }
    function deshacer() {
      var f = st.hist.pop(); if (!f) return; f = JSON.parse(f);
      mesas.length = 0; f.mesas.forEach(function (m) { mesas.push(m); }); PL.porNombre = {}; mesas.forEach(function (m) { PL.porNombre[norm(m.nombre)] = m; });
      st.grupo = null; orden = f.orden; zonas.length = 0; (f.zonas || []).forEach(function (z) { zonas.push(z); }); f.asig.forEach(function (x) { if (porCod[x[0]]) porCod[x[0]].mesa = x[1]; }); marcar(); pintar();
    }
    function marcar() { st.sucio = true; }

    /* ---------- acciones */
    function asignar(g, m, k0, silencio, sinFoto) {
      var n = g.p.n, mismos = 0;
      orden[m.nombre].forEach(function (s) { if (s && s.split('.')[0] === g.codigo) mismos++; });
      if (libres(m) + mismos < n) { if (!silencio) { aviso(T('noCaben', { n: libres(m) })); sacudir(m); } return false; }
      if (!sinFoto) guardarFoto();
      quitar(g); g.mesa = m.nombre;
      var lista = []; for (var j = 1; j <= n; j++) lista.push(g.codigo + '.' + j);
      var b = k0 != null && !orden[m.nombre][k0] && bloqueLibre(m, n, k0) === k0 ? k0 : bloqueLibre(m, n, k0 || 0);
      sentar(m, lista, b >= 0 ? b : (k0 || 0));
      marcar(); return true;
    }
    /* varias invitaciones a la vez (selección con Ctrl/⌘): una tras otra mientras quepan */
    function asignarVarias(cods, m) {
      guardarFoto(); var a = 0, b = 0;
      cods.map(function (c) { return porCod[c]; }).filter(Boolean).sort(function (x, y) { return y.p.n - x.p.n; }).forEach(function (g) { if (asignar(g, m, null, true, true)) a++; else b++; });
      if (b) { aviso(T('noCabenVarios', { a: a, b: b })); sacudir(m); }
      if (!a) st.hist.pop();
      return a > 0;
    }
    function desasignar(g) { guardarFoto(); quitar(g); g.mesa = ''; marcar(); }
    function intercambiar(m, ka, kb) { if (ka < 0 || kb < 0 || ka === kb) return; guardarFoto(); var a = orden[m.nombre], x = a[ka]; a[ka] = a[kb]; a[kb] = x; marcar(); }
    function moverAsiento(s, mDest, kDest) {
      var g = porCod[s.split('.')[0]], mOri = mesaDe(g.mesa);
      if (mOri === mDest) { intercambiar(mOri, orden[mOri.nombre].indexOf(s), kDest); return true; }
      var otro = orden[mDest.nombre][kDest], h = otro && porCod[otro.split('.')[0]];
      if (h && h !== g && h.p.n === g.p.n) {                                  // dos invitaciones del mismo tamaño: cambian de mesa entre sí
        guardarFoto();
        var ka = [], kb = []; orden[mOri.nombre].forEach(function (x, k) { if (x && x.split('.')[0] === g.codigo) ka.push(k); }); orden[mDest.nombre].forEach(function (x, k) { if (x && x.split('.')[0] === h.codigo) kb.push(k); });
        ka.forEach(function (k, j) { orden[mOri.nombre][k] = h.codigo + '.' + (j + 1); }); kb.forEach(function (k, j) { orden[mDest.nombre][k] = g.codigo + '.' + (j + 1); });
        var t = g.mesa; g.mesa = h.mesa; h.mesa = t; marcar(); return true;
      }
      var ok = asignar(g, mDest, h ? null : kDest);
      if (ok && g.p.n > 1) aviso(T('mismoPase'));
      return ok;
    }
    function nuevaMesa(asientos, sinFoto) {
      if (!sinFoto) guardarFoto();
      var usados = {}; mesas.forEach(function (m) { usados[norm(m.nombre)] = 1; });
      var k = 1; while (usados[String(k)]) k++;
      var n = Math.max(2, Math.min(30, asientos || 10)), m = { id: 'm' + Date.now().toString(36) + k, nombre: String(k), forma: 'redonda', asientos: n, x: 0, y: 0 };
      var maxY = mesas.reduce(function (s, q) { return Math.max(s, q.y); }, 0), fila = mesas.filter(function (q) { return Math.abs(q.y - maxY) < 40; }).length;
      if (!mesas.length) { m.x = 150; m.y = 150; } else if (fila >= 6) { m.x = 150; m.y = maxY + 230; } else { m.x = 150 + fila * 230; m.y = maxY; }
      for (var vuelta = 0; vuelta < 60 && enZona(m.x, m.y, radio(m) + 40); vuelta++) { m.x += 230; if (m.x > 150 + 5 * 230) { m.x = 150; m.y += 230; } }   // v1.3.2: no sobre un espacio reservado
      mesas.push(m); PL.porNombre[norm(m.nombre)] = m; orden[m.nombre] = new Array(n).fill(null); marcar(); return m;
    }

    /* ---------- «Sugerir» (v1.3.1)
       1) por grupo (si se pide): primero los huecos de mesas existentes del mismo grupo; luego MESAS COMPLETAS nuevas para ese grupo
          (una más solo si lo que sobra llena ≥ 60 % de una mesa); 2) lo que sobra de todos los grupos se acomoda donde mejor calce
          (la mesa que quede más llena), creando mesas solo si hace falta; 3) consolidación: las mesas nuevas que quedaron a menos de la
          mitad se reparten en otras y se eliminan. Así no quedan mesas con 1 o 2 personas. */
    function dominante(m) { var c = {}; orden[m.nombre].forEach(function (s) { if (s) { var k = porCod[s.split('.')[0]].grupo; c[k] = (c[k] || 0) + 1; } }); return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; })[0]; }
    function mejorMesa(g, cands) { var mejor = null, holgura = 1e9; cands.forEach(function (m) { var l = libres(m) - g.p.n; if (l >= 0 && l < holgura) { holgura = l; mejor = m; } }); return mejor; }
    function sugerir(C, agrupar, usarExistentes) {
      var falta = G.filter(function (g) { return !g.mesa && elegible(g); });
      if (!falta.length) { aviso(T('nadaQueSugerir')); return; }
      guardarFoto();
      var existentes = usarExistentes ? mesas.slice() : [], nuevas = [], colocadas = 0; var tomadas = {};
      var poner = function (g, m) { if (asignar(g, m, null, true, true)) { colocadas++; return true; } return false; };
      var crear = function (n) { var m = nuevaMesa(Math.max(C, n), true); nuevas.push(m); return m; };
      var bloques = {};
      falta.forEach(function (g) { var k = agrupar ? g.grupo : '*'; (bloques[k] = bloques[k] || []).push(g); });
      var sobra = [];
      Object.keys(bloques).sort(function (a, b) { return bloques[b].reduce(function (s, g) { return s + g.p.n; }, 0) - bloques[a].reduce(function (s, g) { return s + g.p.n; }, 0); }).forEach(function (k) {
        var items = bloques[k].sort(function (a, b) { return b.p.n - a.p.n; }), resto = [];
        items.forEach(function (g) { var m = agrupar ? mejorMesa(g, existentes.filter(function (q) { return ocupados(q) && dominante(q) === k; })) : null; if (!(m && poner(g, m))) resto.push(g); });
        /* v1.3.5: antes de crear mesas nuevas se ocupan las que YA están dibujadas en el plano y siguen vacías (la más grande primero) */
        var total = resto.reduce(function (s, g) { return s + g.p.n; }, 0), propias = [], cap = 0;
        if (usarExistentes) existentes.filter(function (q) { return !ocupados(q) && !tomadas[q.nombre]; }).sort(function (a, b) { return b.asientos - a.asientos; })
          .forEach(function (q) { if (total - cap >= Math.ceil(q.asientos * .6)) { propias.push(q); tomadas[q.nombre] = 1; cap += q.asientos; } });   // casi llena o nada
        var falta2 = Math.max(0, total - cap), cuantas = Math.floor(falta2 / C);
        if (falta2 - cuantas * C >= Math.ceil(C * .6)) cuantas++;
        for (var i = 0; i < cuantas; i++) propias.push(crear(C));
        resto.forEach(function (g) { var m = mejorMesa(g, propias); if (!(m && poner(g, m))) sobra.push(g); });
      });
      sobra.sort(function (a, b) { return b.p.n - a.p.n; }).forEach(function (g) {
        var cands = existentes.concat(nuevas), m = mejorMesa(g, cands.filter(function (q) { return ocupados(q); })) || mejorMesa(g, cands);
        if (!m) m = crear(g.p.n);
        poner(g, m);
      });
      /* consolidación */
      nuevas.slice().sort(function (a, b) { return ocupados(a) - ocupados(b); }).forEach(function (m) {
        if (ocupados(m) === 0 || ocupados(m) >= m.asientos / 2) return;
        var aqui = G.filter(function (g) { return g.mesa === m.nombre; }), otras = existentes.concat(nuevas).filter(function (q) { return q !== m && mesas.indexOf(q) >= 0; });
        var plan = [], libre = {}; otras.forEach(function (q) { libre[q.nombre] = libres(q) + Math.max(0, Math.min(30, C + 2) - q.asientos); });   // «promedio»: una mesa puede crecer hasta C + 2
        var ok = aqui.sort(function (a, b) { return b.p.n - a.p.n; }).every(function (g) {
          var mejor = null, h = 1e9; otras.forEach(function (q) { var l = libre[q.nombre] - g.p.n; if (l >= 0 && l < h) { h = l; mejor = q; } });
          if (!mejor) return false; libre[mejor.nombre] -= g.p.n; plan.push([g, mejor]); return true;
        });
        if (!ok) return;
        plan.forEach(function (x) { var q = x[1]; while (libres(q) < x[0].p.n) { q.asientos++; orden[q.nombre].push(null); } asignar(x[0], q, null, true, true); });
        delete orden[m.nombre]; delete PL.porNombre[norm(m.nombre)]; mesas.splice(mesas.indexOf(m), 1); nuevas.splice(nuevas.indexOf(m), 1);
      });
      nuevas.forEach(function (m) { if (!ocupados(m)) { delete orden[m.nombre]; delete PL.porNombre[norm(m.nombre)]; mesas.splice(mesas.indexOf(m), 1); } });
      marcar(); pintar(); requestAnimationFrame(ajustar);
      aviso(T('sugeridos', { n: colocadas, m: mesas.filter(function (m) { return ocupados(m); }).length }));
    }
    function dialogoSugerir() {
      var prom = mesas.length ? Math.round(mesas.reduce(function (s, m) { return s + m.asientos; }, 0) / mesas.length) : 10;
      var v = document.createElement('div'); v.className = 'velo';
      v.innerHTML = '<div class="caja chica" role="dialog" aria-label="' + esc(T('sgTit')) + '"><div class="ct"><h2>✨ ' + esc(T('sgTit')) + '</h2></div>' +
        '<label>' + esc(T('sgSillas')) + '<input type="number" id="sg-n" min="2" max="30" value="' + prom + '"></label>' +
        '<label class="chk"><input type="checkbox" id="sg-g" checked> ' + esc(T('sgAgrupar')) + '</label>' +
        '<label class="chk"><input type="checkbox" id="sg-e" checked> ' + esc(T('sgExist')) + '</label>' +
        '<p class="nota">' + esc(T('sgNota')) + '</p><div class="fila"><button class="b" data-x>' + esc(T('cancelar')) + '</button><button class="b p" data-ok>' + esc(T('sgIr')) + '</button></div></div>';
      M.appendChild(v); v.querySelector('#sg-n').focus();
      var fin = function () { v.remove(); };
      v.querySelector('[data-x]').onclick = fin;
      v.addEventListener('click', function (e) { if (e.target === v) fin(); });
      v.querySelector('[data-ok]').onclick = function () { var C = Math.max(2, Math.min(30, parseInt(v.querySelector('#sg-n').value, 10) || prom)); fin(); sugerir(C, v.querySelector('#sg-g').checked, v.querySelector('#sg-e').checked); };
      v.addEventListener('keydown', function (e) { if (e.key === 'Enter') v.querySelector('[data-ok]').click(); if (e.key === 'Escape') { e.stopPropagation(); fin(); } });
    }

    /* ---------- DOM */
    var host = document.createElement('div'); host.id = 'pyd-mesas'; document.body.appendChild(host);
    var raiz = host.attachShadow({ mode: 'open' }), PYD = window.PYD || {}, logo = PYD.ruta ? PYD.ruta('logo') : '';
    var titulo = (proyecto.tarjeta || {}).titulo || proyecto.nombre || '';
    raiz.innerHTML = '<style>' + CSS + (PYD.logoCSS || '') + '</style><div class="m' + (lectura ? ' lectura' : '') + (vivo ? ' vivo' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(T('titulo')) + '" lang="' + (L === TX.en ? 'en' : 'es') + '" translate="no">' +
      '<div class="cab">' + (logo ? (PYD.logoHTML ? PYD.logoHTML(0, 'logo') : '<img class="logo" src="' + esc(logo) + '" alt="Parte y Detalles">') + '<span class="sep" aria-hidden="true"></span>' : '') +
      (vivo ? '<h1>' + esc(titulo || T('vivoT')) + '</h1><div class="marcador" id="marcador"></div><span class="reloj" id="reloj"></span><button class="b" id="b-full" title="' + esc(T('pantalla')) + '">⛶<span class="oculta-movil ocl"> ' + esc(T('pantalla')) + '</span></button>'
        : '<h1>' + icono(24) + esc(T('titulo')) + '</h1><div class="stats" id="stats"></div>' +
        (lectura ? '<span class="chip">' + esc(T('lectura')) + '</span>' :
          '<button class="b" id="b-mesa">' + esc(T('agregar')) + '</button><button class="b" id="b-zona" title="' + esc(T('espTit')) + '">' + esc(T('espacio')) + '</button><button class="b" id="b-lazo" aria-pressed="false" title="' + esc(T('selTip')) + '">⬚<span class="oculta-movil ocl"> ' + esc(T('selTool')) + '</span></button><button class="b" id="b-sug">' + esc(T('sugerir')) + '</button><button class="b" id="b-undo" title="Ctrl+Z">↶<span class="oculta-movil ocl"> ' + esc(T('deshacer')) + '</span></button>') +
        '<button class="b oculta-movil" id="b-ayuda">?</button><button class="b" id="b-print" title="' + esc(T('imprimir')) + '">🖨<span class="oculta-movil ocl"> ' + esc(T('imprimir')) + '</span></button>' +
        (lectura ? '' : '<button class="b p" id="b-guardar">' + esc(T('guardar')) + '</button>')) +
      (opts.fijo ? '' : '<button class="b" id="b-cerrar" aria-label="' + esc(T('cerrar')) + '">✕</button>') + '</div>' +   // fijo (v1.3.6): pantalla en vivo pública, sin cerrar
      '<p class="ayuda" id="ayuda" hidden><span>• ' + esc(T('ay1')) + '</span><span>• ' + esc(T('ay2')) + '</span><span>• ' + esc(T('ay3')) + '</span><span>• ' + esc(T('ay4')) + '</span></p>' +
      '<div class="cuerpo"><aside class="lado">' + (lectura ? '' : '<button type="button" class="asa" id="asa" aria-expanded="false"><i></i><span id="asa-t"></span></button>') + '<div class="top"><input type="search" id="q" placeholder="' + esc(T('buscar')) + '" autocomplete="off">' +
      (lectura ? '' : '<label><input type="checkbox" id="c-pend"> ' + esc(T('pendientes')) + '</label><label><input type="checkbox" id="c-no"> ' + esc(T('incluirNo')) + '</label><div class="selinfo" id="selinfo"></div>') +
      '</div><div class="leyenda" id="leyenda"></div><div id="avisos"></div><div class="ubicar" id="ubicar"></div></aside>' +
      '<div class="lienzo" id="lienzo"><div class="escala" id="escala"></div>' + (lectura ? '' : '<div class="tipsel" id="tipsel" hidden></div>') + (vivo ? '<div class="lyvivo" id="lyvivo"></div>' : '') + '<div class="zoom"><button class="b" id="z-menos" aria-label="−">−</button><button class="b" id="z-fit">' + esc(T('ajustar')) + '</button><button class="b" id="z-mas" aria-label="+">＋</button></div></div>' +
      (vivo ? '<aside class="llegadas"><h3>' + esc(T('vivoUlt')) + '</h3><ol id="llegadas"></ol></aside>' : '') + '</div></div>';
    var $ = function (id) { return raiz.getElementById(id); }, M = raiz.querySelector('.m');
    var prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';

    var toastT = 0;
    function aviso(tx) { var v = raiz.querySelector('.toast'); if (v) v.remove(); var d = document.createElement('div'); d.className = 'toast'; d.textContent = tx; M.appendChild(d); clearTimeout(toastT); toastT = setTimeout(function () { d.remove(); }, 3800); }
    function sacudir(m) { var e = raiz.querySelector('.mesa[data-mesa="' + cssEsc(m.nombre) + '"]'); if (e) { e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); } }
    function cssEsc(s) { return window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/"/g, '\\"'); }

    /* ---------- búsqueda: coincide por nombre de la invitación, de cada asiento, acompañantes o código */
    function coincide(g, q) { return norm(g.nombre + ' ' + g.p.nombres.join(' ') + ' ' + g.acomp).indexOf(q) >= 0 || norm(g.codigo) === q; }
    function hits() {
      var q = norm(st.q), r = q ? G.filter(function (g) { return g.mesa && coincide(g, q); }) : [];
      if (st.vivoHit) G.forEach(function (g) { if (st.vivoHit[g.codigo] && g.mesa && r.indexOf(g) < 0) r.push(g); });   // v1.3.5: el que acaba de llegar, igual que una búsqueda
      return r;
    }
    /* v1.3.2: quien respondió «no» y conserva su asiento se ve con su nombre y BORDE ROJO (no ✕); si igual llegó, ✓ + borde rojo */
    function claseSilla(g, j) { return (g.ingreso >= j && (lectura || vivo)) ? 'llego' : g.asistencia === 'no' ? 'baja' : g.asistencia === 'si' ? 'ocupado' : 'pend'; }

    /* ---------- pintar */
    function caja() {
      var w = 900, h = 600;
      mesas.forEach(function (m) { var md = medida(m), r = Math.max(md.w, md.h) / 2 + 60; w = Math.max(w, m.x + r + 40); h = Math.max(h, m.y + r + 40); });
      zonas.forEach(function (z) { var b = cajaZona(z); w = Math.max(w, b.x1 + 60); h = Math.max(h, b.y1 + 60); });
      return { w: w, h: h };
    }
    function pintarMesas(recien) {
      var c = caja(), E = $('escala'), q = norm(st.q), html = '', hs = {}, hayHit = false;
      hits().forEach(function (g) { hs[g.codigo] = 1; hayHit = true; });
      E.style.width = c.w + 'px'; E.style.height = c.h + 'px'; E.style.transform = 'scale(' + st.zoom + ')';
      E.classList.toggle('atenua', hayHit); E.classList.toggle('cat', !hayHit && st.cat !== '');
      html += '<svg class="zonas" width="' + c.w + '" height="' + c.h + '">' + svgZonas(zonas, !lectura, lectura ? contarComodin : null) + borrador() + '</svg>';
      mesas.forEach(function (m) {
        var md = medida(m), pos = posiciones(m), a = orden[m.nombre] || [], oc = a.filter(Boolean).length, sep = separados(m), W = md.w + 80, H = md.h + 80, conHit = false, arcos = '';
        pos.forEach(function (p, k) { var j = vecinos(m, k, pos.length); if (j < 0 || !a[k] || !a[j]) return; var c1 = a[k].split('.')[0];
          if (c1 === a[j].split('.')[0]) { var g = porCod[c1]; arcos += '<path class="' + (st.cat !== '' && g.grupo === st.cat ? 'encat' : '') + '" d="' + arcoEntre(m, p, pos[j], k, j) + '" fill="none" stroke="' + col(g) + '" stroke-opacity=".5" stroke-width="12" stroke-linecap="round"/>'; } });
        var sillas = '';
        pos.forEach(function (p, k) {
          var s = a[k], g = s && porCod[s.split('.')[0]], j = s ? +s.split('.')[1] : 0, left = W / 2 + p.x, top = H / 2 + p.y;
          if (!g) { sillas += '<div class="as libre" data-as="' + k + '" style="left:' + left + 'px;top:' + top + 'px">' + (k + 1) + '</div>'; return; }
          var nom = g.p.nombres[j - 1] || g.nombre, hit = !!hs[g.codigo], cl = claseSilla(g, j); if (hit) conHit = true;
          sillas += '<div class="as' + (cl === 'pend' ? ' pend' : cl === 'baja' ? ' baja' : '') + (cl === 'llego' ? ' llego' : '') + (g.asistencia === 'no' ? ' rojo' : '') + (sep && sep[g.codigo] ? ' sep' : '') + (hit ? ' hit' : '') +
            (st.cat !== '' && g.grupo === st.cat ? ' encat' : '') + (st.sel && st.sel.as === s ? ' sel' : '') + (recien && recien[s] ? ' recien' : '') +
            '" data-as="' + k + '" data-s="' + esc(s) + '" data-tip="' + esc(nom + (g.p.n > 1 ? ' · ' + g.nombre : '') + (cl === 'llego' ? ' · ✓ ' + T('llego') : '') + (g.asistencia === 'no' ? ' · ' + T('baja') : '')) +
            '" style="--c:' + col(g) + ';left:' + left + 'px;top:' + top + 'px">' + esc(iniciales(nom)) + '</div>';
        });
        html += '<div class="mesa' + (oc === m.asientos ? ' llena' : '') + (a.length > m.asientos ? ' exceso' : '') + (conHit ? ' conhit' : '') + '" data-mesa="' + esc(m.nombre) + '" style="left:' + m.x + 'px;top:' + m.y + 'px;width:' + W + 'px;height:' + H + 'px">' +
          '<svg class="arcos" width="1" height="1">' + arcos + '</svg>' +
          '<div class="tabla ' + m.forma + '" style="width:' + md.w + 'px;height:' + md.h + 'px"><button class="etq" data-etq="' + esc(m.nombre) + '"><b>' + esc(m.nombre) + '</b><small>' + oc + '/' + m.asientos + (sep ? ' · ⚠' : '') + '</small></button></div>' + sillas + '</div>';
      });
      E.innerHTML = html; marcarGrupo();
    }
    function separados(m) {
      var a = orden[m.nombre] || [], N = a.length, circ = m.forma === 'redonda', pos = {}, out = null;
      a.forEach(function (s, k) { if (s) { var c = s.split('.')[0]; (pos[c] = pos[c] || []).push(k); } });
      Object.keys(pos).forEach(function (c) {
        var ks = pos[c]; if (ks.length < 2) return;
        var huecos = 0; for (var j = 1; j < ks.length; j++) if (ks[j] - ks[j - 1] > 1) huecos++;
        if (circ && huecos === 1 && ks[0] === 0 && ks[ks.length - 1] === N - 1) huecos = 0;
        if (huecos) { out = out || {}; out[c] = 1; }
      });
      return out;
    }
    function tarjeta(g, extra, clase) {
      var pts = ''; for (var k = 0; k < Math.min(g.p.n, 6); k++) pts += '<i></i>';
      return '<div class="inv' + (clase || '') + (g.asistencia === 'no' ? ' no' : g.asistencia !== 'si' ? ' pend' : '') + (st.sel && st.sel.cods && st.sel.cods.indexOf(g.codigo) >= 0 ? ' sel' : '') + '"' +
        (clase === ' hit' ? ' data-ver="' : ' data-inv="') + esc(g.codigo) + '" style="--c:' + col(g) + '" title="' + esc(g.p.nombres.join(' · ')) + '">' +
        '<span class="pts">' + pts + '</span><span class="nm">' + esc(g.nombre) + '</span><span class="n">' + (extra || g.p.n) + '</span></div>';
    }
    function pintarLado() {
      var q = norm(st.q), html = '';
      if (q) {                                                                 // coincidencias que YA están en el plano (sección aparte)
        var hs = hits();
        html += '<p class="grupo hits">🔎 ' + esc(T('enPlano')) + ' · ' + hs.length + '</p>' + (hs.length ? hs.slice(0, 40).map(function (g) {
          var ks = asientosDe(g); return tarjeta(g, esc(T('mesa')) + ' ' + esc(g.mesa) + (ks.length ? ' · ' + ks.join(', ') : '') + (g.ingreso && lectura ? ' ✓' : ''), ' hit'); }).join('') : '<p class="vacio" style="margin:6px">' + esc(T('sinCoinc')) + '</p>');
      } else if (lectura) html += '<p class="vacio">🔎 ' + esc(T('buscarDonde')) + '</p>';
      if (!lectura) {
        var falta = G.filter(function (g) { return !g.mesa && elegible(g); });
        if (q) falta = falta.filter(function (g) { return coincide(g, q) || norm(g.categoria).indexOf(q) >= 0; });
        var grupos = {}; falta.forEach(function (g) { (grupos[g.grupo] = grupos[g.grupo] || []).push(g); });
        var cuerpo = Object.keys(grupos).sort(function (a, b) { return (a === '') - (b === '') || a.localeCompare(b, 'es'); }).map(function (c) {
          return '<p class="grupo">' + esc(c || T('sinGrupo')) + ' · ' + grupos[c].reduce(function (s, g) { return s + g.p.n; }, 0) + '</p>' + grupos[c].sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); }).map(function (g) { return tarjeta(g); }).join('');
        }).join('');
        html += (q ? '<p class="grupo">' + esc(T('porUbicar')) + '</p>' : '') + (cuerpo || (q ? '' : '<p class="vacio">' + esc(T('vacio')) + '</p>'));
        var bajas = G.filter(function (g) { return g.asistencia === 'no' && g.mesa; });
        $('avisos').innerHTML = bajas.length ? '<div class="aviso">⚠ ' + esc(T('noAsisten', { n: bajas.length })) + '<button class="b" id="b-liberar" style="justify-self:start;padding:4px 10px">' + esc(T('liberar')) + '</button></div>' : '';
        var bl = $('b-liberar'); if (bl) bl.onclick = function () { guardarFoto(); bajas.forEach(function (g) { quitar(g); g.mesa = ''; }); marcar(); pintar(); };
      }
      $('ubicar').innerHTML = html;
      /* leyenda de grupos */
      var ks = Object.keys(GRUPOS).filter(function (k) { return GRUPOS[k].n; });
      $('leyenda').hidden = ks.length < 2;
      $('leyenda').innerHTML = ks.sort(function (a, b) { return (a === '') - (b === '') || GRUPOS[b].n - GRUPOS[a].n; }).map(function (k) {
        return '<button type="button" data-cat="' + esc(k) + '" aria-pressed="' + (st.cat === k) + '" style="--c:' + colorDe[k] + '"><i></i>' + esc(GRUPOS[k].nombre) + '</button>'; }).join('');
      pintarSel();
    }
    /* v1.3.6 · celular: la lista es una hoja que sube desde abajo (manija «Por ubicar: N»); al tocar a alguien se baja sola y un aviso
       sobre el plano dice «toca la mesa». Pellizcar con dos dedos acerca o aleja el plano. */
    function esMovil() { return window.matchMedia && matchMedia('(max-width:760px)').matches; }
    function hoja(abrir) { M.classList.toggle('hoja', !!abrir); var a = $('asa'); if (a) a.setAttribute('aria-expanded', String(!!abrir)); }
    function pintarAsa() {
      var a = $('asa-t'); if (!a) return;
      var n = G.filter(function (g) { return !g.mesa && elegible(g); }).reduce(function (t, g) { return t + g.p.n; }, 0);
      a.innerHTML = esc(T('porUbicar')) + ': <b>' + n + '</b> · ' + esc(M.classList.contains('hoja') ? T('ocultarLista') : T('verLista'));
    }
    function pintarSel() {
      var tp = $('tipsel'), cs0 = st.sel && st.sel.cods || [];
      if (tp) {
        tp.hidden = !(cs0.length && esMovil());
        if (!tp.hidden) { tp.innerHTML = '<span style="flex:1">' + esc(T('tocaMesa', { n: cs0.length === 1 ? porCod[cs0[0]].nombre.split(/\s+/)[0] : cs0.length })) + '</span><button type="button" id="tip-x">✕</button>'; tp.querySelector('#tip-x').onclick = function () { st.sel = null; pintarLado(); }; hoja(false); }
      }
      pintarAsa();
      var s = $('selinfo'); if (!s) return;
      var cods = st.sel && st.sel.cods || [];
      s.innerHTML = cods.length ? '<button type="button" id="b-desel" title="' + esc(T('quitarSel')) + '">✕</button><span>' + esc(T('elegidas', { n: cods.length, p: cods.reduce(function (t, c) { return t + porCod[c].p.n; }, 0) })) + '</span>' : '';
      var b = $('b-desel'); if (b) b.onclick = function () { st.sel = null; pintarLado(); };
    }
    function pintarStats() {
      if (vivo) return pintarMarcador();
      var conf = G.filter(function (g) { return g.asistencia === 'si'; }), total = conf.reduce(function (s, g) { return s + g.p.n; }, 0);
      var sent = conf.filter(function (g) { return g.mesa; }).reduce(function (s, g) { return s + g.p.n; }, 0);
      var cap = mesas.reduce(function (s, m) { return s + m.asientos; }, 0), ocu = mesas.reduce(function (s, m) { return s + ocupados(m); }, 0);
      var sepN = mesas.reduce(function (s, m) { var x = separados(m); return s + (x ? Object.keys(x).length : 0); }, 0);
      $('stats').innerHTML = '<span class="chip ' + (total && sent === total ? 'ok' : '') + '">' + icono(14) + ' <b>' + sent + '</b>/' + total + ' ' + esc(T('sentados')) + '</span>' +
        '<span class="chip">🍽 <b>' + mesas.length + '</b> ' + esc(T('mesas')) + ' · ' + (cap - ocu) + ' ' + esc(T('libres')) + '</span>' +
        (sepN ? '<span class="chip al">⚠ ' + esc(T('separados', { n: sepN })) + '</span>' : '');
      var bg = $('b-guardar'); if (bg) { bg.classList.toggle('punto', st.sucio); bg.disabled = st.guardando; }
      var bu = $('b-undo'); if (bu) bu.disabled = !st.hist.length;
      if (!st.sucio && total && sent === total) st.celebrado = true;              // ya estaban todos al abrir: no celebrar al mover un espacio
      if (!lectura && total && sent === total && st.sucio && !st.celebrado) { st.celebrado = true; confeti(raiz); aviso(T('todos')); }
    }
    function pintar() { pintarMesas(); pintarLado(); pintarStats(); if (zoomAbierto) pintarZoom(); }

    /* ---------- zoom del lienzo */
    function ajustar() { var l = $('lienzo'), c = caja(); st.zoom = Math.max(.25, Math.min(1.3, Math.min((l.clientWidth - 20) / c.w, (l.clientHeight - 20) / c.h))); pintarMesas(); }
    $('z-mas').onclick = function () { st.zoom = Math.min(2, st.zoom * 1.2); pintarMesas(); };
    $('z-menos').onclick = function () { st.zoom = Math.max(.25, st.zoom / 1.2); pintarMesas(); };
    $('z-fit').onclick = ajustar;
    $('lienzo').addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); st.zoom = Math.max(.25, Math.min(2, st.zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1))); pintarMesas(); }, { passive: false });
    function irAMesa(nombre) { var el = raiz.querySelector('.mesa[data-mesa="' + cssEsc(nombre) + '"]'); if (el) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); }

    /* ---------- vista ampliada de UNA mesa (nombres completos; tocar dos asientos los intercambia) */
    var zoomAbierto = null, zoomSel = null, zoomHit = null;
    function abrirZoom(nombre, cod) { zoomAbierto = nombre; zoomSel = null; zoomHit = cod || null; pintarZoom(); }
    function pintarZoom() {
      var v = raiz.querySelector('.velo.zm'), m = mesaDe(zoomAbierto);
      if (!m) { if (v) v.remove(); zoomAbierto = null; return; }
      if (!v) { v = document.createElement('div'); v.className = 'velo zm'; M.appendChild(v);
        v.addEventListener('click', function (e) {
          if (e.target === v) return cerrarZoom();
          var b = e.target.closest('[data-z]'); if (b) { var acc = b.dataset.z;
            if (acc === 'x') return cerrarZoom();
            if (acc === 'ed') return editarMesa(mesaDe(zoomAbierto));
            var i = mesas.indexOf(mesaDe(zoomAbierto)) + (acc === 'sig' ? 1 : -1); zoomAbierto = mesas[(i + mesas.length) % mesas.length].nombre; zoomSel = null; zoomHit = null; return pintarZoom(); }
          var gS = e.target.closest('g[data-k]'); if (!gS || lectura) return;
          var k = +gS.dataset.k, mm = mesaDe(zoomAbierto);
          if (zoomSel == null) { if (orden[mm.nombre][k]) { zoomSel = k; pintarZoom(); } return; }
          if (zoomSel !== k) { intercambiar(mm, zoomSel, k); zoomSel = null; pintar(); } else { zoomSel = null; pintarZoom(); }
        });
      }
      var a = orden[m.nombre] || [], hs = {}; hits().forEach(function (g) { hs[g.codigo] = 1; }); if (zoomHit) hs[zoomHit] = 1;
      var sillas = posiciones(m).map(function (p, k) {
        var s = a[k], g = s && porCod[s.split('.')[0]], j = s ? +s.split('.')[1] : 0; if (!g) return { clase: 'libre' };
        var cl = k === zoomSel || hs[g.codigo] ? 'hit' : claseSilla(g, j); if (cl === 'ocupado') cl = 'ocupado2';
        return { txt: iniciales(g.p.nombres[j - 1]), nombre: g.p.nombres[j - 1] || g.nombre, color: col(g), clase: cl, grupo: g.codigo, no: g.asistencia === 'no' };
      }).map(function (x) { if (x.clase === 'ocupado2') x.clase = 'lleno'; return x; });
      var svg = svgMesa(m, sillas, { nombres: true, titulo: T('mesa') + ' ' + m.nombre, alto: 64 }).replace(/<g>/g, function () { return '<g>'; });
      var k = -1; svg = svg.replace(/<g>/g, function () { k++; return '<g data-k="' + k + '">'; });
      var oc = a.filter(Boolean).length;
      v.innerHTML = '<div class="caja" role="dialog" aria-label="' + esc(T('mesaDe', { m: m.nombre })) + '"><div class="ct"><button class="b" data-z="ant" aria-label="' + esc(T('zAnt')) + '">◀</button><h2>' + esc(T('mesaDe', { m: m.nombre })) + ' <small style="font:400 14px system-ui;color:#8a7f75">' + oc + '/' + m.asientos + '</small></h2>' +
        '<button class="b" data-z="sig" aria-label="' + esc(T('zSig')) + '">▶</button>' + (lectura ? '' : '<button class="b" data-z="ed">✎ ' + esc(T('zEditar')) + '</button>') + '<button class="b" data-z="x" aria-label="' + esc(T('cerrar')) + '">✕</button></div>' +
        '<div class="lienzo-z">' + svg + '</div>' + (lectura ? '' : '<p class="nota">' + esc(T('zToca')) + '</p>') + '</div>';
    }
    function cerrarZoom() { var v = raiz.querySelector('.velo.zm'); if (v) v.remove(); zoomAbierto = null; zoomSel = null; zoomHit = null; }

    /* ---------- arrastrar (pointer events: mouse y dedo) o tocar */
    var arr = null, fantasma = null, tip = null;
    var asa = $('asa'); if (asa) asa.onclick = function () { hoja(!M.classList.contains('hoja')); pintarAsa(); };
    /* pellizco (dos dedos) para el zoom: mantiene fijo el punto entre los dedos */
    var dedos = {}, pinza = null;
    function distDedos() { var p = Object.keys(dedos).map(function (k) { return dedos[k]; }); return { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; }
    $('lienzo').addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return; dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (Object.keys(dedos).length === 2) {
        arr = null; if (fantasma) { fantasma.remove(); fantasma = null; }
        var l = $('lienzo'), r = l.getBoundingClientRect(), dd = distDedos();
        pinza = { d: dd.d, z: st.zoom, px: (l.scrollLeft + dd.x - r.left) / st.zoom, py: (l.scrollTop + dd.y - r.top) / st.zoom };
        e.stopPropagation();
      }
    }, true);
    $('lienzo').addEventListener('pointermove', function (e) {
      if (!dedos[e.pointerId]) return; dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (!pinza || Object.keys(dedos).length < 2) return;
      e.stopPropagation(); e.preventDefault();
      var l = $('lienzo'), r = l.getBoundingClientRect(), dd = distDedos(), z = Math.max(.25, Math.min(2.5, pinza.z * dd.d / Math.max(10, pinza.d)));
      st.zoom = z; $('escala').style.transform = 'scale(' + z + ')';
      l.scrollLeft = pinza.px * z - (dd.x - r.left); l.scrollTop = pinza.py * z - (dd.y - r.top);
    }, true);
    var finDedo = function (e) { if (!dedos[e.pointerId]) return; delete dedos[e.pointerId]; if (pinza && Object.keys(dedos).length < 2) { pinza = null; e.stopPropagation(); pintarMesas(); } };
    $('lienzo').addEventListener('pointerup', finDedo, true); $('lienzo').addEventListener('pointercancel', finDedo, true);
    function bajo(x, y) { return raiz.elementFromPoint ? raiz.elementFromPoint(x, y) : document.elementFromPoint(x, y); }
    function destino(x, y) {
      var e = bajo(x, y); if (!e || !e.closest) return null;
      var as = e.closest('.as'), me = e.closest('.mesa'), ub = e.closest('.lado');
      if (as && me) return { mesa: mesaDe(me.dataset.mesa), k: +as.dataset.as, el: as };
      if (me) return { mesa: mesaDe(me.dataset.mesa), el: me };
      if (ub) return { lado: true, el: $('ubicar') };
      return null;
    }
    M.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || e.target.closest('.velo') || st.dibujo) return;
      if (!lectura && e.target.closest && !e.target.closest('.dibujo')) {        // v1.3.3: grupo elegido (mover juntos) o lazo de selección
        var gz = e.target.closest('[data-zona]'), ge = e.target.closest('[data-etq]'), gid = gz ? 'z:' + gz.dataset.zona : ge ? 'm:' + ge.dataset.etq : '';
        if (st.grupo && gid && st.grupo.indexOf(gid) >= 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
          arr = { grupo2: true, x: e.clientX, y: e.clientY, mov: false, id: e.pointerId, pos: posGrupo() }; e.preventDefault(); return; }
        if (gid && (e.shiftKey || e.ctrlKey || e.metaKey) && !(st.sel && st.sel.cods && st.sel.cods.length)) {   // Mayús/Ctrl + clic: suma o quita del grupo
          var gg = (st.grupo || []).slice(), gi = gg.indexOf(gid); if (gi >= 0) gg.splice(gi, 1); else gg.push(gid); st.grupo = gg.length ? gg : null;
          arr = null; marcarGrupo(); e.preventDefault(); return; }
        var vacio = e.target.closest('#lienzo') && !e.target.closest('.mesa,[data-zona],[data-zid],.zoom,.dibujo,.lyvivo');
        if (vacio && (e.pointerType === 'mouse' || st.lazo)) {
          var p0 = aPlano(e.clientX, e.clientY); arr = { lazo: true, x: e.clientX, y: e.clientY, p0: p0, mov: false, id: e.pointerId, suma: e.shiftKey || e.ctrlKey || e.metaKey };
          e.preventDefault(); return; }
      }
      if (!lectura && e.target.closest) {                                       // v1.3.2: mover un espacio, cambiar su tamaño o un vértice
        var za = e.target.closest('[data-zid]'), zg = e.target.closest('[data-zona]');
        if (za || zg) { var z = zonaDe(za ? za.dataset.zid : zg.dataset.zona); if (!z) return;
          arr = { zona: z, modo: za ? (za.dataset.zv != null ? 'v' : 't') : 'm', k: za && za.dataset.zv != null ? +za.dataset.zv : -1, x: e.clientX, y: e.clientY, x0: z.x, y0: z.y, mov: false, id: e.pointerId };
          e.preventDefault(); return; }
      }
      var inv = e.target.closest('[data-inv]'), as = e.target.closest('.as[data-s]'), etq = e.target.closest('[data-etq]');
      if (!inv && !as && !etq) return;
      if (lectura && !as && !etq) return;
      arr = { x: e.clientX, y: e.clientY, inv: inv && inv.dataset.inv, s: as && as.dataset.s, etq: etq && etq.dataset.etq, mov: false, id: e.pointerId, dest: null, multi: e.ctrlKey || e.metaKey || e.shiftKey };
      if (arr.etq) { var m = mesaDe(arr.etq); arr.mx = m.x; arr.my = m.y; }
    });
    M.addEventListener('pointermove', function (e) {
      var t = e.target.closest && e.target.closest('[data-tip]');
      if (!arr && t && e.pointerType === 'mouse') { if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; M.appendChild(tip); } tip.textContent = t.dataset.tip; tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }
      else if (tip && (!t || arr)) { tip.remove(); tip = null; }
      if (!arr || e.pointerId !== arr.id) return;
      var dx = e.clientX - arr.x, dy = e.clientY - arr.y;
      if (arr.lazo) {
        if (!arr.mov) { if (Math.abs(dx) + Math.abs(dy) < 5) return; arr.mov = true; try { M.setPointerCapture(e.pointerId); } catch (x) {}
          arr.el = document.createElement('div'); arr.el.className = 'lazo'; $('escala').appendChild(arr.el); }
        e.preventDefault(); var p1 = aPlano(e.clientX, e.clientY), r = { x0: Math.min(arr.p0.x, p1.x), y0: Math.min(arr.p0.y, p1.y), x1: Math.max(arr.p0.x, p1.x), y1: Math.max(arr.p0.y, p1.y) };
        arr.r = r; arr.el.style.cssText = 'left:' + r.x0 + 'px;top:' + r.y0 + 'px;width:' + (r.x1 - r.x0) + 'px;height:' + (r.y1 - r.y0) + 'px';
        st.grupo = dentroDe(r, arr.suma ? (st.grupo || []) : []); marcarGrupo(true); return;
      }
      if (arr.grupo2) {
        if (!arr.mov) { if (Math.abs(dx) + Math.abs(dy) < 5) return; arr.mov = true; guardarFoto(); try { M.setPointerCapture(e.pointerId); } catch (x) {} }
        e.preventDefault(); moverGrupo(arr.pos, dx / st.zoom, dy / st.zoom); return;
      }
      if (arr.zona) {
        if (!arr.mov) { if (Math.abs(dx) + Math.abs(dy) < 5) return; arr.mov = true; guardarFoto(); try { M.setPointerCapture(e.pointerId); } catch (x) {} }
        e.preventDefault(); var z = arr.zona, p = aPlano(e.clientX, e.clientY);
        if (arr.modo === 'm') { z.x = Math.max(20, Math.round(arr.x0 + dx / st.zoom)); z.y = Math.max(20, Math.round(arr.y0 + dy / st.zoom)); }
        else if (arr.modo === 'v') z.pts[arr.k] = [p.x - z.x, p.y - z.y];
        else if (z.forma === 'circulo') z.w = z.h = Math.max(40, Math.round(Math.hypot(p.x - z.x, p.y - z.y) * 2));
        else { z.w = Math.max(40, Math.round((p.x - z.x) * 2)); z.h = Math.max(40, Math.round((p.y - z.y) * 2)); }
        pintarZonas(); return;
      }
      if (!arr.mov) { if (Math.abs(dx) + Math.abs(dy) < 7 || lectura) return; arr.mov = true; try { M.setPointerCapture(e.pointerId); } catch (x) {}
        if (!arr.etq) {
          /* arrastrar una invitación elegida junto con otras = mover todas las elegidas */
          var cods = st.sel && st.sel.cods || [];
          arr.grupo = arr.inv && cods.indexOf(arr.inv) >= 0 && cods.length > 1 ? cods.slice() : null;
          fantasma = document.createElement('div'); fantasma.className = 'fantasma'; var g = porCod[(arr.inv || arr.s).split('.')[0]];
          fantasma.textContent = arr.grupo ? T('elegidas', { n: arr.grupo.length, p: arr.grupo.reduce(function (t, c) { return t + porCod[c].p.n; }, 0) }).split(' · ').slice(0, 2).join(' · ')
            : (arr.s ? (g.p.nombres[+arr.s.split('.')[1] - 1] || g.nombre) : g.nombre) + (arr.inv && g.p.n > 1 ? ' · ' + g.p.n : '');
          M.appendChild(fantasma); } }
      e.preventDefault();
      if (arr.etq) { var m = mesaDe(arr.etq); m.x = Math.max(60, Math.round(arr.mx + dx / st.zoom)); m.y = Math.max(60, Math.round(arr.my + dy / st.zoom)); var el = raiz.querySelector('.mesa[data-mesa="' + cssEsc(m.nombre) + '"]'); if (el) { el.style.left = m.x + 'px'; el.style.top = m.y + 'px'; } return; }
      fantasma.style.left = e.clientX + 'px'; fantasma.style.top = e.clientY + 'px';
      var d = destino(e.clientX, e.clientY);
      if (arr.dest && arr.dest.el && (!d || d.el !== arr.dest.el)) arr.dest.el.classList.remove('sobre');
      if (d && d.el) d.el.classList.add('sobre'); arr.dest = d;
    });
    function soltar(e) {
      if (!arr || (e && e.pointerId !== arr.id)) return;
      var a = arr; arr = null; if (fantasma) { fantasma.remove(); fantasma = null; }
      if (a.lazo) { if (a.el) a.el.remove(); if (!a.mov && !a.suma) { st.grupo = null; } marcarGrupo(); return; }
      if (a.grupo2) { if (a.mov) { marcar(); pintar(); } else { st.grupo = null; marcarGrupo(); } return; }
      if (a.zona) { if (a.mov) { marcar(); pintar(); } else if (a.modo === 'm') dialogoZona(a.zona); return; }
      if (a.dest && a.dest.el) a.dest.el.classList.remove('sobre');
      if (a.etq) {
        if (a.mov) { guardarFoto(); marcar(); pintar(); return; }
        if (!lectura && st.sel && st.sel.cods && st.sel.cods.length) { var mm = mesaDe(a.etq), cs = st.sel.cods; st.sel = null; if (cs.length > 1 ? asignarVarias(cs, mm) : asignar(porCod[cs[0]], mm)) celebrar(mm); pintar(); return; }
        return abrirZoom(a.etq);
      }
      if (!a.mov) return tocar(a);
      var d = a.dest; if (!d) return;
      var g = porCod[(a.inv || a.s).split('.')[0]], ok = false;
      if (d.lado) { if (a.s) { desasignar(g); ok = true; } }
      else if (a.grupo) { ok = asignarVarias(a.grupo, d.mesa); st.sel = null; }
      else if (a.inv) ok = asignar(g, d.mesa, d.k != null && !orden[d.mesa.nombre][d.k] ? d.k : null);
      else if (a.s) {
        if (d.k != null) ok = moverAsiento(a.s, d.mesa, d.k);
        else if (norm(g.mesa) !== norm(d.mesa.nombre)) { ok = asignar(g, d.mesa); if (ok && g.p.n > 1) aviso(T('mismoPase')); }
      }
      if (ok) { if (st.sel && st.sel.cods) st.sel.cods = st.sel.cods.filter(function (c) { return !porCod[c].mesa; }); pintar(); if (d.mesa) celebrar(d.mesa); }
    }
    function celebrar(m) {
      var el = raiz.querySelector('.mesa[data-mesa="' + cssEsc(m.nombre) + '"] .tabla'); if (el) { el.classList.add('pop'); setTimeout(function () { el.classList.remove('pop'); }, 500); }
      if (!libres(m)) aviso('🎉 ' + T('mesa') + ' ' + m.nombre + ': ' + T('completa'));
    }
    M.addEventListener('pointerup', soltar); M.addEventListener('pointercancel', function () { if (arr && arr.dest && arr.dest.el) arr.dest.el.classList.remove('sobre'); arr = null; if (fantasma) { fantasma.remove(); fantasma = null; } });
    /* tocar: elegir (Ctrl/⌘/Mayús = varias) y luego tocar la mesa. Sin banda de aviso: la tarjeta elegida queda marcada y el
       resumen va en una línea fija del lateral (así nada «salta»). */
    function tocar(a) {
      if (lectura) { if (a.s) { var g0 = porCod[a.s.split('.')[0]]; abrirZoom(g0.mesa, g0.codigo); } return; }
      if (a.inv) {
        var cods = st.sel && st.sel.cods ? st.sel.cods.slice() : [], i = cods.indexOf(a.inv);
        if (a.multi) { if (i >= 0) cods.splice(i, 1); else cods.push(a.inv); }
        else cods = i >= 0 && cods.length === 1 ? [] : [a.inv];
        st.sel = cods.length ? { cods: cods } : null;
        raiz.querySelectorAll('[data-inv]').forEach(function (el) { el.classList.toggle('sel', cods.indexOf(el.dataset.inv) >= 0); });
        pintarSel(); return;
      }
      if (a.s) {
        if (st.sel && st.sel.cods) { var m = mesaDe(porCod[a.s.split('.')[0]].mesa), cs = st.sel.cods; st.sel = null; if (cs.length > 1 ? asignarVarias(cs, m) : asignar(porCod[cs[0]], m)) celebrar(m); pintar(); return; }
        if (st.sel && st.sel.as && st.sel.as !== a.s) { var s0 = st.sel.as; st.sel = null; var mm = mesaDe(porCod[a.s.split('.')[0]].mesa); moverAsiento(s0, mm, orden[mm.nombre].indexOf(a.s)); pintar(); return; }
        st.sel = st.sel && st.sel.as === a.s ? null : { as: a.s }; pintarMesas();
      }
    }
    $('escala').addEventListener('click', function (e) {                       // tocar una mesa o un asiento libre con invitaciones elegidas
      if (lectura || !st.sel) return;
      var me = e.target.closest('.mesa'); if (!me || e.target.closest('[data-s]') || e.target.closest('[data-etq]')) return;
      var m = mesaDe(me.dataset.mesa), as = e.target.closest('.as'), k = as ? +as.dataset.as : null;
      if (st.sel.cods) { var cs = st.sel.cods; st.sel = null; if (cs.length > 1 ? asignarVarias(cs, m) : asignar(porCod[cs[0]], m, k)) celebrar(m); pintar(); }
      else if (st.sel.as && k != null) { var s = st.sel.as; st.sel = null; moverAsiento(s, m, k); pintar(); }
    });
    $('ubicar').addEventListener('click', function (e) {
      var v = e.target.closest('[data-ver]'); if (!v) return; var g = porCod[v.dataset.ver];
      irAMesa(g.mesa); abrirZoom(g.mesa, g.codigo);
    });
    $('leyenda').addEventListener('click', function (e) { var b = e.target.closest('[data-cat]'); if (!b) return; st.cat = st.cat === b.dataset.cat ? '' : b.dataset.cat; pintarMesas(); pintarLado(); });

    /* ---------- editar una mesa (nombre, forma, asientos) */
    function editarMesa(m) {
      var viejo = raiz.querySelector('.velo.ed'); if (viejo) viejo.remove();
      var v = document.createElement('div'); v.className = 'velo ed'; v.style.zIndex = 11;
      v.innerHTML = '<div class="caja chica"><div class="ct"><h2>' + esc(T('zEditar')) + '</h2></div><label>' + esc(T('nombreMesa')) + '<input type="text" id="e-n" value="' + esc(m.nombre) + '" maxlength="30"></label>' +
        '<label>' + esc(T('forma')) + '<select id="e-f">' + FORMAS.map(function (f) { return '<option value="' + f + '"' + (f === m.forma ? ' selected' : '') + '>' + esc(T(f)) + '</option>'; }).join('') + '</select></label>' +
        '<label>' + esc(T('asientos')) + '<input id="e-a" type="number" min="2" max="30" value="' + m.asientos + '"></label><p class="err" id="e-err"></p>' +
        '<div class="fila"><button class="b" id="e-del" style="color:#b3402f;margin-right:auto">' + esc(T('borrarMesa')) + '</button><button class="b" id="e-x">' + esc(T('cancelar')) + '</button><button class="b p" id="e-ok">' + esc(T('listo')) + '</button></div></div>';
      M.appendChild(v); v.querySelector('#e-n').focus();
      var cerrarEd = function () { v.remove(); };
      v.addEventListener('click', function (e) { if (e.target === v) cerrarEd(); });
      v.querySelector('#e-x').onclick = cerrarEd;
      v.querySelector('#e-ok').onclick = function () {
        var n = v.querySelector('#e-n').value.trim(), f = v.querySelector('#e-f').value, a = Math.max(2, Math.min(30, parseInt(v.querySelector('#e-a').value, 10) || m.asientos)), err = v.querySelector('#e-err');
        if (!n) return; if (norm(n) !== norm(m.nombre) && mesaDe(n)) { err.textContent = T('mesaExiste'); return; }
        if (a < ocupados(m)) { err.textContent = T('menosAsientos', { n: ocupados(m) }); return; }
        guardarFoto();
        if (n !== m.nombre) { orden[n] = orden[m.nombre]; delete orden[m.nombre]; delete PL.porNombre[norm(m.nombre)]; G.forEach(function (g) { if (norm(g.mesa) === norm(m.nombre)) g.mesa = n; }); if (zoomAbierto === m.nombre) zoomAbierto = n; m.nombre = n; PL.porNombre[norm(n)] = m; }
        m.forma = f;
        if (a !== m.asientos) { var nuevo = orden[m.nombre].slice(0, a), fuera2 = orden[m.nombre].slice(a).filter(Boolean); while (nuevo.length < a) nuevo.push(null); fuera2.forEach(function (s) { nuevo[nuevo.indexOf(null)] = s; }); orden[m.nombre] = nuevo; m.asientos = a; }
        marcar(); cerrarEd(); pintar();
      };
      v.querySelector('#e-del').onclick = function () {
        guardarFoto(); G.forEach(function (g) { if (norm(g.mesa) === norm(m.nombre)) g.mesa = ''; });
        delete orden[m.nombre]; delete PL.porNombre[norm(m.nombre)]; mesas.splice(mesas.indexOf(m), 1); marcar(); cerrarEd(); cerrarZoom(); pintar();
      };
      v.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') v.querySelector('#e-ok').click(); if (ev.key === 'Escape') { ev.stopPropagation(); cerrarEd(); } });
    }

    /* ---------- v1.3.2 · espacios reservados del salón (DJ, pista de baile, barra, mesa lounge…): círculo, rectángulo o polígono libre.
       No llevan asientos: «reservan» lugar en el dibujo para que las mesas se ubiquen alrededor (las mesas nuevas no se crean encima).
       Uno puede marcarse «comodín»: allí va quien llega sin lugar en el plano (recepción y pantalla de llegadas lo muestran). */
    function borrador() {
      var d = st.dibujo; if (!d || !d.pts.length) return '';
      return '<g class="borrador"><polyline points="' + d.pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="' + d.color + '" fill-opacity=".08" stroke="' + d.color + '" stroke-width="2.5" stroke-dasharray="6 4"/>' +
        d.pts.map(function (p, k) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (k ? 5 : 9) + '" fill="' + (k ? d.color : '#fff') + '" stroke="' + d.color + '" stroke-width="2.5"/>'; }).join('') + '</g>';
    }
    /* ---------- v1.3.3 · selección múltiple: lazo (arrastrar sobre el plano vacío; con el mouse siempre, en pantallas táctiles con
       «⬚ Seleccionar»), Mayús/Ctrl + clic para sumar o quitar. Ids: 'm:<mesa>' y 'z:<espacio>'. Acciones: mover juntos (arrastrar
       uno de ellos o flechas), borrar (Supr) y deseleccionar (Esc). Todo entra al historial de «Deshacer». */
    function dentroDe(r, base) {
      var o = base.slice();
      mesas.forEach(function (m) { var id = 'm:' + m.nombre; if (m.x >= r.x0 && m.x <= r.x1 && m.y >= r.y0 && m.y <= r.y1 && o.indexOf(id) < 0) o.push(id); });
      zonas.forEach(function (z) { var id = 'z:' + z.id; if (z.x >= r.x0 && z.x <= r.x1 && z.y >= r.y0 && z.y <= r.y1 && o.indexOf(id) < 0) o.push(id); });
      return o.length ? o : null;
    }
    function itemsGrupo() { return (st.grupo || []).map(function (id) { return id.charAt(0) === 'm' ? { m: mesaDe(id.slice(2)) } : { z: zonaDe(id.slice(2)) }; }).filter(function (x) { return x.m || x.z; }); }
    function posGrupo() { return itemsGrupo().map(function (x) { var o = x.m || x.z; return { o: o, x: o.x, y: o.y, mesa: !!x.m }; }); }
    function moverGrupo(pos, dx, dy) {
      dx = Math.max(dx, -(pos.reduce(function (a, p) { return Math.min(a, p.x - (p.mesa ? 60 : 20)); }, 1e9))); dy = Math.max(dy, -(pos.reduce(function (a, p) { return Math.min(a, p.y - (p.mesa ? 60 : 20)); }, 1e9)));
      pos.forEach(function (p) { p.o.x = Math.round(p.x + dx); p.o.y = Math.round(p.y + dy);
        if (p.mesa) { var el = raiz.querySelector('.mesa[data-mesa="' + cssEsc(p.o.nombre) + '"]'); if (el) { el.style.left = p.o.x + 'px'; el.style.top = p.o.y + 'px'; } } });
      if (pos.some(function (p) { return !p.mesa; })) pintarZonas();
    }
    function marcarGrupo(rapido) {
      var ids = st.grupo || [];
      raiz.querySelectorAll('.mesa').forEach(function (el) { el.classList.toggle('gsel', ids.indexOf('m:' + el.dataset.mesa) >= 0); });
      raiz.querySelectorAll('.zonas .zona').forEach(function (el) { el.classList.toggle('gsel', ids.indexOf('z:' + el.dataset.zona) >= 0); });
      if (rapido) return;
      var b = $('grupo'); if (!ids.length) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('div'); b.className = 'dibujo grupo'; b.id = 'grupo'; $('lienzo').parentNode.appendChild(b);
        b.addEventListener('click', function (e) { var x = e.target.closest('[data-g]'); if (!x) return; if (x.dataset.g === 'del') borrarGrupo(); else { st.grupo = null; marcarGrupo(); } }); }
      b.innerHTML = '<span><b>' + esc(T('gN', { n: ids.length })) + '</b><br><small>' + esc(T('gMover')) + '</small></span><button class="b" data-g="del" style="color:#fca5a5">' + esc(T('gBorrar')) + '</button><button class="b" data-g="x">' + esc(T('gQuitar')) + '</button>';
    }
    function borrarGrupo() {
      var its = itemsGrupo(); if (!its.length) return;
      var ms = its.filter(function (x) { return x.m; }).map(function (x) { return x.m; }), zs = its.filter(function (x) { return x.z; }).map(function (x) { return x.z; });
      var pers = G.reduce(function (t, g) { return t + (ms.some(function (m) { return norm(g.mesa) === norm(m.nombre); }) ? g.p.n : 0); }, 0);
      if (pers && !confirm(T('gConfirma', { m: ms.length, z: zs.length, p: pers }))) return;
      guardarFoto();
      ms.forEach(function (m) { G.forEach(function (g) { if (norm(g.mesa) === norm(m.nombre)) g.mesa = ''; }); delete orden[m.nombre]; delete PL.porNombre[norm(m.nombre)]; mesas.splice(mesas.indexOf(m), 1); });
      zs.forEach(function (z) { zonas.splice(zonas.indexOf(z), 1); });
      st.grupo = null; marcar(); cerrarZoom(); pintar(); marcarGrupo();
    }
    function pintarZonas() { var l = raiz.querySelector('.zonas'); if (l) l.innerHTML = svgZonas(zonas, !lectura, lectura ? contarComodin : null) + borrador(); marcarGrupo(); }
    function centroVisible() { var l = $('lienzo'); return { x: Math.round((l.scrollLeft + l.clientWidth / 2) / st.zoom), y: Math.round((l.scrollTop + l.clientHeight / 2) / st.zoom) }; }
    function aPlano(cx, cy) { var r = $('escala').getBoundingClientRect(); return { x: (cx - r.left) / st.zoom, y: (cy - r.top) / st.zoom }; }
    function aPoligono(z) {                                                    // rectángulo o círculo → vértices (para editarlo como polígono)
      if (z.forma === 'circulo') { var r = z.w / 2, o = []; for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; }
      return [[-z.w / 2, -z.h / 2], [z.w / 2, -z.h / 2], [z.w / 2, z.h / 2], [-z.w / 2, z.h / 2]];
    }
    function dialogoZona(z) {
      var nueva = !z, d = z || { nombre: '', forma: 'rect', color: COLORES_Z[zonas.length % COLORES_Z.length], comodin: false };
      var viejo = raiz.querySelector('.velo.ez'); if (viejo) viejo.remove();
      var v = document.createElement('div'); v.className = 'velo ez'; v.style.zIndex = 11;
      v.innerHTML = '<div class="caja chica" role="dialog" aria-label="' + esc(T('espTit')) + '"><div class="ct"><h2>' + esc(T('espTit')) + '</h2></div>' +
        '<label>' + esc(T('espNombre')) + '<input type="text" id="z-n" list="z-sug" maxlength="40" value="' + esc(d.nombre) + '"></label><datalist id="z-sug">' + T('espSug').map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>' +
        '<label>' + esc(T('espForma')) + '<select id="z-f">' + FORMAS_Z.map(function (f) { return '<option value="' + f + '"' + (f === d.forma ? ' selected' : '') + '>' + esc(T(f)) + '</option>'; }).join('') + '</select></label>' +
        '<div><span style="font-size:12.5px;color:#57534e">' + esc(T('espColor')) + '</span><div class="colores" id="z-c">' + COLORES_Z.map(function (c) { return '<button type="button" data-c="' + c + '" style="--c:' + c + '" aria-pressed="' + (c === d.color) + '" aria-label="' + c + '"></button>'; }).join('') + '</div></div>' +
        '<label class="chk"><input type="checkbox" id="z-cm"' + (d.comodin ? ' checked' : '') + '> ' + esc(T('espComodin')) + '</label>' +
        '<p class="nota">' + esc(nueva ? '' : T('espNota')) + '</p><p class="err" id="z-err"></p>' +
        '<div class="fila">' + (nueva ? '' : '<button class="b" id="z-del" style="color:#b3402f;margin-right:auto">' + esc(T('espQuitar')) + '</button>') + '<button class="b" id="z-x">' + esc(T('cancelar')) + '</button><button class="b p" id="z-ok">' + esc(T('listo')) + '</button></div></div>';
      M.appendChild(v); var inp = v.querySelector('#z-n'); inp.focus();
      var color = d.color, fin = function () { v.remove(); };
      v.querySelector('#z-c').addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (!b) return; color = b.dataset.c; v.querySelectorAll('[data-c]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
      v.addEventListener('click', function (e) { if (e.target === v) fin(); });
      v.querySelector('#z-x').onclick = fin;
      v.querySelector('#z-ok').onclick = function () {
        var n = inp.value.trim(), f = v.querySelector('#z-f').value, cm = v.querySelector('#z-cm').checked;
        if (!n) { v.querySelector('#z-err').textContent = T('espNombre') + '…'; inp.focus(); return; }
        if (cm) zonas.forEach(function (o) { if (o !== z) o.comodin = false; });          // un solo comodín
        fin();
        if (nueva) {
          if (f === 'poligono') return iniciarDibujo({ nombre: n, color: color, comodin: cm });
          guardarFoto(); var c = centroVisible(), w = f === 'circulo' ? 150 : 220;
          var zn = { id: 'z' + Date.now().toString(36), nombre: n, forma: f, x: Math.max(w / 2 + 20, c.x), y: Math.max(80, c.y), w: w, h: f === 'circulo' ? w : 130, color: color, comodin: cm };
          zonas.push(zn); marcar(); pintar(); return;
        }
        guardarFoto();
        if (f !== z.forma) {
          if (f === 'poligono') z.pts = aPoligono(z);
          else { var b = cajaZona(z); z.x = (b.x0 + b.x1) / 2; z.y = (b.y0 + b.y1) / 2; z.w = Math.max(40, b.x1 - b.x0); z.h = f === 'circulo' ? z.w : Math.max(40, b.y1 - b.y0); delete z.pts; }
          if (f === 'circulo') z.h = z.w;
        }
        z.nombre = n; z.forma = f; z.color = color; z.comodin = cm; marcar(); pintar();
      };
      if (!nueva) v.querySelector('#z-del').onclick = function () { guardarFoto(); zonas.splice(zonas.indexOf(z), 1); marcar(); fin(); pintar(); };
      v.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && ev.target.tagName !== 'BUTTON') { ev.preventDefault(); v.querySelector('#z-ok').click(); } if (ev.key === 'Escape') { ev.stopPropagation(); fin(); } });
    }
    function iniciarDibujo(datos) {
      st.dibujo = Object.assign({ pts: [] }, datos); st.sel = null;
      var b = document.createElement('div'); b.className = 'dibujo'; b.id = 'dibujo';
      b.innerHTML = '<span>' + esc(T('dibujar')) + '</span><button class="b" data-d="x">' + esc(T('cancelar')) + '</button><button class="b p" data-d="ok">' + esc(T('terminar')) + '</button>';
      $('lienzo').parentNode.appendChild(b); $('lienzo').classList.add('dibujando');
      b.addEventListener('click', function (e) { var x = e.target.closest('[data-d]'); if (x) terminarDibujo(x.dataset.d === 'ok'); });
    }
    function terminarDibujo(ok) {
      var d = st.dibujo; if (!d) return;
      if (ok && d.pts.length < 3) { aviso(T('faltanPuntos')); return; }
      st.dibujo = null; var b = $('dibujo'); if (b) b.remove(); $('lienzo').classList.remove('dibujando');
      if (ok) {
        var xs = d.pts.map(function (p) { return p[0]; }), ys = d.pts.map(function (p) { return p[1]; });
        var cx = (Math.min.apply(0, xs) + Math.max.apply(0, xs)) / 2, cy = (Math.min.apply(0, ys) + Math.max.apply(0, ys)) / 2;
        guardarFoto();
        zonas.push({ id: 'z' + Date.now().toString(36), nombre: d.nombre, forma: 'poligono', x: cx, y: cy, w: Math.max.apply(0, xs) - Math.min.apply(0, xs), h: Math.max.apply(0, ys) - Math.min.apply(0, ys),
          pts: d.pts.map(function (p) { return [p[0] - cx, p[1] - cy]; }), color: d.color, comodin: d.comodin });
        marcar(); pintar();
      } else pintarZonas();
    }
    $('lienzo').addEventListener('click', function (e) {
      var d = st.dibujo; if (!d || e.target.closest('.zoom') || e.target.closest('.dibujo')) return;
      e.stopPropagation(); var p = aPlano(e.clientX, e.clientY);
      if (d.pts.length >= 3 && Math.hypot(p.x - d.pts[0][0], p.y - d.pts[0][1]) < 14 / st.zoom) return terminarDibujo(true);
      d.pts.push([Math.max(4, p.x), Math.max(4, p.y)]); pintarZonas();
    }, true);

    /* ---------- imprimir: plano + lista por mesa, en una ventana aparte */
    function imprimir() {
      /* v1.3.3: A4 horizontal con margen de 12 mm (área útil 273 × 186 mm ≈ 1030 × 700 px). El plano se escala para caber JUNTO con la
         cabecera y la leyenda en la hoja 1 (antes medía hasta 640 px de alto y saltaba a la hoja 2). Marco fino alrededor del plano. */
      var c = caja(), esc2 = Math.min(1, 990 / c.w, 500 / c.h);
      var plano = $('escala').cloneNode(true); plano.style.transform = 'scale(' + esc2 + ')'; plano.className = 'escala';
      plano.querySelectorAll('.hit,.sel,.sobre,.encat,.gsel').forEach(function (e) { e.classList.remove('hit', 'sel', 'sobre', 'encat', 'gsel'); });
      plano.querySelectorAll('.za,.lazo').forEach(function (e) { e.remove(); });
      var listas = mesas.slice().sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es', { numeric: true }); }).map(function (m) {
        var filas = (orden[m.nombre] || []).map(function (s, k) { var g = s && porCod[s.split('.')[0]]; return '<tr><td>' + (k + 1) + '</td><td>' + (g ? '<i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' + col(g) + ';margin-right:5px"></i>' + esc(g.p.nombres[+s.split('.')[1] - 1]) + (g.p.n > 1 ? ' <small>(' + esc(g.nombre) + ')</small>' : '') : '<span style="color:#bbb">—</span>') + '</td></tr>'; }).join('');
        return '<section class="lt"><h3>' + esc(T('mesa')) + ' ' + esc(m.nombre) + ' <small>' + ocupados(m) + '/' + m.asientos + '</small></h3><table>' + filas + '</table></section>';
      }).join('');
      var ley = Object.keys(GRUPOS).filter(function (k) { return GRUPOS[k].n; }).map(function (k) { return '<span style="margin-right:12px"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:' + colorDe[k] + ';margin-right:4px"></i>' + esc(GRUPOS[k].nombre) + '</span>'; }).join('');
      var w = window.open('', '_blank'); if (!w) { aviso('Pop-up'); return; }
      w.document.write('<!doctype html><html lang="' + (L === TX.en ? 'en' : 'es') + '"><head><meta charset="utf-8"><title>' + esc(T('plano') + ' · ' + titulo) + '</title><style>' + CSS.replace(':host{all:initial}', '') +
        'body{margin:0;font:13px system-ui,sans-serif;color:#292524;background:#fff}h1{font:italic 700 26px Georgia,serif;margin:0 0 2px;color:#5b4423}h2{font:600 13px system-ui;color:#8a7f75;margin:0 0 10px}' +
        '.hoja{padding:0}.hoja1{height:185mm;overflow:hidden;display:flex;flex-direction:column}.cabp{display:flex;align-items:center;gap:12px;padding-bottom:6px;border-bottom:1px solid #e7dccb;margin-bottom:6px}.cabp img{height:42px;width:auto}.cabp .sep{width:1px;align-self:stretch;background:#d6d3d1}' +
        '.plano{position:relative;width:' + Math.ceil(c.w * esc2) + 'px;height:' + Math.ceil(c.h * esc2) + 'px;margin:4mm auto 0;padding:0;border:1.5px solid #cbbfae;border-radius:14px;overflow:hidden;background:#fffdf9;box-shadow:inset 0 0 0 5px #fff,inset 0 0 0 6px #efe7da;box-sizing:content-box}' +
        '.ley{font-size:12px;color:#57534e}.listas{columns:3;column-gap:8mm}.lt{break-inside:avoid;margin:0 0 6mm}.lt h3{font:italic 700 17px Georgia,serif;margin:0 0 3px;color:#5b4423;border-bottom:1px solid #d9c7a6}.lt h3 small{font:12px system-ui;color:#8a7f75}' +
        '.lt table{width:100%;border-collapse:collapse}.lt td{padding:2px 4px;border-bottom:1px dotted #e7e5e4;vertical-align:top}.lt td:first-child{width:22px;color:#a8a29e;font-variant-numeric:tabular-nums}.lt small{color:#8a7f75}' +
        '.salto{break-before:page}@page{size:A4 landscape;margin:12mm}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}</style></head><body>' +
        '<div class="hoja hoja1"><div class="cabp">' + (logo ? '<img src="' + esc(logo) + '" alt=""><span class="sep"></span>' : '') + '<div><h1>' + esc(titulo) + '</h1><h2>' + esc(T('plano')) + ' · ' + esc(T('hoja', { f: new Date().toLocaleString(L === TX.en ? 'en-US' : 'es-PE') })) + '</h2></div></div><div class="ley">' + ley + '</div><div class="plano">' + plano.outerHTML + '</div></div>' +
        '<div class="hoja salto"><h1>' + esc(titulo) + '</h1><h2>' + esc(T('lista')) + '</h2><div class="listas">' + listas + '</div></div>' +
        '<script>setTimeout(function(){print()},450)<\/script></body></html>');
      w.document.close();
    }

    /* ---------- guardar */
    function planoParaGuardar() {
      return { v: 1, actualizado: new Date().toISOString(),
        mesas: mesas.map(function (m) { return { id: m.id, nombre: m.nombre, forma: m.forma, asientos: m.asientos, x: Math.round(m.x), y: Math.round(m.y) }; }),
        orden: mesas.reduce(function (o, m) { o[m.nombre] = (orden[m.nombre] || []).slice(0, m.asientos); return o; }, {}),
        zonas: zonas.map(function (z) { var o = { id: z.id, nombre: z.nombre, forma: z.forma, x: Math.round(z.x), y: Math.round(z.y), w: Math.round(z.w), h: Math.round(z.h), color: z.color };
          if (z.comodin) o.comodin = true; if (z.forma === 'poligono') o.pts = z.pts.map(function (p) { return [Math.round(p[0]), Math.round(p[1])]; }); return o; }) };
    }
    function guardar() {
      if (lectura || !opts.guardar || st.guardando) return Promise.resolve(false);
      var cambios = G.filter(function (g) { return (g.mesa || '') !== (g.mesa0 || ''); }).map(function (g) { return { id: g.id, codigo: g.codigo, mesa: g.mesa || '' }; });
      st.guardando = true; $('b-guardar').textContent = T('guardando'); pintarStats();
      return Promise.resolve(opts.guardar({ cambios: cambios, plano: planoParaGuardar() })).then(function (ok) {
        st.guardando = false; $('b-guardar').textContent = T('guardar');
        if (ok !== false) { G.forEach(function (g) { g.mesa0 = g.mesa; }); st.sucio = false; aviso('✓ ' + T('guardado')); } else aviso(T('errGuardar'));
        pintarStats(); return ok !== false;
      }, function (e) { st.guardando = false; $('b-guardar').textContent = T('guardar'); aviso(T('errGuardar') + (e && e.message ? ' ' + e.message : '')); pintarStats(); return false; });
    }

    /* ---------- modo presentación en vivo (día del evento) */
    var vivoT = 0, relojT = 0, bienvenidaT = 0;
    /* v1.3.2: el avance se mide sobre TODOS los asientos asignados en el plano (también los de pendientes o de quienes dijeron que no y
       conservan su lugar): «llegaron X de N lugares asignados». Quien llega sin lugar en el plano se cuenta aparte (va al comodín). */
    function pintarMarcador() {
      var total = 0, lleg = 0;
      mesas.forEach(function (m) { (orden[m.nombre] || []).forEach(function (s) { if (!s) return; var g = porCod[s.split('.')[0]], j = +s.split('.')[1]; if (!g) return; total++; if (g.ingreso >= j) lleg++; }); });
      var fuera = G.reduce(function (s, g) { return s + (sinLugar(g) ? g.ingreso : 0); }, 0), cm = comodines()[0];
      $('marcador').innerHTML = '<b>' + lleg + '</b><span>' + esc(T('vivoS')) + ' · ' + esc(T('asignadosDe', { n: total })) + '</span><span class="barra"><i style="width:' + (total ? Math.min(100, lleg / total * 100) : 0) + '%"></i></span><span>' + (total ? Math.round(lleg / total * 100) : 0) + '%</span>' +
        (fuera ? '<span class="extra">+' + esc(T('sinLugarN', { n: fuera })) + (cm ? ' ' + esc(T('aComodin', { z: cm.nombre })) : '') + '</span>' : '');
    }
    function pintarLeyendaVivo() {
      var ly = $('lyvivo'); if (!ly) return;
      var ks = Object.keys(GRUPOS).filter(function (k) { return GRUPOS[k].n; }).sort(function (a, b) { return (a === '') - (b === '') || GRUPOS[b].n - GRUPOS[a].n; });
      ly.innerHTML = '<b>' + esc(T('lyT')) + '</b>' + (ks.length > 1 ? ks.map(function (k) { return '<span><i style="--c:' + colorDe[k] + '"></i>' + esc(GRUPOS[k].nombre) + '</span>'; }).join('') : '') +
        '<span><i class="ok">✓</i>' + esc(T('lyLlego')) + '</span><span><i class="esp"></i>' + esc(T('lyEspera')) + '</span><span><i class="no"></i>' + esc(T('lyNo')) + '</span>' +
        (comodines().length ? '<span><i class="cm" style="box-shadow:inset 0 0 0 2px ' + comodines()[0].color + '"></i>' + esc(comodines()[0].nombre) + ' · ' + esc(T('comodin')) + '</span>' : '');
    }
    function pintarLlegadas(nuevos) {
      var l = G.filter(function (g) { return g.ingreso > 0; }).sort(function (a, b) { return new Date(b.ingresoF || 0) - new Date(a.ingresoF || 0); }).slice(0, 25);
      $('llegadas').innerHTML = l.length ? l.map(function (g) {
        var h = g.ingresoF ? new Date(g.ingresoF).toLocaleTimeString(L === TX.en ? 'en-US' : 'es-PE', { hour: '2-digit', minute: '2-digit' }) : '';
        var cm = comodines()[0], donde = !sinLugar(g) ? T('mesaDe', { m: g.mesa }) : cm ? T('aComodin', { z: cm.nombre }) : T('sinLugar');
        return '<li class="' + (nuevos && nuevos[g.codigo] ? 'nuevo' : '') + '" style="--c:' + col(g) + '"><i></i><b>' + esc(g.nombre) + '</b><span>' + esc(donde) + ' · ' + g.ingreso + ' ' + esc(g.ingreso === 1 ? T('persona') : T('personas')) + '</span><time>' + esc(h) + '</time></li>'; }).join('')
        : '<li style="grid-template-columns:1fr"><span style="grid-column:1">' + esc(T('vivoEsp')) + '</span></li>';
    }
    function bienvenida(g, ms) {
      var v = raiz.querySelector('.bienvenida'); if (v) v.remove();
      var d = document.createElement('div'); d.className = 'bienvenida'; d.innerHTML = '<small>' + esc(T('vivoBien')) + '</small><b>' + esc(g.nombre) + '</b>' + '<span>' + esc(!sinLugar(g) ? T('mesaDe', { m: g.mesa }) : comodines()[0] ? T('aComodin', { z: comodines()[0].nombre }) : T('sinLugar')) + '</span>';
      M.appendChild(d); clearTimeout(bienvenidaT); bienvenidaT = setTimeout(function () { d.remove(); }, ms || 5200);   // encima del zoom
    }
    /* v1.3.5 · Cada llegada, una por una: confeti + «¡Bienvenido!» + la mesa en grande (zoom) con su sitio resaltado; luego se cierra
       sola y el sitio queda resaltado en el plano general (como una búsqueda), con el plano desplazado hasta esa mesa. Si llegan
       muchos a la vez (un bus), cada turno se acorta para no quedarse atrás. */
    var colaVivo = [], enCurso = false, vivoHitT = 0, turnoT = 0;
    function encolarLlegadas(lista) { lista.forEach(function (g) { if (g && colaVivo.indexOf(g) < 0) colaVivo.push(g); }); if (!enCurso) siguienteLlegada(); }
    function siguienteLlegada() {
      var g = colaVivo.shift(); if (!g) { enCurso = false; return; }
      enCurso = true; clearTimeout(vivoHitT);
      var n = colaVivo.length, dur = n > 8 ? 1500 : n > 3 ? 2400 : 3800, conMesa = !sinLugar(g);
      confeti(raiz); bienvenida(g, dur + (n ? 600 : 4500));
      if (conMesa) { st.vivoHit = null; abrirZoom(g.mesa, g.codigo); }
      turnoT = setTimeout(function () {
        cerrarZoom();
        if (conMesa) { st.vivoHit = {}; st.vivoHit[g.codigo] = 1; pintarMesas(); irAMesa(g.mesa); }
        vivoHitT = setTimeout(function () { st.vivoHit = null; pintarMesas(); }, colaVivo.length ? 700 : 6500);
        setTimeout(siguienteLlegada, colaVivo.length ? 700 : 0);
      }, conMesa ? dur : Math.min(dur, 1800));
    }
    function actualizar(lista) {
      var nuevos = {}, recien = {}, ultimo = null;
      (lista || []).map(leer).forEach(function (x) {
        var g = porCod[x.codigo]; if (!g) return;
        if (x.ingreso > g.ingreso) { nuevos[g.codigo] = 1; for (var j = g.ingreso + 1; j <= x.ingreso; j++) recien[g.codigo + '.' + j] = 1; if (!ultimo || new Date(x.ingresoF || 0) > new Date(ultimo.ingresoF || 0)) ultimo = x; }
        g.ingreso = x.ingreso; g.ingresoF = x.ingresoF;
        if (x.asistencia !== g.asistencia) { g.asistencia = x.asistencia; g.conf = x.conf; }
      });
      var hay = Object.keys(nuevos).length;
      if (hay || !vivoT) { pintarMesas(recien); pintarMarcador(); pintarLlegadas(nuevos); }
      if (hay) encolarLlegadas(Object.keys(nuevos).map(function (c) { return porCod[c]; }).sort(function (a, b) { return new Date(a.ingresoF || 0) - new Date(b.ingresoF || 0); }));
      return hay;
    }
    function iniciarVivo() {
      pintarLlegadas(); pintarMarcador(); pintarLeyendaVivo();
      var reloj = function () { $('reloj').textContent = new Date().toLocaleTimeString(L === TX.en ? 'en-US' : 'es-PE', { hour: '2-digit', minute: '2-digit' }); };
      reloj(); relojT = setInterval(reloj, 10000);
      if (opts.fuente) vivoT = setInterval(function () { Promise.resolve(opts.fuente()).then(function (l) { if (l) actualizar(l); }).catch(function () {}); }, opts.cada || 3000);
      $('b-full').onclick = function () { var el = host; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().then(function () { setTimeout(ajustar, 300); }).catch(function () {}); };
      window.addEventListener('resize', ajustarLuego);
    }
    var ajT = 0; function ajustarLuego() { clearTimeout(ajT); ajT = setTimeout(ajustar, 200); }

    /* ---------- cerrar */
    function cerrar(forzar) {
      if (!forzar && st.sucio && !lectura && !confirm(T('salirSin'))) return;
      clearInterval(vivoT); clearInterval(relojT); clearTimeout(turnoT); clearTimeout(vivoHitT); colaVivo = []; window.removeEventListener('resize', ajustarLuego);
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
      document.removeEventListener('keydown', teclas, true); document.documentElement.style.overflow = prevOverflow; host.remove();
      if (opts.alCerrar) opts.alCerrar();
    }
    function teclas(e) {
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        if (st.dibujo) return terminarDibujo(false);
        var v = raiz.querySelector('.velo:not(.zm)'); if (v) return v.remove();
        if (zoomAbierto) return cerrarZoom();
        if (st.grupo) { st.grupo = null; return marcarGrupo(); }
        if (st.sel) { st.sel = null; pintarMesas(); pintarLado(); } else cerrar();
      }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !lectura) { e.preventDefault(); deshacer(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !lectura) { e.preventDefault(); guardar(); }
      else if (st.grupo && !lectura && !raiz.querySelector('.velo') && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test((e.composedPath()[0] || {}).tagName || ''))) {
        var d = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[e.key];
        if (d) { e.preventDefault(); guardarFoto(); moverGrupo(posGrupo(), d[0] * (e.shiftKey ? 5 : 1), d[1] * (e.shiftKey ? 5 : 1)); marcar(); }
        else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); borrarGrupo(); }
      }
    }
    document.addEventListener('keydown', teclas, true);
    if ($('b-cerrar')) $('b-cerrar').onclick = function () { cerrar(); };
    if (!vivo) { $('b-print').onclick = imprimir; $('b-ayuda').onclick = function () { $('ayuda').hidden = !$('ayuda').hidden; }; }
    /* la búsqueda resalta en el plano hasta que se borre; se lleva la vista a la primera coincidencia solo cuando cambia el texto */
    var qT = 0;
    $('q').addEventListener('input', function (e) {
      st.q = e.target.value; pintarMesas(); pintarLado(); if (zoomAbierto) pintarZoom();
      clearTimeout(qT); qT = setTimeout(function () { var h = hits()[0]; if (h) irAMesa(h.mesa); }, 350);
    });
    if (!lectura) {
      $('b-mesa').onclick = function () { var m = nuevaMesa(10); pintar(); setTimeout(function () { irAMesa(m.nombre); }, 30); };
      $('b-sug').onclick = dialogoSugerir; $('b-undo').onclick = deshacer; $('b-guardar').onclick = guardar;
      $('b-zona').onclick = function () { if (!st.dibujo) dialogoZona(null); };
      $('b-lazo').onclick = function () { st.lazo = !st.lazo; this.classList.toggle('on', st.lazo); this.setAttribute('aria-pressed', String(st.lazo)); $('lienzo').classList.toggle('lazoon', st.lazo); };
      $('c-pend').onchange = function (e) { st.pend = e.target.checked; pintarLado(); };
      $('c-no').onchange = function (e) { st.no = e.target.checked; pintarLado(); };
    }

    reconstruir(PL.orden); pintar(); requestAnimationFrame(ajustar);
    if (vivo) iniciarVivo();
    if (!mesas.length && !lectura) $('ayuda').hidden = false;
    if (opts.mesa) abrirZoom(opts.mesa, opts.codigo);
    return { cerrar: cerrar, guardar: guardar, plano: planoParaGuardar, actualizar: actualizar, zoom: abrirZoom, sugerir: sugerir };
  }

  window.PYD_MESAS = { abrir: abrir, personas: function (i, idioma) { return personas(leer(i), idioma); }, posiciones: posiciones, medida: medida, svgMesa: svgMesa, icono: icono, VERSION: 'v1.3.2' };
})();
