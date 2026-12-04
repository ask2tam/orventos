#!/usr/bin/env python3
"""contrastar_telefonos.py — Verifica que v1/assets/telefono.js identifique el país de cada WhatsApp igual que libphonenumber de Google.

Uso:  pip install phonenumbers openpyxl   (phonenumbers = el port oficial en Python de libphonenumber; misma metadata que libphonenumber-js)
      python v1_doc/_herramientas/contrastar_telefonos.py [respaldo.xlsx …]
Requiere Node.js (ejecuta telefono.js tal cual). Sin argumentos usa los respaldos de v1_doc/_backup/ y, además, genera celulares válidos
de 36 países (25 por país) y los prueba escritos con y sin código de país. Imprime las diferencias; termina con código 1 si hay alguna.
Resultado en v1.3.1: 1 168 / 1 168 coinciden (143 reales + 900 generados con código + 125 sin código).
"""
import glob, json, os, random, subprocess, sys, tempfile
import phonenumbers as pn
from phonenumbers import PhoneNumberType as PT

AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI))
TEL_JS = os.path.join(RAIZ, 'v1', 'assets', 'telefono.js')
PAISES = 'PE US CA DO PR MX AR BO BR CL CO CR EC SV ES GT HN NI PA PY UY VE DE AU CN FR IN IT JP NL PT GB CH JM TT BS'.split()

def reales(archivos):
    import openpyxl
    out = []
    for p in archivos:
        wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
        if 'Respaldo' not in wb.sheetnames: continue
        f = list(wb['Respaldo'].iter_rows(values_only=True)); c = list(f[0])
        if 'telefono' in c: out += [('PE', str(r[c.index('telefono')])) for r in f[1:] if r and r[c.index('telefono')]]
    return out
def generados(semilla=1):
    R = random.Random(semilla); out = []
    for reg in PAISES:
        ex = pn.example_number_for_type(reg, PT.MOBILE)
        if not ex: continue
        for _ in range(25):
            for _ in range(60):
                s = str(ex.national_number); k = max(3, len(s) - 4); s = s[:k] + ''.join(R.choice('0123456789') for _ in range(len(s) - k))
                n = pn.parse('+%d%s' % (ex.country_code, s))
                if pn.is_valid_number(n) and pn.number_type(n) in (PT.MOBILE, PT.FIXED_LINE_OR_MOBILE): break
            out.append(('PE', pn.format_number(n, pn.PhoneNumberFormat.INTERNATIONAL)))
            if reg in ('PE', 'US', 'MX', 'CO', 'ES'): out.append((reg, pn.format_number(n, pn.PhoneNumberFormat.NATIONAL)))
    return out
def google(texto, reg):
    try: n = pn.parse(texto, reg)
    except pn.NumberParseException: return None
    return pn.region_code_for_number(n) if pn.is_valid_number(n) else None

if __name__ == '__main__':
    casos = reales(sys.argv[1:] or glob.glob(os.path.join(RAIZ, 'v1_doc', '_backup', '*.xlsx'))) + generados()
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(casos, f)
    js = "require(%s);const L=require(%s);process.stdout.write(JSON.stringify(L.map(([r,x])=>PYD_TEL.normalizar(x,r))))" % (json.dumps(TEL_JS), json.dumps(f.name))
    nuestros = json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    dif = []
    for (reg, x), r in zip(casos, nuestros):
        p = r.get('pais') if r['estado'] in ('ok', 'agregado') else None
        g = google(x, reg)
        if (p or None) != (g or None): dif.append((x, reg, r['estado'], p, g, r.get('nota', '')))
    print('%d números · %d coinciden · %d diferencias' % (len(casos), len(casos) - len(dif), len(dif)))
    for d in dif[:60]: print('  %-22s (%s) telefono.js: %-8s %-4s · Google: %s  %s' % d)
    sys.exit(1 if dif else 0)
