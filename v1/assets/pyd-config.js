/* pyd-config.js — Configuración ÚNICA compartida por todas las páginas (invitaciones, rsvp, staff, panel).
 * Cargar primero, SIN defer.
 *
 * RUTAS: aquí se deduce dónde vive el motor (BASE) y dónde están los eventos (SITIO); el resto del código no escribe rutas a mano.
 * Si mueves o renombras archivos del motor, el único registro que se edita es P.RUTAS (más los <script> fijos de cada página).
 *
 * Supabase › Project Settings › API Keys:
 *   SUPABASE_URL   → Project URL (https://xxxx.supabase.co)
 *   SUPABASE_ANON  → Publishable key (sb_publishable_…)  ·  también acepta la "anon" antigua (eyJ…)
 */
window.PYD = Object.assign({
  SUPABASE_URL: 'https://oydjnnbdwtbyufsqrqyh.supabase.co',
  SUPABASE_ANON: 'sb_publishable_ZmQvP46dCnxI0efhr4H1aA_X2S71GVF',
  WEB: 'https://www.parteydetalles.com/',
  INSTAGRAM: 'https://www.instagram.com/parteydetalles/',
  TIKTOK: 'https://www.tiktok.com/@parteydetalles',
  WHATSAPP: '51907954996',                            // sin "+" ni espacios
  VERSION: 'v1.3.6',                                  // se muestra en el pie del panel y en los respaldos de Excel
  /* Librerías OPCIONALES que se cargan a pedido desde una CDN (si no cargan, el motor sigue con lo propio):
       intlTelInput: selector de país con bandera en el campo WhatsApp de la ficha del invitado (panel) */
  CDN: { intlTelInput: 'https://cdn.jsdelivr.net/npm/intl-tel-input@25.10.10/build/js/intlTelInputWithUtils.min.js',
         intlTelInputCss: 'https://cdn.jsdelivr.net/npm/intl-tel-input@25.10.10/build/css/intlTelInput.css' },
  MUSICA_HISTORIA: '',                                // (opcional) URL de una pista que reemplaza a la «defecto» del catálogo v1/musica/catalogo.json
  /* v1.3.2 · Icono del «Gestor de Mesas» (plano visto desde arriba: salón, mesa redonda con sillas, mesa rectangular y pista).
     Reemplaza al emoji 🍽️ (se leía como «silla»). Se usa en el panel, recepción, RSVP («Mi mesa») y la Historia: PYD.iconoPlano(tamaño). */
  ICONO_PLANO: '<rect x="2.5" y="2.5" width="19" height="19" rx="2.6"/><circle cx="9" cy="9" r="2.5"/><g fill="currentColor" stroke="none"><circle cx="9" cy="4.9" r="1"/><circle cx="13.1" cy="9" r="1"/><circle cx="9" cy="13.1" r="1"/><circle cx="4.9" cy="9" r="1"/><circle cx="15.2" cy="12.6" r=".9"/><circle cx="18.2" cy="12.6" r=".9"/></g><rect x="14" y="14.4" width="5.4" height="4" rx=".8"/><path d="M5 17.6h5.5" stroke-dasharray="1.2 1.9"/>'
}, window.PYD || {});

(function () {
  'use strict';
  var P = window.PYD;

  /* RUTAS (funcionan en dominio propio o en una subcarpeta, p. ej. usuario.github.io/repo/).
       BASE  = carpeta del motor: la que contiene assets/, fondos/, panel.html y staff.html (p. ej. https://sitio/v1/).
               Se deduce de DÓNDE está este archivo (…/BASE/assets/pyd-config.js), así que renombrar o mover la carpeta no exige tocar código.
       SITIO = carpeta que contiene las carpetas de los eventos (por defecto, la que contiene a BASE).
       RUTAS = archivos que el código busca POR NOMBRE (relativos a BASE). Un solo lugar: si renombras uno, cámbialo aquí. */
  var src = (document.currentScript && document.currentScript.src) || '';
  P.BASE = P.BASE || (src ? src.replace(/assets\/[^\/?#]*([?#].*)?$/, '') : location.origin + '/v1/');
  P.SITIO = P.SITIO || new URL('..', P.BASE).href;
  P.RUTAS = Object.assign({ qr: 'assets/qr.js', historia: 'assets/historia.js', mesas: 'assets/mesas.js', elegir: 'assets/elegir-mesa.js', musica: 'musica/', rsvp: 'assets/rsvp.js', fondos: 'fondos/', logo: 'assets/logo_parteydetalles.png', logoClaro: 'assets/logo_parteydetalles_claro.png',
                            panel: 'panel.html', staff: 'staff.html' }, P.RUTAS || {});
  P.ruta = function (clave) { return P.BASE + (P.RUTAS[clave] || clave); };
  /* v1.3.3 · Logo con barrido reluciente (como «toca para abrir» de las invitaciones). Un destello cruza el logo cada pocos segundos;
     la máscara es el propio PNG, así que el brillo solo aparece sobre las letras y el sobre. PYD.logoCSS va en cada página (o Shadow DOM)
     y PYD.logoHTML(alto, clase) arma el logo. Respeta «reducir movimiento». */
  P.logoCSS = '.pyd-logo{position:relative;display:inline-block;line-height:0;flex:none}.pyd-logo img{display:block;height:100%;width:auto}' +
    '.pyd-logo::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(105deg,transparent 40%,rgba(255,255,255,.75) 50%,transparent 60%) no-repeat;' +
    'background-size:300% 100%;background-position:100% 0;-webkit-mask:var(--pyd-logo) center/contain no-repeat;mask:var(--pyd-logo) center/contain no-repeat;animation:pyd-reluce 5s ease-in-out 1s infinite}' +
    '@keyframes pyd-reluce{0%{background-position:100% 0}45%,100%{background-position:0 0}}@media (prefers-reduced-motion:reduce){.pyd-logo::after{animation:none;display:none}}';
  P.logoHTML = function (alto, clase, claro) {                       // claro = versión con letras blancas (fondos oscuros)
    var u = P.ruta(claro ? 'logoClaro' : 'logo');
    return '<span class="pyd-logo' + (clase ? ' ' + clase : '') + '" style="' + (alto ? 'height:' + alto + 'px;' : '') + '--pyd-logo:url(\'' + u + '\')"><img src="' + u + '" alt="Parte y Detalles"></span>';
  };
  P.iconoPlano = function (t, extra) { t = t || 18; return '<svg width="' + t + '" height="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;vertical-align:-.18em' + (extra ? ';' + extra : '') + '">' + P.ICONO_PLANO + '</svg>'; };
  P.STAFF_URL = P.STAFF_URL || P.ruta('staff');
  P.PANEL_URL = P.PANEL_URL || P.ruta('panel');

  /* Proyecto actual: ?p=slug  →  window.BODA_PROYECTO  →  carpeta donde está la página (/…/ignacioysuly/rsvp.html) */
  P.slug = (function () {
    var s = new URLSearchParams(location.search).get('p') || window.BODA_PROYECTO || '';
    if (!s) {
      var seg = location.pathname.split('/').filter(Boolean);
      if (seg.length && /\.[a-z0-9]+$/i.test(seg[seg.length - 1])) seg.pop();   // quita "rsvp.html" / "index.html"
      /* URL sin extensión (hosting que sirve /evento/rsvp como rsvp.html): también se quita «rsvp» / «index», si no el evento sería «rsvp» */
      if (seg.length > 1 && /^(rsvp|index|panel|staff)$/i.test(seg[seg.length - 1])) seg.pop();
      s = seg.length ? seg[seg.length - 1] : '';
    }
    return String(s).toLowerCase().replace(/[^a-z0-9-]/g, '');
  })();

  P.configurado = !/TU-PROYECTO|TU-PUBLISHABLE|TU-ANON/.test(P.SUPABASE_URL + P.SUPABASE_ANON);

  /* Cabeceras para llamar a Supabase sin librería. Las llaves nuevas (sb_publishable_…) NO son JWT:
     van solo en "apikey". La llave antigua (eyJ…) también se envía como Bearer. */
  P.cabeceras = function (token) {
    var h = { 'Content-Type': 'application/json', apikey: P.SUPABASE_ANON };
    if (token) h.Authorization = 'Bearer ' + token;
    else if (/^eyJ/.test(P.SUPABASE_ANON)) h.Authorization = 'Bearer ' + P.SUPABASE_ANON;
    return h;
  };

  /* ¿Este navegador tiene una sesión del equipo? (no cuenta vistas como invitado) */
  P.haySesion = function () {
    try { for (var i = 0; i < localStorage.length; i++) if (/^sb-.*-auth-token$/.test(localStorage.key(i))) return true; } catch (e) {}
    return false;
  };

  /* -------------------------------------------------------------------------------------
   * Crédito "Hecho con amor ♥ por Parte y Detalles"
   * P.credito({ modo, lang, oscuro, extra, contenedor, lado })   · lado (v1.3.4): 'izquierda' para el modo 'discreto' (por defecto, derecha)
   *   modo: 'flotante'  píldora fija abajo: aparece SOLO cuando el scroll llega al final; si se sube, desaparece hasta volver a bajar
   *         'discreto'  solo un corazón pequeño en la esquina (también solo al llegar al final); al tocarlo muestra el crédito
   *         'final'     una línea al final del contenido (estática)
   *         'oculto'    no se muestra
   *   contenedor: para 'final', dónde insertarlo (por defecto, el elemento [data-credito] o el final del body)
   * ------------------------------------------------------------------------------------- */
  var IC = {
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    ig: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
    tt: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.8 2.4 4.6 5 5"/>',
    wa: '<path d="M3 21l1.7-4.6A8.5 8.5 0 1 1 8 19.6L3 21z"/><path d="M9 9.5c.3 1.6 2.4 4 4.5 4.7l1.2-1.2 2 .9c-.2 1.3-1.2 1.9-2.4 1.8-3.3-.4-6.6-3.7-6.9-6.9-.1-1.2.6-2.2 1.8-2.4l.9 2-1.1 1.1z"/>'
  };
  var COR = '<svg class="pc-cor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.4 2.9 4.5 6.6 4.5c2.2 0 3.6 1.3 4.4 2.6.8-1.3 2.2-2.6 4.4-2.6 3.7 0 5.7 3.9 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg>';
  /* Todo en UNA línea: el tamaño sale de la fuente (em) y la fuente se reduce en pantallas angostas (clamp), así nada salta de línea */
  var CSS = '.pc{--pc-t:#6f655c;--pc-b:rgba(255,255,255,.88);--pc-l:rgba(43,38,34,.12);font:clamp(9px,3vw,12.5px)/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--pc-t);box-sizing:border-box}' +
    '.pc.oscuro{--pc-t:#ece4d9;--pc-b:rgba(28,24,20,.72);--pc-l:rgba(255,255,255,.18)}' +
    '.pc *{box-sizing:border-box}.pc a{color:inherit}' +
    '.pc-linea{display:flex;align-items:center;justify-content:center;flex-wrap:nowrap;gap:0 .75em;white-space:nowrap}' +
    '.pc-txt{display:inline-flex;align-items:center;gap:.4em;white-space:nowrap;flex:none}.pc-txt b{font-weight:600}' +
    '.pc-cor{width:1.05em;height:1.05em;fill:#d9587c;flex:none;transform-origin:50% 60%;animation:pcLatido 2.6s ease-in-out infinite}' +
    '@keyframes pcLatido{0%,60%,100%{transform:scale(1)}10%{transform:scale(1.22)}20%{transform:scale(1)}30%{transform:scale(1.14)}}' +
    '.pc-redes{display:inline-flex;flex:none;gap:.1em}' +
    '.pc-redes a{width:2.1em;height:2.1em;display:grid;place-items:center;border-radius:50%;text-decoration:none;opacity:.8;transition:opacity .2s,background .2s}' +
    '.pc-redes a:hover,.pc-redes a:focus-visible{opacity:1;background:var(--pc-l)}.pc a:focus-visible,.pc button:focus-visible{outline:2px solid #b9966f;outline-offset:2px}' +
    '.pc-redes svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}' +
    '.pc-final{width:100%;padding:22px 12px calc(14px + env(safe-area-inset-bottom));text-align:center}' +
    '.pc-final small{display:block;margin-top:4px;opacity:.7;font-size:.9em}' +
    /* flotante y discreto: ocultos salvo al final de la página (la clase .oculta la maneja vigilarFinal) */
    '.pc-flota{position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));z-index:2147483000;transform:translate(-50%,0);' +
      'max-width:calc(100vw - 12px);padding:.25em .35em .25em 1em;font-size:clamp(9px,3.1vw,12px);border-radius:999px;background:var(--pc-b);border:1px solid var(--pc-l);' +
      'box-shadow:0 6px 18px rgba(0,0,0,.08);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);' +
      'transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .35s,visibility 0s}' +
    '.pc-flota.oculta{transform:translate(-50%,140%);opacity:0;pointer-events:none;visibility:hidden;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .35s,visibility 0s linear .45s}' +
    '.pc-disc{position:fixed;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;display:flex;align-items:center;justify-content:flex-end;' +
      'transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .35s,visibility 0s}' +
    '.pc-disc.oculta{transform:translateY(140%);opacity:0;pointer-events:none;visibility:hidden;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .35s,visibility 0s linear .45s}' +
    '.pc-btn{width:32px;height:32px;border-radius:50%;border:1px solid var(--pc-l);background:var(--pc-b);display:grid;place-items:center;cursor:pointer;padding:0;font-size:inherit;' +
      'opacity:.75;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 4px 12px rgba(0,0,0,.08);transition:opacity .2s}.pc-btn:hover{opacity:1}' +
    '.pc-btn .pc-cor{width:14px;height:14px}' +
    '.pc-disc .pc-linea{position:absolute;right:0;bottom:40px;width:max-content;max-width:calc(100vw - 20px);justify-content:flex-end;padding:.5em .6em .5em 1em;border-radius:18px;background:var(--pc-b);' +
      'border:1px solid var(--pc-l);box-shadow:0 6px 18px rgba(0,0,0,.1);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transform-origin:100% 100%;transition:transform .3s,opacity .3s}' +
    '.pc-disc:not(.abierto) .pc-linea{transform:scale(.9) translateY(6px);opacity:0;pointer-events:none}' +
    /* v1.3.4 · lado: 'izquierda' (discreto en la esquina izquierda: deja libre la derecha para el botón de música) */
    '.pc-disc.izq{right:auto;left:calc(12px + env(safe-area-inset-left));justify-content:flex-start}.pc-disc.izq .pc-linea{right:auto;left:0;justify-content:flex-start;transform-origin:0 100%}' +
    '@media (max-width:299px){.pc-redes{display:none}}' +
    '@media print{.pc{display:none!important}}';

  /* Muestra el elemento solo cuando el scroll llega al final de la página y lo oculta apenas se sube.
     mostrar(true|false) lo decide cada modo. Devuelve una función que quita los escuchas (al recrear el crédito, p. ej. al cambiar de idioma). */
  function vigilarFinal(mostrar) {
    var pedido = false, ultimo = null;
    var alFinal = function () { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 32; };
    var evaluar = function () { pedido = false; var si = alFinal(); if (si !== ultimo) { ultimo = si; mostrar(si); } };
    var pedir = function () { if (!pedido) { pedido = true; requestAnimationFrame(evaluar); } };
    window.addEventListener('scroll', pedir, { passive: true }); window.addEventListener('resize', pedir);
    var ro = window.ResizeObserver ? new ResizeObserver(pedir) : null; if (ro) { ro.observe(document.documentElement); if (document.body) ro.observe(document.body); }
    evaluar();
    return function () { window.removeEventListener('scroll', pedir); window.removeEventListener('resize', pedir); if (ro) ro.disconnect(); };
  }

  P.credito = function (opc) {
    opc = opc || {};
    var modo = opc.modo || 'flotante';
    if (P._creditoFin) { P._creditoFin(); P._creditoFin = null; }
    var viejo = document.getElementById('pyd-credito'); if (viejo) viejo.remove();
    if (modo === 'oculto') return null;
    if (!document.getElementById('pyd-credito-css')) {
      var st = document.createElement('style'); st.id = 'pyd-credito-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    var en = opc.lang === 'en';
    var red = [['web', P.WEB, en ? 'Website' : 'Sitio web'], ['ig', P.INSTAGRAM, 'Instagram'], ['tt', P.TIKTOK, 'TikTok'], ['wa', 'https://wa.me/' + P.WHATSAPP, 'WhatsApp']];
    var linea = '<span class="pc-linea"><span class="pc-txt">' + (en ? 'Made with love' : 'Hecho con amor') + ' ' + COR + ' ' + (en ? 'by' : 'por') + ' <b>Parte y Detalles</b></span>' +
      '<span class="pc-redes">' + red.map(function (r) {
        return '<a href="' + r[1] + '" target="_blank" rel="noopener" aria-label="' + r[2] + '" title="' + r[2] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[r[0]] + '</svg></a>';
      }).join('') + '</span></span>';
    var el = document.createElement(modo === 'final' ? 'footer' : 'div');
    el.id = 'pyd-credito'; el.className = 'pc' + (opc.oscuro ? ' oscuro' : '');
    if (modo === 'final') {
      el.className += ' pc-final';
      el.innerHTML = linea + (opc.extra ? '<small>' + opc.extra + '</small>' : '');
      (opc.contenedor || document.querySelector('[data-credito]') || document.body).appendChild(el);
      return el;
    }
    if (modo === 'discreto') {
      el.className += ' pc-disc oculta' + (opc.lado === 'izquierda' ? ' izq' : '');
      el.innerHTML = linea + '<button type="button" class="pc-btn" aria-expanded="false" aria-label="Parte y Detalles">' + COR + '</button>';
      document.body.appendChild(el);
      var b = el.querySelector('.pc-btn'), t;
      var abrir = function (si) { el.classList.toggle('abierto', si); b.setAttribute('aria-expanded', String(si)); clearTimeout(t); if (si) t = setTimeout(function () { abrir(false); }, 6000); };
      b.addEventListener('click', function () { abrir(!el.classList.contains('abierto')); });
      var fuera = function (e) { if (!el.contains(e.target)) abrir(false); };
      document.addEventListener('click', fuera);
      var quitar = vigilarFinal(function (si) { el.classList.toggle('oculta', !si); if (!si) abrir(false); });   // solo al llegar al final
      P._creditoFin = function () { quitar(); document.removeEventListener('click', fuera); clearTimeout(t); };
      return el;
    }
    /* flotante: oculta; aparece solo al llegar al final de la página y desaparece al subir (hasta volver a bajar) */
    el.className += ' pc-flota oculta';
    el.innerHTML = linea;
    document.body.appendChild(el);
    var quitarF = vigilarFinal(function (si) { el.classList.toggle('oculta', !si); });
    P._creditoFin = quitarF;
    return el;
  };

  /* Redirección del rol STAFF: si este navegador tiene sesión de recepción para este proyecto,
     va directo a staff.html sin descargar videos, música ni imágenes. Saltar con ?invitado=1 */
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('invitado') !== '1' && P.slug && !/staff\.html$|panel\.html$/.test(location.pathname)) {
      var s = JSON.parse(localStorage.getItem('pyd.staff') || 'null');
      if (s && s.proyectos && s.proyectos.indexOf(P.slug) >= 0 && P.haySesion()) {
        var to = (q.get('to') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        location.replace(P.STAFF_URL + '?p=' + encodeURIComponent(P.slug) + (to ? '&to=' + to : ''));
      }
    }
  } catch (e) {}
})();
