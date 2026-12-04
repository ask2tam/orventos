#!/usr/bin/env python3
"""generar_demo_josephymary.py — Evento de DEMOSTRACIÓN «Joseph & Mary» (120 invitaciones · 250 pases, RSVP de 3 meses, boda ya realizada).

Sirve para mostrar el sistema con datos realistas: Historia (con la lámina de la llegada), filtros, mensajes, mesas con orden de
asientos, recepción y reporte. TODO es ficticio: nombres, mensajes y teléfonos (+51 9… y +1 con la central 555-01xx, reservada para ficción
en EE. UU.; los peruanos son aleatorios y podrían coincidir con uno real: no envíes WhatsApp desde la demo).

Los parámetros de comportamiento salen de los respaldos reales (v1_doc/_backup, nov-2026):
  · WhatsApp → primera apertura: mediana ≈ 1 h (25 % en menos de 6 min) · apertura → respuesta: bimodal (la mitad en minutos; ~45 % vuelve días después)
  · horas pico de respuesta (Lima): 9–10 h y 20–22 h · ~18 % de las respuestas las registran los novios desde el panel (sin vistas)
  · ~8 % confirma menos pases · ~45 % de los «sí» deja mensaje · vistas: mediana 3–4, cola larga (hasta ~40) · pases: 2 (≈62 %), 1 (≈30 %), 3–5
Uso:  python v1_doc/_demo/generar_demo_josephymary.py      →  v1_doc/_demo/salida/
      · josephymary_demo.sql                 evento + invitados + historial + plano de mesas (Supabase › SQL Editor; idempotente)
      · invitados_josephymary_respaldo_demo.xlsx   respaldo en el formato del panel (Importar › Restaurar en un evento «josephymary»)
      · historial_josephymary_demo.csv       el historial (el Excel no lo lleva)
Requiere: openpyxl.
"""
import csv, datetime as dt, json, math, os, random

R = random.Random(20261114)
AQUI = os.path.dirname(os.path.abspath(__file__)); SAL = os.path.join(AQUI, 'salida'); os.makedirs(SAL, exist_ok=True)
SLUG, NOMBRE = 'josephymary', 'Joseph & Mary'
LIMA = dt.timezone(dt.timedelta(hours=-5))
L = lambda y, m, d, h=0, mi=0, s=0: dt.datetime(y, m, d, h, mi, s, tzinfo=LIMA)
IMPORT = L(2026, 8, 14, 21, 10, 12)                 # los novios importan su Excel
LIMITE = L(2026, 10, 31, 23, 59)                    # cierre del RSVP
RECORD = L(2026, 10, 20, 10, 0)                     # recordatorio por WhatsApp a los pendientes
BODA = L(2026, 11, 14, 16, 0)                       # ceremonia; recepción 19:30
CORTE = L(2026, 11, 28, 22, 0)                      # «hoy» en la demo
USUARIO = 'novios@josephymary.demo'
ALF = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

def iso(d): return d.astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%S.') + '%03dZ' % (d.microsecond // 1000) if d else None
def entre(a, b): return a + dt.timedelta(seconds=R.uniform(0, max(1, (b - a).total_seconds())))
def lognorm(mediana_min, sigma): return dt.timedelta(minutes=mediana_min * math.exp(R.gauss(0, sigma)))
def hora_pico(dia):
    """Hora de respuesta «diferida» con los picos observados (9-10 h y 20-22 h)."""
    h = R.choices([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23], [2, 4, 14, 11, 5, 7, 7, 4, 4, 3, 4, 6, 6, 10, 9, 8, 2])[0]
    return dia.replace(hour=h, minute=R.randrange(60), second=R.randrange(60))

# ------------------------------------------------------------------ nombres (ficticios)
HM = 'Luis Carlos Jorge José Juan Miguel Ricardo Fernando Alberto Diego Sebastián Renzo Gonzalo Andrés Rodrigo Martín Álvaro Gustavo Raúl Víctor Óscar Eduardo Javier Hugo César Manuel Felipe Mateo Joaquín Nicolás Daniel Bruno Piero Franco Aldo Enrique Alonso Gabriel Marco Pablo'.split()
HF = 'María Rosa Carmen Ana Lucía Patricia Claudia Gabriela Daniela Andrea Valeria Camila Fiorella Milagros Silvia Mónica Gisela Karina Jimena Sofía Alessandra Natalia Paola Vanessa Cecilia Teresa Elena Rocío Lorena Mariana Carla Diana Pilar Liliana Giuliana Ximena Romina Antonella Beatriz Isabel'.split()
AP = 'Quispe Rojas García Flores Torres Ramírez Chávez Castillo Mendoza Gutiérrez Salazar Paredes Delgado Herrera Ríos Medina Aguilar Vega Navarro Cáceres Zevallos Benavides Ugarte Olivares Montoya Cornejo Pacheco Bustamante Salinas Málaga Tello Huamán Cárdenas Palacios Prado Rivas Bedoya Calderón Espinoza Larrea Mayta Soto Villanueva Peralta Ascencio'.split()
UM = 'Michael David James Robert Daniel Matthew Christopher Andrew Ryan Kevin Brian Tyler Ethan Patrick Sean'.split()
UF = 'Emily Sarah Jessica Ashley Lauren Megan Rachel Olivia Hannah Kate Natalie Grace Abigail Chloe'.split()
UA = 'Sullivan Thompson Miller Johnson Brooks Bennett Hayes Reed Collins Murphy Walsh Foster Morgan Rivera Fernández Rodríguez Parker Quinn'.split()
usados = set()
import unicodedata
def clave(n): return ' '.join(unicodedata.normalize('NFD', n).encode('ascii', 'ignore').decode().lower().split())   # como normalizar() del SQL
def unico(n):
    k = 2
    base = n
    while clave(n) in usados: n = f'{base} ({k})'; k += 1
    usados.add(clave(n)); return n
def pe_h(): return f'{R.choice(HM)} {R.choice(AP)}'
def pe_m(): return f'{R.choice(HF)} {R.choice(AP)}'

# ------------------------------------------------------------------ invitaciones por grupo: (categoría, cantidad, generador)
def g_familia_mary(k):
    if k == 0: return ('Sr. Ricardo Valdivia y Sra. Carmen Arana de Valdivia', 2)
    if k == 1: return ('Sra. Elena Arana viuda de Paredes', 1)                                # la abuela
    if k == 2: return ('Familia Valdivia Arana', 3)                                           # hermanos de Mary
    r = R.random()
    if r < .45: a = R.choice(AP); return (f'Sr. {R.choice(HM)} {R.choice(["Valdivia", "Arana", a])} y Sra. {R.choice(HF)} {R.choice(AP)}', 2)
    if r < .62: return (f'Familia {R.choice(["Valdivia", "Arana", "Paredes"])} {R.choice(AP)}', R.choice([3, 3, 4, 5]))
    if r < .82: return (f'{R.choice(HF + HM)} {R.choice(["Valdivia", "Arana", "Paredes"])} {R.choice(AP)}', 1)
    return (f'{R.choice(HM)} {R.choice(["Valdivia", "Arana"])} y {R.choice(HF)}', 2)
def g_familia_joseph(k):
    if k == 0: return ('Mr. & Mrs. Robert Carter', 2)
    if k == 1: return ('Grandma Margaret Carter', 1)
    if k == 2: return ('Emily Carter & Ryan Brooks', 2)
    r = R.random()
    if r < .5: return (f'{R.choice(UM)} & {R.choice(UF)} {R.choice(["Carter", "Sullivan"] + UA)}', 2)
    if r < .75: return (f'The {R.choice(["Sullivan", "Carter", "Reed"])} Family', R.choice([3, 4]))
    return (f'{R.choice(UM + UF)} {R.choice(["Carter", "Sullivan"])}', 1)
def g_amigos_us(k):
    r = R.random()
    if r < .55: return (f'{R.choice(UM)} {R.choice(UA)} & {R.choice(UF)}', 2)
    return (f'{R.choice(UM + UF)} {R.choice(UA)}', 1)
def g_amigos(k):
    r = R.random()
    if r < .48: return (f'{R.choice(HM)} y {R.choice(HF)}', 2)
    if r < .58: return (f'{R.choice(HF)} y {R.choice(HM)}', 2)
    return (pe_m() if R.random() < .55 else pe_h(), R.choice([1, 1, 1, 2]))
def g_trabajo(k):
    r = R.random()
    if r < .55: return (pe_m() if R.random() < .5 else pe_h(), 1)
    return (f'{pe_h() if R.random() < .5 else pe_m()} y pareja', 2)
def g_padres(k):
    return (f'Sr. {R.choice(HM)} {R.choice(AP)} y Sra. {R.choice(HF)} {R.choice(AP)}', 2) if R.random() < .8 else (f'Sra. {pe_m()}', 1)
# v1.3.3: demo reajustada a 120 invitaciones y 250 pases (114 de la lista + 6 que se registran solos desde la invitación)
GRUPOS = [('Familia Mary', 21, g_familia_mary), ('Familia Joseph, Inglés', 9, g_familia_joseph), ('Amigos Joseph, Inglés', 8, g_amigos_us),
          ('Amigos Mary', 13, g_amigos), ('Colegio Mary', 8, g_amigos), ('Universidad', 12, g_amigos), ('Amigos Joseph', 6, g_amigos),
          ('Trabajo Mary', 13, g_trabajo), ('Trabajo Joseph', 7, g_trabajo), ('Amigos padres', 12, g_padres), ('Vecinos', 5, g_padres)]
assert sum(g[1] for g in GRUPOS) == 114
META_INVITACIONES, META_PASES = 120, 250

# ------------------------------------------------------------------ mensajes (inventados, con el tono de los reales)
MSG_SI = [
    '¡Ahí estaremos! Qué emoción verlos por fin en el altar 💛', 'Muchas felicidades, chicos. Cuenten con nosotros para celebrar 🥂', 'No me lo pierdo por nada. Los quiero mucho ❤️',
    'Prima, qué alegría tan grande. Estaremos ahí desde temprano 🙌', 'Gracias por la invitación, está preciosa. Nos vemos en Cieneguilla', '¡Por fin! Llevo años esperando este día jajaja. Ahí estamos 🎉',
    'Con muchísimo cariño confirmamos. Que Dios bendiga esta nueva etapa 🙏', 'Mary, Joseph: felicidades. Ya estamos practicando los pasos para la pista 💃🕺',
    'Confirmado. Ya separé el día en el calendario 📅', 'Qué lindo detalle la invitación. Allí estaremos para celebrarlos', 'Los queremos mucho. Gracias por hacernos parte de su gran día ✨',
    'Llegamos el viernes desde Arequipa. ¡No se lo pierde nadie de la familia!', 'Gracias, sobrina. Estoy feliz de acompañarlos 💐', 'Nos vemos en la boda. ¡Que viva el amor! 🥳',
    'Felicitaciones a los dos. Será un honor acompañarlos', '¡Qué emoción! Ya tengo el vestido listo 👗', 'Amiga, lloré con la invitación 😭💛 Ahí estaré',
    'Cuenten conmigo para el hora loca 😎', 'Gracias por pensar en nosotros. Muchas felicidades', 'Desde el colegio sabíamos que este día llegaría. ¡Felicidades! 🎓💍',
    'Gracias por la invitación, chicos. Llegaremos un poquito tarde por el tráfico, pero llegamos 🚗', 'Es un placer celebrar con ustedes. Un abrazo grande',
    '¡Sí, sí y sí! 💍', 'Mi nombre va con tilde: Martín 😉 ¡Nos vemos!', 'Ahí estaremos con mucho gusto. Felicidades a la familia',
    'Qué bonito que se casen en Lima. Nos vemos pronto', 'Gracias por hacernos parte. Será inolvidable', 'Mary, te mereces lo más lindo del mundo. Allí estaré',
    'Joseph, welcome to the family! Nos vemos en la fiesta 🇵🇪🇺🇸', 'Confirmo con mucha alegría. ¿Habrá anticuchos? jajaja',
    'Felicidades, chicos. Ahí estaremos los cuatro (los niños están felices de ir) 👨‍👩‍👧‍👦', 'Qué alegría, Mary. Te vi crecer y ahora te veo casarte 🥹', 'Allí nos vemos. ¡Que sea una fiesta inolvidable!',
    'Gracias por la invitación, está hermosa. Confirmo mi asistencia', 'Nos encanta la idea del bus desde Lima, ¡así nadie maneja! 🚌', '¡Felicidades! Desde ya les deseo toda la felicidad del mundo',
    'Llegamos sí o sí. Ya reservamos niñera 😂', '¡Confirmado! Que vivan los novios 🎊', 'Mary, Joseph: qué bonito verlos tan felices. Allí estaremos',
    'Gracias por invitarme, compañeros. Será un gusto celebrar con ustedes', 'Ya tengo el terno listo. Nos vemos el 14 🕴️', 'Felicidades, sobrinos. Los esperamos con un abrazo enorme',
    'Muchas gracias por considerarnos. Estaremos encantados de acompañarlos', 'Qué lindo que la boda sea al aire libre 🌿 Ahí estamos', '¡Qué emoción! Desde la universidad que los veo juntos 💛',
    'Confirmo y llevo mis mejores pasos de salsa 💃', 'Gracias por la invitación. Les deseo amor, paciencia y mucha risa', 'Estaremos ahí con todo el cariño. ¡Felicidades!',
    'Que este día sea tan bonito como ustedes. Nos vemos', 'Gracias por incluirnos. Muy felices por los dos 🙌', 'Amigos, ¡qué buena noticia! Cuenten con nosotros',
    'Felicidades. Ya quiero ver el primer baile 🎶', 'Llegaré directo del aeropuerto, pero llego ✈️', 'Gracias por la invitación, mi pareja y yo encantados',
    'Mil felicidades. Un honor acompañarlos en este día', '¡Nos vemos en la boda del año! 🎉', 'Qué gran noticia. Allí estaré con mi mejor sonrisa',
    'Felicidades a los dos. Joseph, cuida mucho a nuestra Mary 😄', 'Confirmo. ¿Puedo llevar mi propio cajón para el festejo? 🥁', 'Con todo el amor del mundo: ahí estaremos',
    'Qué ilusión verlos casarse. Gracias por pensar en mí', '¡Por supuesto que vamos! Felicidades, familia', 'Gracias, chicos. Ya estamos contando los días ⏳',
]
MSG_SI_EN = [
    'We wouldn’t miss it for the world! See you in Lima 💛', 'So happy for you both. Already booked our flights ✈️', 'Can’t wait to celebrate with you! 🥂',
    'Congratulations! We’re so excited to finally visit Peru', 'Count us in! Joseph, we’re proud of you ❤️', 'We’ll be there. Can’t wait to try the ceviche 😄',
    'Thank you for the beautiful invitation. See you in November!', 'Absolutely! Love you both', 'Booked! Lima here we come 🇵🇪',
]
MSG_NO = [
    'Lamentablemente estaremos de viaje esa fecha. Los acompañamos con el corazón 💛', 'Qué pena no poder ir, estaré fuera del país. ¡Muchas felicidades!',
    'No podré asistir por un tema de trabajo, pero les deseo lo mejor del mundo', 'Nos apena mucho no estar. Les mandamos un abrazo enorme',
    'Ese día tengo un compromiso familiar que no puedo mover. ¡Felicidades a los dos!', 'Gracias por la invitación. Brindaremos por ustedes desde lejos 🥂',
    'Justo coincide con el nacimiento de nuestro bebé 👶 ¡Los queremos mucho!', 'Estaré en una conferencia fuera de Lima. ¡Que sea un día precioso!',
    'Qué pena perderme esta fiesta. Les deseo muchísima felicidad', 'Lamentablemente no podremos, pero los visitamos a la vuelta. ¡Felicidades!',
]
MSG_NO_EN = ['So sorry we can’t make it — we’ll be celebrating you from Miami ❤️', 'Unfortunately we can’t travel that week. Wishing you all the happiness!', 'We’re heartbroken to miss it. Sending all our love from Boston!']
RESP_NOVIOS = ['¡Gracias! Te esperamos con mucho cariño 💛', 'Gracias por tus palabras, nos hiciste el día 🥹', '¡Qué alegría! Nos vemos en la pista',
               'Gracias, tía. Te queremos mucho', 'Te vamos a extrañar, gracias por avisarnos 💛', 'Thank you! We can’t wait to see you in Lima 💛', 'Sí habrá anticuchos 😄']
CANCIONES = ['Vivir mi vida – Marc Anthony', 'La bicicleta – Carlos Vives y Shakira', 'Perfect – Ed Sheeran', 'Valió la pena – Marc Anthony', 'Contigo Perú',
             'September – Earth, Wind & Fire', 'Despacito – Luis Fonsi', 'Mi Perú – Manuel Raygada Ballesteros', 'Shut Up and Dance – Walk the Moon', 'La gozadera – Gente de Zona']
ALERGIAS = ['Mariscos', 'Soy alérgica al maní 🥜', 'Sin gluten, por favor', 'Intolerancia a la lactosa', 'Nueces', 'Vegano estricto']
PREGUNTAS = [
    { 'id': 'menu', 'etiqueta': 'Menú de preferencia', 'tipo': 'opcion', 'opciones': ['Carne', 'Pescado', 'Vegetariano'], 'obligatoria': True, 'solo_si_asiste': True },
    { 'id': 'alergias', 'etiqueta': '¿Alergias o restricciones alimentarias?', 'tipo': 'texto', 'opciones': [], 'obligatoria': False, 'solo_si_asiste': True },
    { 'id': 'cancion', 'etiqueta': 'Canción que no puede faltar', 'tipo': 'texto', 'opciones': [], 'obligatoria': False, 'solo_si_asiste': True },
    { 'id': 'transporte', 'etiqueta': '¿Usarás el bus desde Lima?', 'tipo': 'sino', 'opciones': [], 'obligatoria': False, 'solo_si_asiste': True },
]

# ------------------------------------------------------------------ teléfonos (ficticios)
tels = set()
def tel_pe():
    while True:
        t = '+51 9%02d %03d %03d' % (R.randrange(100), R.randrange(1000), R.randrange(1000))
        if t not in tels: tels.add(t); return t
AREAS = ['305', '786', '954', '212', '646', '917', '713', '512', '617', '312', '415', '202']
def tel_us():
    while True:
        t = '+1 %s 555 01%02d' % (R.choice(AREAS), R.randrange(100))
        if t not in tels: tels.add(t); return t

codigos = set()
def codigo():
    while True:
        c = ''.join(R.choice(ALF) for _ in range(4))
        if c not in codigos: codigos.add(c); return c

# ------------------------------------------------------------------ 1) la lista
I = []
for cat, n, gen in GRUPOS:
    for k in range(n):
        nom, pases = gen(k)
        I.append({ 'nombre': unico(nom), 'categoria': cat, 'pases_asignados': pases, 'ingles': 'Inglés' in cat })
R.shuffle(I)
# 7 se agregan después desde el panel (sep–oct); el resto llega en el Excel inicial
tarde = R.sample(range(len(I)), 7)
for k, i in enumerate(I):
    i['codigo'] = codigo(); i['tratamiento'] = ''; i['acompanantes'] = ''; i['respuestas'] = {}; i['mensaje'] = ''; i['respuesta_novios'] = ''; i['mesa'] = ''
    i['origen'] = 'panel' if k in tarde else 'importacion'
    i['fecha_registro'] = entre(L(2026, 9, 2, 9), L(2026, 10, 12, 21)) if k in tarde else IMPORT
    i['telefono'] = tel_us() if i['ingles'] else tel_pe()
    i['eventos'] = []                                                       # historial propio (se arma al final)
for i in R.sample(I, 2): i['telefono'] = ''                                 # dos sin número
# 6 se registran solos desde la invitación (link con ?pase=N que circuló en un grupo)
for k in range(6):
    nom = unico(f'{R.choice(HF + HM)} {R.choice(AP)} {R.choice(AP)}'); t0 = entre(L(2026, 8, 25, 9), L(2026, 10, 20, 22))
    I.append({ 'nombre': nom, 'categoria': '', 'pases_asignados': R.choice([1, 1, 2]), 'ingles': False, 'codigo': codigo(), 'tratamiento': '', 'acompanantes': '',
               'respuestas': {}, 'mensaje': '', 'respuesta_novios': '', 'mesa': '', 'origen': 'invitacion', 'fecha_registro': t0, 'telefono': '', 'eventos': [], 'solo': True })

# v1.3.3 · total exacto de pases: se ajustan las invitaciones «familia» (3–6 pases) y, si hace falta, las de pareja / persona sola
def _ajustar_pases():
    fam = [i for i in I if not i.get('solo') and ('Familia' in i['nombre'] or 'Family' in i['nombre'])]
    dif = META_PASES - sum(i['pases_asignados'] for i in I); k = 0
    while dif and k < 2000:
        i = fam[k % len(fam)]; k += 1
        if dif > 0 and i['pases_asignados'] < 6: i['pases_asignados'] += 1; dif -= 1
        elif dif < 0 and i['pases_asignados'] > 3: i['pases_asignados'] -= 1; dif += 1
    if dif > 0:                                                              # aún faltan: algunas personas solas pasan a venir con pareja
        solos = [i for i in I if not i.get('solo') and i['pases_asignados'] == 1 and not any(x in i['nombre'] for x in (' y ', ' & ', 'Familia', 'Family', 'Grandma', 'viuda'))]
        for i in R.sample(solos, min(dif, len(solos))):
            usados.discard(clave(i['nombre'])); i['nombre'] = unico(i['nombre'] + (' & Guest' if i['ingles'] else ' y pareja')); i['pases_asignados'] = 2; dif -= 1
    assert not dif, f'no se pudo ajustar los pases ({dif})'
_ajustar_pases()
assert len(I) == META_INVITACIONES and sum(i['pases_asignados'] for i in I) == META_PASES

# ------------------------------------------------------------------ 2) envíos de WhatsApp por oleadas
OLEADA = { 'Familia Mary': L(2026, 8, 15, 10, 5), 'Familia Joseph, Inglés': L(2026, 8, 15, 20, 30), 'Amigos Joseph, Inglés': L(2026, 8, 15, 21, 15),
           'Amigos Mary': L(2026, 8, 16, 19, 0), 'Colegio Mary': L(2026, 8, 16, 20, 10), 'Universidad': L(2026, 8, 17, 9, 30), 'Amigos Joseph': L(2026, 8, 17, 12, 0),
           'Trabajo Mary': L(2026, 8, 18, 9, 0), 'Trabajo Joseph': L(2026, 8, 18, 11, 20), 'Amigos padres': L(2026, 8, 20, 18, 0), 'Vecinos': L(2026, 8, 21, 17, 30) }
cursor = {}
for i in I:
    if i.get('solo') or not i['telefono']: i['whatsapp_enviado'] = None; continue
    if i['origen'] == 'panel': i['whatsapp_enviado'] = i['fecha_registro'] + dt.timedelta(minutes=R.randint(3, 90)); continue
    c = i['categoria']; cursor[c] = cursor.get(c, OLEADA[c]) + dt.timedelta(seconds=R.randint(25, 70))
    i['whatsapp_enviado'] = cursor[c]

# ------------------------------------------------------------------ 3) aperturas, respuestas, cambios
def respuesta_final(i):
    r = R.random()
    if i['ingles']: return 'si' if r < .80 else 'no' if r < .95 else None
    return 'si' if r < .84 else 'no' if r < .955 else None
for i in I:
    i['vistas_t'] = []; i['asistencia'] = None; i['pases_confirmados'] = None; i['primera_respuesta'] = None; i['ultima_modificacion'] = None; i['ediciones'] = 0
    if i.get('solo'):                                                         # se registró al responder: vista y respuesta a la vez
        t = i['fecha_registro']; i['vistas_t'] = [t]; i['asistencia'] = 'si' if R.random() < .85 else 'no'
        i['pases_confirmados'] = i['pases_asignados'] if i['asistencia'] == 'si' else 0
        i['primera_respuesta'] = i['ultima_modificacion'] = t; i['ediciones'] = 1; i['por'] = 'invitado'; continue
    final = respuesta_final(i)
    nunca_abre = R.random() < .06
    base = i['whatsapp_enviado'] or (i['fecha_registro'] + dt.timedelta(days=R.uniform(.2, 3)))      # sin WhatsApp: le llegó el link por otro lado
    if R.random() < .05 and i['whatsapp_enviado']: base = i['whatsapp_enviado'] - dt.timedelta(hours=R.uniform(1, 20))   # lo vio antes en el grupo familiar
    v1 = None if nunca_abre else base + min(lognorm(55, 1.7), dt.timedelta(days=12))
    if v1: i['vistas_t'].append(v1)
    por_panel = final and (nunca_abre or R.random() < .16)                   # los novios lo registran (llamada, en persona)
    if final and not por_panel:
        if R.random() < .52: t = v1 + dt.timedelta(minutes=R.uniform(1.2, 14))                         # en la misma visita
        else: t = hora_pico(v1 + dt.timedelta(days=R.choice([1, 1, 2, 2, 3, 4, 5, 7, 9, 12, 16, 21, 26])))
        if t > LIMITE or t > RECORD: t = hora_pico(RECORD + dt.timedelta(days=R.uniform(0, 5)))       # respondió tras el recordatorio
        if t < v1: t = v1 + dt.timedelta(minutes=3)
        if t > LIMITE: por_panel = True
        else:
            if t - v1 > dt.timedelta(minutes=20): i['vistas_t'].append(t - dt.timedelta(minutes=R.uniform(1, 6)))
            i['asistencia'] = final; i['primera_respuesta'] = i['ultima_modificacion'] = t; i['ediciones'] = 1; i['por'] = 'invitado'
    if final and por_panel:
        t = entre(L(2026, 10, 22, 19), L(2026, 11, 6, 22)) if not v1 or R.random() < .5 else entre(v1 + dt.timedelta(days=2), max(v1 + dt.timedelta(days=3), LIMITE))
        i['asistencia'] = final; i['primera_respuesta'] = i['ultima_modificacion'] = t; i['ediciones'] = 0; i['por'] = 'panel'
    if i['asistencia'] == 'si':
        n = i['pases_asignados']; i['pases_confirmados'] = n - 1 if n > 1 and R.random() < .09 else n
    elif i['asistencia'] == 'no': i['pases_confirmados'] = 0
# recordatorio: los que seguían pendientes el 20/10 lo reciben (queda como último envío)
for i in I:
    if i['whatsapp_enviado'] and (not i['primera_respuesta'] or i['primera_respuesta'] > RECORD) and not i.get('solo'):
        i['whatsapp_enviado'] = RECORD + dt.timedelta(seconds=R.randint(0, 5400))

# mensajes, formulario y cambios de respuesta (solo respuestas propias)
SI_MSG, SI_EN, NO_MSG, NO_EN = MSG_SI[:], MSG_SI_EN[:], MSG_NO[:], MSG_NO_EN[:]
for l in (SI_MSG, SI_EN, NO_MSG, NO_EN): R.shuffle(l)
def tomar(l, extra):
    return l.pop() if l else R.choice(extra)
for i in I:
    if i.get('por') != 'invitado': continue
    if i['asistencia'] == 'si':
        i['respuestas'] = { 'menu': R.choices(['Carne', 'Pescado', 'Vegetariano'], [50, 32, 18])[0] }
        if R.random() < .12: i['respuestas']['alergias'] = R.choice(ALERGIAS)
        if R.random() < .28: i['respuestas']['cancion'] = R.choice(CANCIONES)
        if R.random() < .85: i['respuestas']['transporte'] = 'si' if R.random() < .33 else 'no'
        if R.random() < .47: i['mensaje'] = tomar(SI_EN, MSG_SI_EN) if i['ingles'] else tomar(SI_MSG, MSG_SI)
    elif R.random() < .55: i['mensaje'] = tomar(NO_EN, MSG_NO_EN) if i['ingles'] else tomar(NO_MSG, MSG_NO)

def estado(i, **cambio):
    e = { 'nombre': i['nombre'], 'tratamiento': i['tratamiento'], 'asistencia': i['asistencia'], 'pases_asignados': i['pases_asignados'], 'pases_confirmados': i['pases_confirmados'],
          'acompanantes': i['acompanantes'], 'respuestas': i['respuestas'], 'mensaje': i['mensaje'], 'mesa': i['mesa'], 'respuesta_novios': i['respuesta_novios'] }
    e.update(cambio); return e
# historial: alta + primera respuesta (con un posible cambio «sí ↔ no» o una reedición)
cambian = R.sample([i for i in I if i.get('por') == 'invitado' and not i.get('solo')], 7)
for i in I:
    vacio = estado(i, asistencia=None, pases_confirmados=None, respuestas={}, mensaje='', mesa='', respuesta_novios='')
    i['eventos'].append(('nuevo', 'invitado' if i.get('solo') else 'panel', i['fecha_registro'], None, estado(i, mesa='', respuesta_novios='') if i.get('solo') else vacio))
    if not i['primera_respuesta'] or i.get('solo'): continue
    final = estado(i, mesa='', respuesta_novios='')
    if i in cambian[:5]:                                                      # cambiaron de opinión
        primero = 'no' if i['asistencia'] == 'si' else 'si'
        if i['asistencia'] == 'si' and R.random() < .5: primero = 'si'
        antes = estado(i, asistencia=primero, pases_confirmados=0 if primero == 'no' else i['pases_asignados'], mesa='', respuesta_novios='', mensaje='', respuestas={} if primero == 'no' else i['respuestas'])
        i['eventos'].append(('cambio', 'invitado', i['primera_respuesta'], vacio, antes))
        t2 = min(i['primera_respuesta'] + dt.timedelta(days=R.uniform(2, 25)), LIMITE - dt.timedelta(hours=3))
        if primero != i['asistencia']: i['vistas_t'].append(t2 - dt.timedelta(minutes=2))
        i['eventos'].append(('cambio', 'invitado', t2, antes, final)); i['ultima_modificacion'] = t2; i['ediciones'] = 2 if primero != i['asistencia'] else 2
        i['cambio_real'] = primero != i['asistencia']
    elif i in cambian[5:]:                                                    # reeditaron (pases o mensaje)
        antes = estado(i, mesa='', respuesta_novios='', mensaje='')
        i['eventos'].append(('cambio', 'invitado', i['primera_respuesta'], vacio, antes))
        t2 = min(i['primera_respuesta'] + dt.timedelta(hours=R.uniform(.2, 70)), LIMITE - dt.timedelta(hours=1))
        i['eventos'].append(('cambio', 'invitado', t2, antes, final)); i['ultima_modificacion'] = t2; i['ediciones'] = 2
    else:
        i['eventos'].append(('cambio', i['por'], i['primera_respuesta'], vacio, final))
for i in I:
    if i.get('solo'): continue
# el más fanático: la mamá de Mary abre la invitación una y otra vez
mama = next(i for i in I if i['nombre'].startswith('Sr. Ricardo Valdivia'))
# ------------------------------------------------------------------ 4) re-aperturas (y el pico de la semana de la boda: dirección y hora)
for i in I:
    if not i['vistas_t']: continue
    extra = min(int(R.expovariate(1 / 2.2)), 14)
    for _ in range(extra): i['vistas_t'].append(entre(i['vistas_t'][0], L(2026, 11, 10)))
    if i['asistencia'] == 'si' and R.random() < .42: i['vistas_t'].append(entre(L(2026, 11, 12, 8), L(2026, 11, 14, 18, 30)))
mama['vistas_t'] += [entre(mama['vistas_t'][0], L(2026, 11, 14, 12)) for _ in range(30)]
for i in I: i['vistas_t'].sort()

# ------------------------------------------------------------------ 5) respuestas de los novios a los mensajes
for i in I:
    if i['mensaje'] and R.random() < .38:
        t = (i['ultima_modificacion'] or IMPORT) + dt.timedelta(hours=R.uniform(2, 60))
        txt = R.choice(RESP_NOVIOS[5:6] if i['ingles'] else [x for x in RESP_NOVIOS if 'Thank' not in x and (('anticucho' not in x) or 'anticucho' in i['mensaje'])])
        antes = i['eventos'][-1][4]; i['respuesta_novios'] = txt
        i['eventos'].append(('cambio', 'panel', t, antes, dict(antes, respuesta_novios=txt)))

# ------------------------------------------------------------------ 6) mesas y orden de asientos (8 de noviembre, desde el panel)
conf = [i for i in I if i['asistencia'] == 'si']
principal = [i for i in conf if i['nombre'] in ('Sr. Ricardo Valdivia y Sra. Carmen Arana de Valdivia', 'Sra. Elena Arana viuda de Paredes', 'Familia Valdivia Arana', 'Mr. & Mrs. Robert Carter', 'Grandma Margaret Carter', 'Emily Carter & Ryan Brooks')]
mesas = [{ 'id': 'm-principal', 'nombre': 'Principal', 'forma': 'imperial', 'asientos': 12, 'x': 760, 'y': 140 }]
orden = { 'Principal': [] }
for i in principal:
    i['mesa'] = 'Principal'; orden['Principal'] += [f"{i['codigo']}.{k}" for k in range(1, i['pases_confirmados'] + 1)]
mesas[0]['asientos'] = max(12, len(orden['Principal']))                         # v1.3.3: cabe toda la familia cercana
resto = [i for i in conf if i not in principal]
def cat0(i): return (i['categoria'] or 'zzz').split(',')[0]
resto.sort(key=lambda i: (cat0(i), -i['pases_confirmados']))
CAP = 10; num = 0; abiertas = []
for i in resto:
    n = i['pases_confirmados']
    m = next((m for m in abiertas if m['cat'] == cat0(i) and CAP - len(orden[m['nombre']]) >= n), None) or next((m for m in abiertas if CAP - len(orden[m['nombre']]) >= n and len(orden[m['nombre']]) >= 6), None)
    if not m:
        num += 1; m = { 'id': f'm{num}', 'nombre': str(num), 'forma': 'redonda', 'asientos': CAP, 'x': 150 + ((num - 1) % 7) * 220, 'y': 380 + ((num - 1) // 7) * 230, 'cat': cat0(i) }
        abiertas.append(m); mesas.append(m); orden[m['nombre']] = []
    i['mesa'] = m['nombre']; orden[m['nombre']] += [f"{i['codigo']}.{k}" for k in range(1, n + 1)]
for m in mesas:
    m.pop('cat', None); o = orden[m['nombre']]; orden[m['nombre']] = o + [None] * (m['asientos'] - len(o))
T_MESAS = entre(L(2026, 11, 8, 10), L(2026, 11, 8, 13))
for i in conf:
    antes = i['eventos'][-1][4]; i['eventos'].append(('cambio', 'panel', T_MESAS + dt.timedelta(seconds=R.randint(0, 900)), antes, dict(antes, mesa=i['mesa'])))
filas_m = (num + 6) // 7; y_pista = 380 + filas_m * 230 + 10
ZONAS = [{ 'id': 'z-pista', 'nombre': 'Pista de baile', 'forma': 'rect', 'x': 810, 'y': y_pista, 'w': 560, 'h': 150, 'color': '#7c3aed' },
         { 'id': 'z-dj', 'nombre': 'DJ', 'forma': 'circulo', 'x': 1180, 'y': 140, 'w': 130, 'h': 130, 'color': '#be185d' },
         { 'id': 'z-barra', 'nombre': 'Barra', 'forma': 'rect', 'x': 330, 'y': y_pista, 'w': 300, 'h': 90, 'color': '#b45309' },
         { 'id': 'z-lounge', 'nombre': 'Mesa lounge', 'forma': 'poligono', 'x': 300, 'y': 140, 'w': 260, 'h': 140,
           'pts': [[-130, -55], [110, -70], [130, 40], [10, 70], [-120, 45]], 'color': '#0f766e', 'comodin': True }]
plano = { 'v': 1, 'actualizado': iso(T_MESAS + dt.timedelta(minutes=40)), 'mesas': mesas, 'orden': orden, 'zonas': ZONAS }   # v1.3.3: con espacios

# ------------------------------------------------------------------ 7) el gran día: recepción (19:00–22:10, pico ~19:50)
for i in I:
    i['ingreso_pases'] = 0; i['ingreso_fecha'] = None
    if i['asistencia'] == 'si' and R.random() < .93:
        n = i['pases_confirmados'] - (1 if i['pases_confirmados'] > 1 and R.random() < .06 else 0)
        mu = 19 * 60 + (32 if i['mesa'] == 'Principal' else 50)
        m = max(19 * 60 - 8, min(22 * 60 + 10, R.gauss(mu, 24)))
        i['ingreso_pases'] = n; i['ingreso_fecha'] = L(2026, 11, 14, int(m // 60), int(m % 60), R.randrange(60))
    elif i['asistencia'] is None and R.random() < .3 and i['pases_asignados']:
        i['ingreso_pases'] = 1; i['ingreso_fecha'] = L(2026, 11, 14, 20, R.randrange(10, 50))       # no confirmó… pero vino
for i in I:
    v = i['vistas_t']; i['vistas'] = len(v); i['primera_vista'] = v[0] if v else None; i['ultima_vista'] = v[-1] if v else None
    if i['ingreso_fecha'] and i['ultima_vista'] and i['ultima_vista'] > i['ingreso_fecha']: i['ultima_vista'] = i['ingreso_fecha'] - dt.timedelta(minutes=R.randint(20, 300))

# ------------------------------------------------------------------ resumen
si = [i for i in I if i['asistencia'] == 'si']; no = [i for i in I if i['asistencia'] == 'no']
print(f"{len(I)} invitaciones · {sum(i['pases_asignados'] for i in I)} pases · sí {len(si)} ({sum(i['pases_confirmados'] for i in si)} personas) · no {len(no)} · pendientes {len(I) - len(si) - len(no)}")
print(f"mensajes {sum(1 for i in I if i['mensaje'])} · respuestas de los novios {sum(1 for i in I if i['respuesta_novios'])} · por el panel {sum(1 for i in I if i.get('por') == 'panel')} · cambiaron sí↔no {sum(1 for i in I if i.get('cambio_real'))}")
print(f"mesas {len(mesas)} · ingresaron {sum(i['ingreso_pases'] for i in I)} personas · vistas totales {sum(i['vistas'] for i in I)} · máx {max(i['vistas'] for i in I)}")

# ------------------------------------------------------------------ salida: SQL
def q(v):
    if v is None: return 'null'
    if isinstance(v, (int, float)): return str(v)
    if isinstance(v, (dict, list)): return '$j$' + json.dumps(v, ensure_ascii=False) + '$j$::jsonb'
    return '$t$' + str(v) + '$t$'
TARJETA = { 'titulo': 'Joseph & Mary', 'fecha': 'Sábado 14 de noviembre de 2026', 'lugar': 'Casa hacienda · Cieneguilla, Lima', 'logo_qr': 'J&M',
            'colores': { 'papel': '#FBF8F3', 'tinta': '#2B2622', 'acento': '#9C7A4B', 'suave': '#8A7F75', 'campo': '#F6F1EA' },
            'evento': { 'titulo': 'Boda de Joseph & Mary', 'inicio': iso(BODA), 'fin': iso(L(2026, 11, 15, 2)), 'lugar': 'Cieneguilla, Lima', 'detalle': 'Ceremonia 4:00 p. m. · Recepción 7:30 p. m.' },
            'mesas': plano }
FORM = { 'preguntar_pases': True, 'permitir_mensaje': True, 'pedir_acompanantes': False, 'mostrar_saludo': True, 'sugerir_nombres': True, 'preguntas': PREGUNTAS }
COLS = ['nombre', 'tratamiento', 'codigo', 'categoria', 'asistencia', 'pases_asignados', 'pases_confirmados', 'acompanantes', 'respuestas', 'mensaje', 'respuesta_novios', 'mesa', 'telefono',
        'fecha_registro', 'primera_vista', 'ultima_vista', 'vistas', 'primera_respuesta', 'ultima_modificacion', 'ediciones', 'whatsapp_enviado', 'ingreso_pases', 'ingreso_fecha', 'ingreso_marca', 'origen']
def valor(i, c):
    if c == 'ingreso_marca': return iso(i['ingreso_fecha'])
    v = i.get(c)
    return iso(v) if isinstance(v, dt.datetime) else v
with open(os.path.join(SAL, 'josephymary_demo.sql'), 'w', encoding='utf8') as f:
    f.write(f"""-- =====================================================================================
-- Evento de DEMOSTRACIÓN «Joseph & Mary» · generado por v1_doc/_demo/generar_demo_josephymary.py
-- 120 invitaciones ficticias (250 pases), RSVP de 3 meses (15/08 → 31/10/2026), boda el 14/11/2026, recepción con ingresos.
-- Supabase › SQL Editor › pegar todo › Run. Es repetible: borra y vuelve a crear SOLO el evento «{SLUG}».
-- Requiere 01_esquema.sql ya ejecutado. Para verlo: panel › selector de evento › «Joseph & Mary» (como administrador)
-- o crea un enlace «Novios» para la cuenta de demostración.
-- =====================================================================================
begin;
delete from public.historial where proyecto_id = (select id from public.proyectos where slug = '{SLUG}');
delete from public.proyectos where slug = '{SLUG}';
insert into public.proyectos (slug, nombre, activo, fecha_limite, permitir_nuevos, pases_max, idioma, credito, pais_tel, formulario, tarjeta, creado)
values ('{SLUG}', {q(NOMBRE)}, true, {q(iso(LIMITE))}, true, 6, 'es,en', 'discreto', 'PE', {q(FORM)}, {q(TARJETA)}, {q(iso(IMPORT - dt.timedelta(days=1)))});
insert into public.invitados (proyecto_id, {', '.join(COLS)}) values
""")
    filas = []
    for i in I:
        filas.append("((select id from public.proyectos where slug = '" + SLUG + "'), " + ', '.join(q(valor(i, c)) for c in COLS) + ')')
    f.write(',\n'.join(filas) + ';\n')
    f.write(f"""-- el historial que generan los disparadores al insertar (con la hora de hoy) se reemplaza por el de la demo
delete from public.historial where proyecto_id = (select id from public.proyectos where slug = '{SLUG}');
insert into public.historial (proyecto_id, invitado_id, codigo, nombre, evento, origen, usuario, antes, despues, creado)
select i.proyecto_id, i.id, v.codigo, i.nombre, v.evento, v.origen, v.usuario, v.antes::jsonb, v.despues::jsonb, v.creado::timestamptz
  from (values
""")
    hs = []
    for i in I:
        for ev, org, t, a, d in i['eventos']:
            hs.append(f"({q(i['codigo'])}, '{ev}', '{org}', {q(None if org == 'invitado' else USUARIO)}, {q(json.dumps(a, ensure_ascii=False)) if a else 'null'}, {q(json.dumps(d, ensure_ascii=False)) if d else 'null'}, {q(iso(t))})")
    f.write(',\n'.join(hs) + """
  ) v(codigo, evento, origen, usuario, antes, despues, creado)
  join public.invitados i on i.codigo = v.codigo and i.proyecto_id = (select id from public.proyectos where slug = '""" + SLUG + """');
commit;
select count(*) as invitados from public.invitados where proyecto_id = (select id from public.proyectos where slug = '""" + SLUG + """');
""")
    print('→ josephymary_demo.sql ·', len(hs), 'filas de historial')

# ------------------------------------------------------------------ salida: respaldo Excel (formato del panel, «Restaurar»)
from openpyxl import Workbook
from openpyxl.styles import Font
wb = Workbook(); ws = wb.active; ws.title = 'Invitados'
URL = f'https://bodas.parteydetalles.com/{SLUG}'
cab = ['Nombre del invitado', 'Tratamiento', 'Código', 'Link', 'Link RSVP', 'Categoría', 'Asistencia a la boda', 'Pases asignados', 'Pases confirmados', 'Acompañantes'] + [p['etiqueta'] for p in PREGUNTAS] + \
      ['Mensaje a los novios', 'Fecha registro', 'Fecha primera vista', 'Fecha última vista', 'N.º de vistas', 'Fecha primera respuesta', 'Fecha última modificación', 'N.º de ediciones',
       'Respuesta de los novios', 'Número de mesa', 'WhatsApp', 'WhatsApp enviado', 'Ingresaron (pases)', 'Hora de ingreso']
ws.append(cab)
loc = lambda d: d.astimezone(LIMA).replace(tzinfo=None) if d else None
for i in I:
    en = i['ingles']; r = i['respuestas']
    ws.append([i['nombre'], '', i['codigo'], f"{URL}?to={i['codigo']}" + ('&lang=en' if en else ''), f"{URL}/rsvp.html?to={i['codigo']}" + ('&lang=en' if en else ''), i['categoria'],
               'Sí, asistiré' if i['asistencia'] == 'si' else 'No podré asistir' if i['asistencia'] == 'no' else '', i['pases_asignados'], i['pases_confirmados'] if i['pases_confirmados'] is not None else '', ''] +
              [('Sí' if r.get(p['id']) == 'si' else 'No') if p['tipo'] == 'sino' and p['id'] in r else r.get(p['id'], '') for p in PREGUNTAS] +
              [i['mensaje'], loc(i['fecha_registro']), loc(i['primera_vista']), loc(i['ultima_vista']), i['vistas'], loc(i['primera_respuesta']), loc(i['ultima_modificacion']), i['ediciones'],
               i['respuesta_novios'], i['mesa'], i['telefono'], loc(i['whatsapp_enviado']), i['ingreso_pases'] or '', loc(i['ingreso_fecha'])])
for c in ws[1]: c.font = Font(bold=True)
for col in ws.iter_cols(min_row=2):
    for c in col:
        if isinstance(c.value, dt.datetime): c.number_format = 'dd/mm/yyyy hh:mm'
we = wb.create_sheet('Evento')
for fila in [['Clave', 'Valor'], ['formato', 'parteydetalles-invitados'], ['version', 2], ['evento_slug', SLUG], ['evento_nombre', NOMBRE], ['exportado', iso(CORTE)], ['alcance', 'completo'],
             ['invitados_en_el_archivo', len(I)], ['invitados_en_el_evento', len(I)], ['panel', 'v1.3.3'], [],
             ['Nota', 'La hoja «Respaldo» es técnica: no la edites. Para cambiar datos desde Excel usa la hoja «Invitados» e impórtala eligiendo «Importar solo la hoja Invitados».'],
             ['Nota', 'DEMOSTRACIÓN: datos ficticios generados por generar_demo_josephymary.py. El historial de cambios va en josephymary_demo.sql / historial_josephymary_demo.csv.']]:
    we.append(fila)
wr = wb.create_sheet('Respaldo'); wr.append(COLS[2:3] + COLS[:2] + COLS[3:])
for i in I:
    fila = []
    for c in COLS[2:3] + COLS[:2] + COLS[3:]:
        v = valor(i, c)
        fila.append(json.dumps(v, ensure_ascii=False) if c == 'respuestas' else ('' if v is None else v))
    wr.append(fila)
wb.save(os.path.join(SAL, f'invitados_{SLUG}_respaldo_demo.xlsx')); print(f'→ invitados_{SLUG}_respaldo_demo.xlsx')

with open(os.path.join(SAL, f'historial_{SLUG}_demo.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.writer(f); w.writerow(['codigo', 'nombre', 'evento', 'origen', 'usuario', 'creado', 'antes', 'despues'])
    for i in I:
        for ev, org, t, a, d in sorted(i['eventos'], key=lambda e: e[2]):
            w.writerow([i['codigo'], i['nombre'], ev, org, '' if org == 'invitado' else USUARIO, iso(t), json.dumps(a, ensure_ascii=False) if a else '', json.dumps(d, ensure_ascii=False) if d else ''])
print(f'→ historial_{SLUG}_demo.csv')
json.dump({ 'proyecto': { 'slug': SLUG, 'nombre': NOMBRE, 'idioma': 'es,en', 'pais_tel': 'PE', 'fecha_limite': iso(LIMITE), 'formulario': FORM, 'tarjeta': TARJETA },
            'invitados': [dict({c: valor(i, c) for c in COLS}, id=k + 1) for k, i in enumerate(I)],
            'historial': [{ 'invitado_id': k + 1, 'evento': e[0], 'origen': e[1], 'creado': iso(e[2]), 'antes': e[3], 'despues': e[4] } for k, i in enumerate(I) for e in i['eventos']] },
          open(os.path.join(SAL, f'{SLUG}_demo.json'), 'w', encoding='utf8'), ensure_ascii=False)
print(f'→ {SLUG}_demo.json (para pruebas sin Supabase)')

# ==================================================================== v1.3.1 · material para los videos de demostración
# Video 1 «llegan las confirmaciones en vivo»: evento SIN invitados y con el RSVP abierto (josephymary_video1_evento.sql) +
#   la lista para importar desde el panel (invitados_josephymary_lista_inicial.xlsx, sin respuestas) + simulador_josephymary.html (botones).
# Video 2 «llegan los invitados»: el evento completo (respuestas, mesas y plano) SIN ingresos y con la boda «hoy»
#   (josephymary_video2_dia.sql) + simulador_josephymary.html › Llegadas (registra los ingresos como recepción).
VIDEO_DIR = SAL
with open(os.path.join(VIDEO_DIR, 'josephymary_video1_evento.sql'), 'w', encoding='utf8') as f:
    tj = dict(TARJETA); tj.pop('mesas', None)
    f.write(f"""-- Video 1 · evento «{NOMBRE}» VACÍO y con el RSVP ABIERTO 30 días (para importar la lista y simular respuestas en vivo).
-- Supabase › SQL Editor › Run. Borra y vuelve a crear SOLO el evento «{SLUG}». Luego: Panel › Importar › invitados_josephymary_lista_inicial.xlsx
begin;
delete from public.historial where proyecto_id = (select id from public.proyectos where slug = '{SLUG}');
delete from public.proyectos where slug = '{SLUG}';
insert into public.proyectos (slug, nombre, activo, fecha_limite, permitir_nuevos, pases_max, idioma, credito, pais_tel, formulario, tarjeta)
values ('{SLUG}', {q(NOMBRE)}, true, now() + interval '30 days', true, 6, 'es,en', 'discreto', 'PE', {q(FORM)}, {q(tj)});
commit;
""")
print('→ josephymary_video1_evento.sql')
wl = Workbook(); hl = wl.active; hl.title = 'Invitados'
hl.append(['Nombre del invitado', 'Tratamiento', 'Pases asignados', 'Número de mesa', 'WhatsApp', 'Categoría'])
for i in I:
    if i.get('solo'): continue                                               # los que se registraron solos llegan por la invitación
    hl.append([i['nombre'], '', i['pases_asignados'], '', i['telefono'], i['categoria']])
for c in hl[1]: c.font = Font(bold=True)
wl.save(os.path.join(VIDEO_DIR, f'invitados_{SLUG}_lista_inicial.xlsx')); print(f'→ invitados_{SLUG}_lista_inicial.xlsx')
sql_dia = open(os.path.join(SAL, 'josephymary_demo.sql'), encoding='utf8').read()
sql_dia = sql_dia.replace('commit;\nselect count(*)', f"""-- Video 2: sin ingresos y la boda «hoy» (empieza en 1 hora) para que la Historia muestre la lámina en vivo
update public.invitados set ingreso_pases = 0, ingreso_fecha = null, ingreso_marca = null where proyecto_id = (select id from public.proyectos where slug = '{SLUG}');
update public.proyectos set tarjeta = jsonb_set(tarjeta, '{{evento,inicio}}', to_jsonb(to_char((now() + interval '1 hour') at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')))
 where slug = '{SLUG}';
commit;
select count(*)""", 1)
sql_dia = sql_dia.replace('-- Evento de DEMOSTRACIÓN', '-- Video 2 · día del evento (sin ingresos) · Evento de DEMOSTRACIÓN', 1)
open(os.path.join(VIDEO_DIR, 'josephymary_video2_dia.sql'), 'w', encoding='utf8').write(sql_dia); print('→ josephymary_video2_dia.sql')

# ==================================================================== v1.3.3 · simulador con botones (reemplaza a simular.mjs)
# simulador_josephymary.html = simulador_plantilla.html + los datos de la demo + la URL y la llave de v1/assets/pyd-config.js.
import re as _re
_cfg = open(os.path.join(AQUI, '..', '..', 'v1', 'assets', 'pyd-config.js'), encoding='utf8').read() if os.path.exists(os.path.join(AQUI, '..', '..', 'v1', 'assets', 'pyd-config.js')) else ''
_k = lambda k: (_re.search(k + r":\s*'([^']+)'", _cfg) or [None, ''])[1]
_datos = { 'proyecto': { 'nombre': NOMBRE, 'idioma': 'es,en', 'pais_tel': 'PE', 'fecha_limite': iso(LIMITE), 'formulario': FORM, 'tarjeta': TARJETA },
           'invitados': [{c: valor(i, c) for c in COLS} for i in I] }
_html = open(os.path.join(AQUI, 'simulador_plantilla.html'), encoding='utf8').read()
_html = _html.replace('/*__DATOS__*/null', json.dumps(_datos, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'), 1)
_html = _html.replace("/*__CFG__*/{ url: '', anon: '' }", json.dumps({ 'url': _k('SUPABASE_URL'), 'anon': _k('SUPABASE_ANON') }), 1)
open(os.path.join(AQUI, f'simulador_{SLUG}.html'), 'w', encoding='utf8').write(_html); print(f'→ simulador_{SLUG}.html (ábrelo en el navegador)')
