/* elegir-mesa.js — «Elige tu mesa» del RSVP · Parte y Detalles · v1.3.4
 *
 * Como elegir butacas en el cine: el invitado ve el plano del salón (mesas, pista, DJ, barra…) con los sitios libres y ocupados
 * (con el nombre corto de quien lo separó) y separa tantas sillas como pases confirmó. Solo puede tomar sillas LIBRES o mover las
 * suyas; nunca tocar las de otro. Gana quien llega primero: el servidor bloquea el evento en cada elección (rsvp_elegir_asiento).
 *
 * Se activa por evento: formulario.elegir_mesa = true (Panel › Configuración › Formulario › «Elegir su mesa»).
 * Lo carga rsvp.js a pedido (PYD.ruta('elegir')) junto con mesas.js (dibujo de cada mesa: PYD_MESAS.svgMesa).
 *
 *   PYD_ELEGIR.abrir({ codigo, lang, acento, nombre, alCambiar(invitado) })
 *
 * Sin librerías. Vive en su propio Shadow DOM (no hereda estilos de la página ni del Canva).
 */
(function () {
  'use strict';
  if (window.PYD_ELEGIR) return;
  var TX = {
    es: { titulo: 'Elige tu mesa', separa1: 'Separa tu sitio', separaN: 'Separa {n} sitios juntos', libres: '{n} libres', llena: 'Llena', tuya: 'Tu mesa',
          plano: 'Toca una mesa para ver sus sitios', volver: '← Plano', separar: 'Separar aquí', separando: 'Separando…', soltar: 'Liberar mi sitio',
          soltarConf: '¿Liberar tu sitio? Otra persona podría tomarlo.', paso1: 'Toca una mesa con sitios libres (las que laten en verde)',
          paso2: 'Ahora toca {n} sitio(s) libre(s): los círculos blancos que laten', paso3: '¡Bien! Toca «Separar aquí» para guardarlo',
          yaTienes: 'Tu sitio está en la mesa {m}. Puedes cerrar o cambiarte.', aquiOk: 'Aquí te sientas: mesa {m}',
          verPase: 'Listo · ver mi pase', exito: '¡Sitio separado!', exitoSub: 'Mesa {m} · ya es tuyo. ¡Te esperamos!', seguir: 'Ver el plano',
          elige1: 'Toca un sitio libre', eligeN: 'Toca {n} sitios libres ({k}/{n})', listo: '¡Listo! Tu sitio está en la mesa {m}', listoN: '¡Listo! Tus sitios están en la mesa {m}',
          ganado: 'Alguien acaba de separar ese sitio. Elige otro 🙂', cerrado: 'La elección de mesas ya cerró. La organización te ubicará.',
          confirma: 'Primero confirma que vas.', error: 'No se pudo guardar. Revisa tu conexión e inténtalo otra vez.', cargando: 'Cargando el plano…',
          noPlano: 'La organización todavía está armando el plano. Vuelve a mirar en un rato.', soltado: 'Liberaste tu sitio. Elige otro cuando quieras.',
          cierra: 'Cierra el {f}', regla: 'Los sitios se separan por orden de llegada: coordina con tus amigos y sepárenlos juntos.',
          aqui: '✓ Aquí te sientas. Para cambiar, toca otros sitios libres (o vuelve al plano).', libre: 'Libre', ocupado: 'Ocupado', tuyo: 'Tu sitio', elegido: 'Elegido', mesa: 'Mesa', cerrar: 'Cerrar', actualizado: 'Plano actualizado' },
    en: { titulo: 'Pick your table', separa1: 'Save your seat', separaN: 'Save {n} seats together', libres: '{n} free', llena: 'Full', tuya: 'Your table',
          plano: 'Tap a table to see its seats', volver: '← Plan', separar: 'Save here', separando: 'Saving…', soltar: 'Release my seat',
          soltarConf: 'Release your seat? Someone else could take it.', paso1: 'Tap a table with free seats (the ones pulsing in green)',
          paso2: 'Now tap {n} free seat(s): the pulsing white circles', paso3: 'Great! Tap “Save here” to keep it',
          yaTienes: 'Your seat is at table {m}. You can close or move.', aquiOk: 'You sit here: table {m}',
          verPase: 'Done · see my pass', exito: 'Seat saved!', exitoSub: 'Table {m} · it’s yours. See you there!', seguir: 'See the plan',
          elige1: 'Tap a free seat', eligeN: 'Tap {n} free seats ({k}/{n})', listo: 'Done! Your seat is at table {m}', listoN: 'Done! Your seats are at table {m}',
          ganado: 'Someone just took that seat. Pick another one 🙂', cerrado: 'Table picking is closed. The organizers will seat you.',
          confirma: 'Please confirm you are coming first.', error: 'Couldn’t save. Check your connection and try again.', cargando: 'Loading the plan…',
          noPlano: 'The organizers are still drawing the plan. Check again later.', soltado: 'You released your seat. Pick another one anytime.',
          cierra: 'Closes {f}', regla: 'Seats are first come, first served: agree with your friends and save them together.',
          aqui: '✓ This is your seat. To change it, tap other free seats (or go back to the plan).', libre: 'Free', ocupado: 'Taken', tuyo: 'Your seat', elegido: 'Selected', mesa: 'Table', cerrar: 'Close', actualizado: 'Plan updated' }
  };
  var CSS = ':host{all:initial}*{box-sizing:border-box}' +
    '.v{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#f6f3ee;color:#292524;font:15px/1.4 Montserrat,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;animation:ap .28s ease}' +
    '@keyframes ap{from{opacity:0;transform:translateY(12px)}}' +
    '.cab{display:flex;align-items:center;gap:10px;padding:12px 14px calc(10px);padding-top:max(12px,env(safe-area-inset-top));background:#fff;border-bottom:1px solid #e7e5e4}' +
    '.cab h2{margin:0;font:700 18px/1.15 inherit;flex:1;min-width:0}.cab h2 small{display:block;font-size:12.5px;font-weight:500;color:#78716c;margin-top:2px}' +
    '.b{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid #d6d3d1;background:#fff;font-weight:600;font-size:14px;color:#292524;-webkit-tap-highlight-color:transparent}' +
    '.b:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.b.p{background:var(--ac);border-color:var(--ac);color:#fff}.b[disabled]{opacity:.45;pointer-events:none}.b.x{width:40px;padding:0;font-size:18px}' +
    '.cuerpo{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;position:relative}' +
    '.regla{margin:10px 14px 0;padding:9px 12px;border-radius:12px;background:#fff;border:1px dashed color-mix(in srgb,var(--ac) 55%,#fff);font-size:13px;color:#57534e}' +
    '.lienzo{padding:8px 8px 18px;overflow-x:auto}.lienzo svg{display:block;width:100%;min-width:720px;height:auto;touch-action:manipulation}' +
    '.m{cursor:pointer}.m:hover .disco,.m:focus .disco{stroke-width:4}.m:focus{outline:none}' +
    '.zoom{padding:10px 12px 18px;max-width:640px;margin:0 auto}.zoom h3{margin:4px 0 0;text-align:center;font:italic 700 34px/1.1 Georgia,serif;color:var(--ac)}' +
    '.ley{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 14px;margin:6px 0 2px;font-size:12.5px;color:#57534e}.ley i{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:5px;vertical-align:-1px;border:2px solid #ddd2c0;background:#fff}' +
    '.ley i.o{background:#a8a29e;border-color:#fff}.ley i.t{background:var(--ac);border-color:#292524}.ley i.e{background:#16a34a;border-color:#292524}' +
    '.pie{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center;padding:10px 14px;padding-bottom:max(10px,env(safe-area-inset-bottom));background:#fff;border-top:1px solid #e7e5e4}' +
    '.pie .info{flex-basis:100%;text-align:center;font-size:13.5px;font-weight:600;color:#57534e;min-height:1.2em}' +
    '.toast{position:absolute;left:50%;top:14px;transform:translateX(-50%);max-width:calc(100% - 28px);padding:10px 14px;border-radius:12px;background:#292524;color:#fff;font-size:13.5px;font-weight:600;box-shadow:0 10px 30px rgba(0,0,0,.2);z-index:3;animation:ap .25s ease}' +
    '.toast.ok{background:#15803d}.toast.mal{background:#b91c1c}' +
    '.vacio{padding:40px 20px;text-align:center;color:#78716c}' +
    /* v1.3.6 · guía paso a paso: banner con el paso actual, mesas/sitios que laten y botón que llama a la acción */
    '.paso{display:flex;align-items:center;gap:10px;margin:10px 14px 0;padding:11px 14px;border-radius:14px;background:var(--ac);color:#fff;font-weight:700;font-size:14.5px;line-height:1.3;box-shadow:0 8px 22px rgba(0,0,0,.14);animation:ap .3s ease}' +
    '.paso .n{display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:50%;background:#fff;color:var(--ac);font-size:15px}.paso.ok{background:#15803d}.paso.ok .n{color:#15803d}' +
    '.m.cabe .disco{animation:llama 1.5s ease-in-out infinite}@keyframes llama{50%{stroke-width:10;stroke-opacity:.5}}' +
    '.zoom.elige g.s-libre circle{animation:sitio 1.2s ease-in-out infinite;transform-box:fill-box;transform-origin:center}@keyframes sitio{50%{transform:scale(1.28);stroke:#16a34a;stroke-width:3.5}}' +
    '.b.p.llama{animation:boton 1.1s ease-in-out infinite}@keyframes boton{50%{box-shadow:0 0 0 9px rgba(22,163,74,.28);transform:scale(1.05)}}' +
    '.exito{position:absolute;inset:0;z-index:4;display:grid;place-items:center;padding:20px;background:rgba(246,243,238,.94);animation:ap .3s ease}' +
    '.exito .c{width:min(100%,380px);padding:26px 20px 20px;border-radius:22px;background:#fff;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.18)}' +
    '.exito .ic{display:grid;place-items:center;width:74px;height:74px;margin:0 auto 10px;border-radius:50%;background:#15803d;color:#fff;font-size:42px;font-weight:800;animation:pop .5s cubic-bezier(.3,1.6,.5,1)}' +
    '@keyframes pop{from{transform:scale(.2)}}.exito h3{margin:0;font:800 24px/1.15 inherit}.exito p{margin:6px 0 16px;color:#57534e}.exito .fila{display:flex;flex-direction:column;gap:8px}' +
    '.confeti{position:fixed;inset:0;pointer-events:none;z-index:5}' +
    '@media (min-width:900px){.lienzo{max-width:1100px;margin:0 auto}}';

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ini(n) { var w = String(n || '').replace(/^acompañante de\s+/i, '+').split(/\s+/).filter(Boolean); return w[0] === '+' ? '+' + ((w[1] || '')[0] || '') : ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase(); }

  function abrir(o) {
    o = o || {};
    var API = window.BODA, P = window.PYD || {}, M = window.PYD_MESAS, L = TX[o.lang] || TX.es;
    var T = function (k, v) { var s = L[k] || TX.es[k] || k; return v ? s.replace(/\{(\w+)\}/g, function (m, x) { return v[x] != null ? v[x] : m; }) : s; };
    if (!API || !M) return;
    var host = document.createElement('div'); host.id = 'pyd-elegir'; document.body.appendChild(host);
    var raiz = host.attachShadow({ mode: 'open' }), prevOv = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    raiz.innerHTML = '<style>' + CSS + '</style><div class="v" role="dialog" aria-modal="true" aria-label="' + esc(T('titulo')) + '" style="--ac:' + esc(o.acento || '#0f766e') + '">' +
      '<div class="cab"><h2 id="tit">' + esc(T('titulo')) + '<small id="sub"></small></h2><button class="b x" id="x" aria-label="' + esc(T('cerrar')) + '">✕</button></div>' +
      '<div class="cuerpo" id="cuerpo"><p class="vacio">' + esc(T('cargando')) + '</p></div>' +
      '<div class="pie" id="pie"><span class="info" id="info"></span></div></div>';
    var $ = function (id) { return raiz.getElementById(id); };
    var st = { plano: null, n: 1, mesa: '', abierto: true, cierre: null, vista: 'plano', zoom: null, sel: [], ocupado: false, timer: 0 };

    function cerrar() { clearInterval(st.timer); document.documentElement.style.overflow = prevOv; host.remove(); document.removeEventListener('keydown', tecla, true); if (o.alCerrar) o.alCerrar({ mesa: st.mesa }); }
    /* confeti (al separar el sitio) */
    function confeti() {
      var cv = document.createElement('canvas'); cv.className = 'confeti'; raiz.querySelector('.v').appendChild(cv);
      var ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight, Pp = [], col = ['#16a34a', '#f59e0b', '#e11d48', '#0ea5e9', '#a855f7', o.acento || '#0f766e'];
      for (var i = 0; i < 160; i++) Pp.push({ x: W / 2, y: H * .45, vx: (Math.random() - .5) * 20, vy: -Math.random() * 19 - 5, r: 3 + Math.random() * 4, c: col[i % col.length], a: 0, va: (Math.random() - .5) * .3 });
      var t0 = performance.now();
      (function paso(t) { var dt = Math.min(2, (t - t0) / 16.7); t0 = t; ctx.clearRect(0, 0, W, H); var vivos = 0;
        Pp.forEach(function (p) { p.vy += .5 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va; if (p.y < H + 20) vivos++; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); });
        if (vivos && cv.isConnected) requestAnimationFrame(paso); else cv.remove(); })(t0);
    }
    function banner(txt, n, ok) { return '<div class="paso' + (ok ? ' ok' : '') + '" role="status"><span class="n">' + (ok ? '✓' : n) + '</span><span>' + esc(txt) + '</span></div>'; }
    function tecla(e) { if (e.key === 'Escape') { e.stopPropagation(); if (st.vista === 'zoom') verPlano(); else cerrar(); } }
    document.addEventListener('keydown', tecla, true);
    $('x').onclick = cerrar;
    function aviso(t, tipo) { var a = raiz.querySelector('.toast'); if (a) a.remove(); a = document.createElement('div'); a.className = 'toast ' + (tipo || ''); a.textContent = t; $('cuerpo').parentNode.insertBefore(a, $('cuerpo')); a.style.top = ($('cuerpo').offsetTop + 10) + 'px'; setTimeout(function () { a.remove(); }, 3600); }

    function leer() {
      return API.rpc('rsvp_plano', { p_proyecto: P.slug, p_codigo: o.codigo }, 12000).then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || 'plano');
        st.plano = r.plano; st.n = Math.max(1, r.necesitas || 1); st.mesa = r.mesa || ''; st.abierto = !!(r.estado && r.estado.abierto); st.cierre = r.estado && r.estado.cierre;
        if (!r.necesitas) st.n = 0;
        return r;
      });
    }
    function subtitulo() {
      var f = st.cierre ? new Date(st.cierre) : null, fx = f && !isNaN(f) ? f.toLocaleString(o.lang === 'en' ? 'en-US' : 'es-PE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
      $('sub').textContent = (st.n > 1 ? T('separaN', { n: st.n }) : T('separa1')) + (fx && st.abierto ? ' · ' + T('cierra', { f: fx }) : '');
    }
    function libresDe(m) { return m.sillas.filter(function (x) { return !x; }).length; }
    function esMia(m) { return m.sillas.some(function (x) { return x && x.t; }); }

    /* ---------- plano completo */
    function verPlano() {
      st.vista = 'plano'; st.zoom = null; st.sel = [];
      var pl = st.plano;
      if (!pl || !pl.mesas || !pl.mesas.length) { $('cuerpo').innerHTML = '<p class="vacio">' + esc(T('noPlano')) + '</p>'; pie(); return; }
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, ext = function (a, b, c, d) { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
      pl.mesas.forEach(function (m) { var md = M.medida(m), r = Math.max(md.w, md.h) / 2 + 40; ext(m.x - r, m.y - r, m.x + r, m.y + r); });
      (pl.zonas || []).forEach(function (z) {
        if (z.forma === 'poligono' && z.pts) z.pts.forEach(function (p) { ext(z.x + p[0], z.y + p[1], z.x + p[0], z.y + p[1]); });
        else ext(z.x - z.w / 2, z.y - z.h / 2, z.x + z.w / 2, z.y + z.h / 2);
      });
      var pad = 30; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
      var s = '<svg viewBox="' + [x0, y0, x1 - x0, y1 - y0].map(function (v) { return v.toFixed(0); }).join(' ') + '" role="img" aria-label="' + esc(T('plano')) + '">';
      (pl.zonas || []).forEach(function (z) {
        var c = z.color || '#57534e', f = ' fill="' + c + '" fill-opacity=".12" stroke="' + c + '" stroke-opacity=".7" stroke-width="3"';
        if (z.forma === 'circulo') s += '<circle cx="' + z.x + '" cy="' + z.y + '" r="' + z.w / 2 + '"' + f + '/>';
        else if (z.forma === 'poligono' && z.pts) s += '<polygon points="' + z.pts.map(function (p) { return (z.x + p[0]) + ',' + (z.y + p[1]); }).join(' ') + '"' + f + '/>';
        else s += '<rect x="' + (z.x - z.w / 2) + '" y="' + (z.y - z.h / 2) + '" width="' + z.w + '" height="' + z.h + '" rx="16"' + f + '/>';
        var fs = Math.max(16, Math.min(30, Math.min(z.w, z.h) / 4));
        s += '<text x="' + z.x + '" y="' + (z.y + fs / 3) + '" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="' + fs.toFixed(0) + '" fill="' + c + '">' + esc(z.nombre) + '</text>';
      });
      pl.mesas.forEach(function (m, i) {
        var md = M.medida(m), lib = libresDe(m), mia = esMia(m), cabe = lib >= st.n || mia, ac = 'var(--ac)';
        var col = mia ? ac : !lib ? '#a8a29e' : cabe ? '#16a34a' : '#d97706';
        s += '<g class="m' + (st.abierto && st.n && !st.mesa && cabe && !mia ? ' cabe' : '') + '" data-m="' + i + '" tabindex="0" role="button" aria-label="' + esc(T('mesa') + ' ' + m.nombre + ' · ' + (lib ? T('libres', { n: lib }) : T('llena'))) + '" transform="translate(' + m.x + ' ' + m.y + ')">';
        var pos = M.posiciones(m);
        pos.forEach(function (p, k) { var o2 = m.sillas[k]; s += '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="13" fill="' + (o2 ? (o2.t ? 'var(--ac)' : '#a8a29e') : '#fff') + '" stroke="' + (o2 && o2.t ? '#292524' : '#d6d3d1') + '" stroke-width="2"/>'; });
        s += m.forma === 'redonda' ? '<circle class="disco" r="' + md.w / 2 + '" fill="#fff" stroke="' + col + '" stroke-width="3"/>' : '<rect class="disco" x="' + (-md.w / 2) + '" y="' + (-md.h / 2) + '" width="' + md.w + '" height="' + md.h + '" rx="10" fill="#fff" stroke="' + col + '" stroke-width="3"/>';
        s += '<text y="' + (md.h > 80 ? -2 : 6) + '" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="' + Math.min(44, md.h * .42).toFixed(0) + '" fill="#44403c">' + esc(m.nombre) + '</text>';
        if (md.h > 80) s += '<text y="30" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="21" fill="' + col + '">' + esc(mia ? '✓ ' + T('tuya') : lib ? T('libres', { n: lib }) : T('llena')) + '</text>';
        s += '</g>';
      });
      s += '</svg>';
      var guia = !st.abierto || !st.n ? '' : st.mesa ? banner(T('yaTienes', { m: st.mesa }), 0, true) : banner(T('paso1'), 1);
      $('cuerpo').innerHTML = guia + (st.abierto && !st.mesa ? '<p class="regla">' + esc(T('regla')) + '</p>' : '') + '<div class="lienzo">' + s + '</div>';
      $('cuerpo').querySelectorAll('.m').forEach(function (g) {
        var ir = function () { verMesa(+g.dataset.m); };
        g.addEventListener('click', ir); g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ir(); } });
      });
      pie();
    }

    /* ---------- una mesa en grande: tocar sitios libres */
    function verMesa(i, listo) {
      var m = st.plano.mesas[i]; if (!m) return;
      st.vista = 'zoom'; st.zoom = i; st.listo = !!listo;
      if (!listo && !st.sel.length && esMia(m)) st.sel = m.sillas.map(function (x, k) { return x && x.t ? k : -1; }).filter(function (k) { return k >= 0; });
      pintarMesa(); $('cuerpo').scrollTop = 0;
    }
    function pintarMesa() {
      var m = st.plano.mesas[st.zoom], ac = o.acento || '#0f766e';
      var sillas = m.sillas.map(function (x, k) {
        var el = st.sel.indexOf(k) >= 0;
        if (el) return { clase: 'hit', color: '#16a34a', txt: '✓', nombre: (o.nombre ? String(o.nombre).split(/[\s,]+/)[0] : T('elegido')), grupo: 'sel' };
        if (!x) return { clase: 'libre', nombre: '' };
        if (x.t) return { clase: 'mio', color: ac, txt: '✓', nombre: x.n };      // suyo pero no elegido ahora (se soltará si confirma otros)
        return { clase: 'ocupado', color: '#78716c', txt: ini(x.n), nombre: x.n, toca: false };
      });
      var falta = st.abierto && st.n && !(st.listo && !st.sel.length) && st.sel.length < st.n;
      var guia = !st.abierto || !st.n ? '' : st.listo && !st.sel.length ? banner(T('aquiOk', { m: m.nombre }), 0, true) : st.sel.length >= st.n ? banner(T('paso3'), 3) : banner(T('paso2', { n: st.n - st.sel.length }), 2);
      $('cuerpo').innerHTML = guia + '<div class="zoom' + (falta ? ' elige' : '') + '"><h3>' + esc(T('mesa') + ' ' + m.nombre) + '</h3>' +
        '<div class="ley"><span><i></i>' + esc(T('libre')) + '</span><span><i class="o"></i>' + esc(T('ocupado')) + '</span><span><i class="t"></i>' + esc(T('tuyo')) + '</span><span><i class="e"></i>' + esc(T('elegido')) + '</span></div>' +
        M.svgMesa(m, sillas, { titulo: m.nombre, nombres: true, sinNumeros: true, clic: true, ext: 150, alto: 62 }) + '</div>';
      $('cuerpo').querySelectorAll('[data-k]').forEach(function (g) { g.addEventListener('click', function () { tocar(+g.dataset.k); }); });
      pie();
    }
    function tocar(k) {
      if (!st.abierto || st.ocupado) return;
      var m = st.plano.mesas[st.zoom], x = m.sillas[k];
      if (x && !x.t) { aviso(T('ocupado') + ': ' + x.n); return; }
      st.listo = false; var i = st.sel.indexOf(k);
      if (i >= 0) st.sel.splice(i, 1);
      else { if (st.sel.length >= st.n) st.sel.shift(); st.sel.push(k); }
      pintarMesa();
    }

    /* ---------- pie: instrucciones y acciones */
    function pie() {
      var b = '', info = '';
      if (!st.abierto) info = T('cerrado');
      else if (!st.n) info = T('confirma');
      else if (st.vista === 'plano') info = T('plano');
      else if (st.listo && !st.sel.length) info = T('aqui');
      else info = st.n > 1 ? T('eligeN', { n: st.n, k: st.sel.length }) : T('elige1');
      if (st.vista === 'zoom') b += '<button class="b" id="b-volver">' + esc(T('volver')) + '</button>';
      if (st.abierto && st.mesa) b += '<button class="b" id="b-soltar">' + esc(T('soltar')) + '</button>';
      var listoAqui = st.vista === 'zoom' && st.listo && !st.sel.length;
      if (st.vista === 'zoom' && st.abierto && st.n && !listoAqui) b += '<button class="b p' + (st.sel.length === st.n ? ' llama' : '') + '" id="b-ok"' + (st.sel.length === st.n ? '' : ' disabled') + '>' + esc(T('separar')) + '</button>';
      if (st.mesa && (st.vista === 'plano' || listoAqui)) b += '<button class="b p" id="b-pase">' + esc(T('verPase')) + '</button>';
      $('pie').innerHTML = '<span class="info" id="info">' + esc(info) + '</span>' + b;
      var v = $('b-volver'), so = $('b-soltar'), ok = $('b-ok'), bp = $('b-pase');
      if (bp) bp.onclick = cerrar;
      if (v) v.onclick = function () { st.sel = []; verPlano(); };
      if (so) so.onclick = function () { if (confirm(T('soltarConf'))) guardar('', []); };
      if (ok) ok.onclick = function () { guardar(st.plano.mesas[st.zoom].nombre, st.sel.slice()); };
      subtitulo();
    }
    function guardar(mesa, asientos) {
      st.ocupado = true; var ok = $('b-ok'); if (ok) { ok.disabled = true; ok.textContent = T('separando'); }
      API.rpc('rsvp_elegir_asiento', { p_proyecto: P.slug, p_codigo: o.codigo, p_mesa: mesa, p_asientos: asientos }, 15000).then(function (r) {
        st.ocupado = false;
        if (r && r.plano) st.plano = r.plano;
        if (r && r.ok) {
          st.mesa = r.mesa || ''; st.sel = [];
          if (o.alCambiar) o.alCambiar(r.invitado);
          if (mesa) {
            var i = st.plano.mesas.findIndex(function (x) { return x.nombre === mesa; }); verMesa(i, true); confeti();
            var ex = document.createElement('div'); ex.className = 'exito'; ex.setAttribute('role', 'alertdialog');
            ex.innerHTML = '<div class="c"><div class="ic" aria-hidden="true">✓</div><h3>' + esc(T('exito')) + '</h3><p>' + esc(T('exitoSub', { m: mesa })) + '</p>' +
              '<div class="fila"><button class="b p" id="ex-pase">' + esc(T('verPase')) + '</button><button class="b" id="ex-seguir">' + esc(T('seguir')) + '</button></div></div>';
            $('cuerpo').parentNode.appendChild(ex); ex.querySelector('#ex-pase').focus();
            ex.querySelector('#ex-pase').onclick = cerrar; ex.querySelector('#ex-seguir').onclick = function () { ex.remove(); };
          } else { aviso(T('soltado'), 'ok'); verPlano(); }
          return;
        }
        var e = r && r.error;
        if (e === 'ocupado') { st.sel = st.sel.filter(function (k) { return (r.asientos || []).indexOf(k) < 0; }); aviso(T('ganado'), 'mal'); return st.vista === 'zoom' ? pintarMesa() : verPlano(); }
        if (e === 'cerrado') { st.abierto = false; aviso(T('cerrado'), 'mal'); return st.vista === 'zoom' ? pintarMesa() : verPlano(); }
        if (e === 'confirma_primero') { st.n = 0; aviso(T('confirma'), 'mal'); return pie(); }
        throw new Error(e || 'error');
      }).catch(function () { st.ocupado = false; aviso(T('error'), 'mal'); pie(); });
    }

    /* ---------- carga y refresco (cada 15 s mientras mira el plano: ve en vivo lo que separan los demás) */
    leer().then(function () {
      var i = st.mesa ? st.plano && st.plano.mesas.findIndex(function (m) { return m.nombre === st.mesa; }) : -1;
      if (i >= 0) verMesa(i, true); else verPlano();
      st.timer = setInterval(function () {
        if (st.ocupado || document.hidden) return;
        leer().then(function () { if (st.vista === 'plano') verPlano(); else { st.sel = st.sel.filter(function (k) { var x = st.plano.mesas[st.zoom].sillas[k]; return !x || x.t; }); pintarMesa(); } }).catch(function () {});
      }, 15000);
    }).catch(function (e) {
      $('cuerpo').innerHTML = '<p class="vacio">' + esc(e && /no_habilitado|sin_plano/.test(e.message) ? T('noPlano') : T('error')) + '</p>';
    });
    return { cerrar: cerrar };
  }
  window.PYD_ELEGIR = { abrir: abrir, VERSION: 'v1.3.6' };
})();
