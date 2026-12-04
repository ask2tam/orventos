/* telefono.js — Teléfonos para WhatsApp · Parte y Detalles · v1
 *   PYD_TEL.normalizar(texto, 'PE') → { numero, texto, estado, nota }
 *     numero: solo dígitos con código de país (para wa.me / api.whatsapp.com) · texto: "+51 945 709 988"
 *     estado: 'ok' (ya tenía código) · 'agregado' (se agregó el código del país por defecto) · 'dudoso' · 'vacio'
 *     pais: ISO del país del número (v1.3; en el +1 se decide por el código de área: EE. UU., Canadá, Rep. Dominicana, Puerto Rico…)
 *   PYD_TEL.PAISES: [iso, nombre, código, longitudes nacionales, prefijo de celular]
 *   PYD_TEL.pais(texto, iso) → ISO del país del número (null si es dudoso)
 *   v1.3.1: el país coincide con libphonenumber de Google en 1 168 celulares válidos de 36 países (los reales de los eventos + generados);
 *   la prueba es reproducible con v1_doc/_herramientas/contrastar_telefonos.py (pip install phonenumbers). Sin dependencias en el navegador.
 *
 * Reglas
 *   · Se quitan el apóstrofo o acento que Excel pone delante (´+1…, '945…), espacios, guiones, puntos y paréntesis.
 *   · Con "+" o "00" delante: se respeta el código que trae (si el país es conocido, se valida su longitud).
 *   · Sin código: si la longitud es la de un celular del país por defecto (quitando el 0 de larga distancia),
 *     se le agrega el código. Si no, y empieza con el código de un país conocido con la longitud correcta, se acepta.
 *   · Argentina: WhatsApp exige el 9 después del 54 (+54 9 11 …): se agrega si falta.
 *   · Varios números en una celda ("945… / 987…"): se usa el primero y se avisa.
 *   · Lo que no encaja queda "dudoso": se conserva tal cual para que los novios lo revisen.
 */
(function (g) {
  'use strict';
  const PAISES = [
    ['PE', 'Perú', '51', [9], /^9/], ['AR', 'Argentina', '54', [10], null], ['BO', 'Bolivia', '591', [8], /^[67]/],
    ['BR', 'Brasil', '55', [10, 11], null], ['CL', 'Chile', '56', [9], null], ['CO', 'Colombia', '57', [10], /^3/],
    ['CR', 'Costa Rica', '506', [8], null], ['EC', 'Ecuador', '593', [9], /^9/], ['SV', 'El Salvador', '503', [8], null],
    ['ES', 'España', '34', [9], /^[67]/], ['US', 'EE. UU.', '1', [10], null], ['CA', 'Canadá', '1', [10], null], ['GT', 'Guatemala', '502', [8], null],
    ['HN', 'Honduras', '504', [8], null], ['MX', 'México', '52', [10], null], ['NI', 'Nicaragua', '505', [8], null],
    ['PA', 'Panamá', '507', [8], /^6/], ['PY', 'Paraguay', '595', [9], /^9/], ['DO', 'Rep. Dominicana', '1', [10], /^8[024]9/],
    ['UY', 'Uruguay', '598', [8], /^9/], ['VE', 'Venezuela', '58', [10], /^4/], ['DE', 'Alemania', '49', [10, 11], /^1/],
    ['AU', 'Australia', '61', [9], /^4/], ['CN', 'China', '86', [11], /^1/], ['FR', 'Francia', '33', [9], /^[67]/],
    ['IN', 'India', '91', [10], /^[6-9]/], ['IT', 'Italia', '39', [9, 10], /^3/], ['JP', 'Japón', '81', [10], null],
    ['NL', 'Países Bajos', '31', [9], /^6/], ['PT', 'Portugal', '351', [9], /^9/], ['GB', 'Reino Unido', '44', [10], /^7/],
    ['CH', 'Suiza', '41', [9], /^7/], ['PR', 'Puerto Rico', '1', [10], /^(787|939)/]
  ];
  /* +1 lo comparten EE. UU., Canadá y el Caribe (plan NANP): el país sale del código de área (los 3 primeros dígitos).
     Tabla tomada de los mismos rangos que usa libphonenumber; lo que no está aquí es EE. UU. */
  const NANP = {
    CA: '204 226 236 249 250 257 263 289 306 343 354 365 367 368 382 403 416 418 428 431 437 438 450 460 468 474 506 514 519 548 579 581 584 587 604 613 639 647 672 683 705 709 742 753 778 780 782 807 819 825 867 873 879 902 905 942',
    DO: '809 829 849', PR: '787 939', JM: '658 876', BS: '242', BB: '246', AI: '264', AG: '268', VG: '284', VI: '340', KY: '345', BM: '441', GD: '473',
    TC: '649', MS: '664', MP: '670', GU: '671', AS: '684', SX: '721', LC: '758', DM: '767', VC: '784', TT: '868', KN: '869'
  };
  const AREA = {}; Object.keys(NANP).forEach(k => NANP[k].split(' ').forEach(a => { AREA[a] = k; }));
  const NOMBRE_EXTRA = { DO: 'Rep. Dominicana', JM: 'Jamaica', BS: 'Bahamas', BB: 'Barbados', TT: 'Trinidad y Tobago', KY: 'Islas Caimán', BM: 'Bermudas', GU: 'Guam', VI: 'Islas Vírgenes (EE. UU.)' };
  const nanp = nac => AREA[String(nac).slice(0, 3)] || 'US';
  const porIso = iso => PAISES.find(p => p[0] === iso) || PAISES[0];
  const nombrePais = iso => (PAISES.find(p => p[0] === iso) || [])[1] || NOMBRE_EXTRA[iso] || iso;
  /* País de un número ya separado en código + nacional */
  const paisDe = (cc, nac) => cc === '1' ? nanp(nac) : ((porCodigo(cc + nac).find(p => p[2] === cc) || [])[0] || '');
  const porCodigo = dig => PAISES.filter(p => dig.startsWith(p[2])).sort((a, b) => b[2].length - a[2].length);
  function agrupar(n) {
    if (n.length === 8) return n.replace(/(\d{4})(\d{4})/, '$1 $2');
    if (n.length === 9) return n.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
    if (n.length === 10) return n.replace(/(\d{3})(\d{3})(\d{4})/, '$1 $2 $3');
    if (n.length === 11) return n.replace(/(\d{2})(\d{5})(\d{4})/, '$1 $2 $3');
    return n.replace(/(\d{3})(?=\d)/g, '$1 ');
  }
  function formato(cc, nacional) {
    if (cc === '54' && nacional.length === 11 && nacional[0] === '9') return `+54 9 ${agrupar(nacional.slice(1))}`;
    return `+${cc} ${agrupar(nacional)}`;
  }
  const res = (numero, texto, estado, nota = '', pais = '') => ({ numero, texto, estado, nota, pais });

  function normalizar(entrada, iso = 'PE') {
    let s = String(entrada ?? '').trim();
    if (!s) return res('', '', 'vacio');
    let nota = '';
    const partes = s.split(/\s*(?:\/|;|,|\||\s+o\s+|\s+y\s+|\s+or\s+)\s*/i).filter(x => (x.match(/\d/g) || []).length >= 6);
    if (partes.length > 1) { s = partes[0]; nota = 'Tenía varios números: se usó el primero.'; }
    s = s.replace(/^[\s'´`’‘"]+/, '').replace(/\s*(ext|anexo|x)\.?\s*\d+\s*$/i, '').replace(/^(\d+)\.0+$/, '$1');
    if (/e\+?\d+$/i.test(s)) return res('', s, 'dudoso', 'Excel lo guardó en notación científica: escribe el número completo.');
    const intl = /^\s*(\+|00)/.test(s);
    let d = s.replace(/\D/g, '');
    if (intl && s.trim().startsWith('00')) d = d.slice(2);
    if (!d) return res('', s, 'dudoso', 'No tiene dígitos.');
    const P = porIso(iso);

    if (intl) {
      const c = porCodigo(d)[0];
      if (!c) return d.length >= 8 && d.length <= 15 ? res(d, '+' + agrupar(d), 'ok', nota) : res(d, '+' + d, 'dudoso', 'Longitud no válida.');   // país fuera de la lista: sin ISO
      let nac = d.slice(c[2].length);
      if (c[2] === '54' && nac.length === 10) { nac = '9' + nac; nota = (nota ? nota + ' ' : '') + 'Se agregó el 9 de celular de Argentina.'; }
      if (c[2] === '52' && nac.length === 11 && nac[0] === '1') { nac = nac.slice(1); nota = (nota ? nota + ' ' : '') + 'Se quitó el 1 antiguo de celular de México.'; }
      const largoOk = c[2] === '54' ? nac.length === 11 : porCodigo(d).some(x => x[2] === c[2] && x[3].includes(nac.length));
      const pais = paisDe(c[2], nac);
      if (largoOk && c[2] === '1' && !/^[2-9]\d{2}[2-9]/.test(nac)) return res(c[2] + nac, formato(c[2], nac), 'dudoso', (nota + ' El código de área o la central no existen en EE. UU./Canadá.').trim(), pais);
      /* v1.3.1: con código de país también se exige el prefijo de celular conocido (antes solo la longitud): así un +51 7… o +34 9… sale dudoso */
      const Pm = PAISES.find(p => p[0] === pais), movil = !Pm || !Pm[4] || Pm[4].test(c[2] === '54' ? nac.slice(1) : nac);
      if (largoOk && !movil) return res(c[2] + nac, formato(c[2], nac), 'dudoso', (nota + ` No parece un celular de ${nombrePais(pais)}.`).trim(), pais);
      return res(c[2] + nac, formato(c[2], nac), largoOk ? 'ok' : 'dudoso', largoOk ? nota : (nota + ' Longitud inusual para ' + nombrePais(pais) + '.').trim(), pais);
    }

    /* sin código de país */
    let nac = d;
    if (nac.length - 1 && nac[0] === '0' && P[3].includes(nac.length - 1)) nac = nac.slice(1);
    if (P[2] === '54' && nac.length === 12 && nac.slice(2, 4) === '15') nac = nac.slice(0, 2) + nac.slice(4);
    if (P[3].includes(nac.length)) {
      const nn = P[2] === '54' ? '9' + nac : nac, movilOk = !P[4] || P[4].test(nac);
      const pais = P[2] === '1' ? nanp(nn) : P[0], nanpOk = P[2] !== '1' || /^[2-9]\d{2}[2-9]/.test(nn);
      return res(P[2] + nn, formato(P[2], nn), movilOk && nanpOk ? 'agregado' : 'dudoso',
        movilOk && nanpOk ? nota : (nota + ` No parece un celular de ${P[1]}.`).trim(), pais);
    }
    for (const c of porCodigo(d)) {
      const resto = d.slice(c[2].length);
      if (c[3].includes(resto.length) || (c[2] === '54' && resto.length === 11)) { const pais = paisDe(c[2], resto); return res(d, formato(c[2], resto), 'ok', (nota + ` Se asumió +${c[2]} (${nombrePais(pais)}).`).trim(), pais); }
    }
    return res(d, s, 'dudoso', (nota + ` No coincide con un celular de ${P[1]} ni trae código de país.`).trim());
  }

  /* País de un teléfono (null si es dudoso). Verificado contra libphonenumber de Google: ver v1_doc/_herramientas/contrastar_telefonos.py */
  function pais(texto, iso = 'PE') {
    const r = normalizar(texto, iso);
    return r.estado === 'ok' || r.estado === 'agregado' ? r.pais || null : null;
  }

  g.PYD_TEL = { PAISES, normalizar, porIso, nombrePais, pais };
  if (typeof module !== 'undefined') module.exports = g.PYD_TEL;
})(typeof window !== 'undefined' ? window : globalThis);
