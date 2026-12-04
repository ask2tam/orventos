# Guía para asistentes de IA (y desarrolladores nuevos)

Este archivo está escrito para que un asistente de IA —o una persona que llega sin contexto— pueda trabajar en el proyecto **sin romper lo que ya funciona**. Es corto a propósito: reglas, mapa mental y flujo. El detalle está en los demás documentos.

**Leer en este orden:** este archivo → `FUNCIONES.md` (qué existe y dónde se configura) → `MAPA_DE_ARCHIVOS.md` (quién llama a quién) → `HISTORIA.md` (por qué es así; problemas ya resueltos) → `LEEME.md` (instalación y operación) → `VERSIONES.md` (qué se puede tocar).

---

## 1. Qué es, en una frase
Invitaciones de boda web (diseño exportado de **Canva** + portada animada de sobre) con **RSVP**, **panel de invitados** y **recepción**, como sitio **estático** (HTML + JS sin compilar) sobre **Supabase**. Un **motor** compartido y versionado (`v1/`) y **una carpeta por evento** (`/<slug>/`).

## 2. Mapa mental
```
/<evento>/index.html      portada (Shadow DOM) + exportación de Canva (Shadow DOM)  ← CÓDIGO PROPIO DEL EVENTO (bloque CONFIG)
/<evento>/rsvp.html       plantilla única, igual en todos los eventos               ← no se edita por evento
/<evento>/assets/         imágenes y fuentes del evento
/v1/assets/*.js           motor: pyd-config, boda-api, rsvp, qr, responsive, animacion, buscar, telefono, panel-i18n
/v1/panel.html            panel de invitados (Tailwind CDN + supabase-js)
/v1/staff.html            recepción (+ sw-recepcion.js, sin señal)
/v1_doc/                  documentación, SQL (_supabase) y herramientas Python (_herramientas)  ← no se sube al hosting
```
Globales que expone el motor: `PYD` (config, rutas, crédito, slug), `BODA` (Supabase del invitado), `QR`, `Responsive`, `Animacion`, `RSVP_IDIOMA`, `PYD_BUSCAR`, `PYD_TEL`, y a pedido `PYD_HISTORIA` y `PYD_MESAS` (v1.3).

## 3. Reglas que no se rompen
1. **No edites `v1/` para resolver algo de un solo evento.** Lo propio de un evento va en su `index.html` (`CONFIG`, CSS, script). Solo se toca el motor con cambios **compatibles hacia atrás** (valor por defecto = comportamiento actual), se sube `PYD.VERSION` (v1.x) y se anota en `CAMBIOS.md`. Lo incompatible va a `v2/` (`VERSIONES.md`).
2. **No cambies el SQL de forma destructiva.** Solo agregar; la configuración nueva va como campos aditivos en `proyectos.tarjeta` o `proyectos.formulario` (JSON). El SQL se ejecuta siempre en su versión más reciente.
3. **`rsvp.html` es igual en todos los eventos.** Si un evento necesita algo distinto, se resuelve desde la página que lo aloja o con parámetros (`?lang=`, `?to=`), no editándolo por evento.
4. **Canva cambia clases e ids en cada exportación.** Nunca escribas clases de Canva (`ZRRuDw`, `_28USrA`…) dentro del motor; van en `CONFIG.canva`. Si re-exportan, revisa `CONFIG.canva` y `CONFIG.anim` (`Animacion.listarIds(raiz)` lista los ids).
5. **Las animaciones se muestran siempre**, aunque el sistema pida «reducir movimiento». No agregues `prefers-reduced-motion` que las apague.
6. **Giros 3D sin `backface-visibility`**: cambia la cara a los 90° (iPhone).
7. **Todo texto visible lleva `translate="no"`/`notranslate`**, también dentro de cada Shadow DOM. **Idiomas**: nunca compares `=== 'en'` en código nuevo del panel; usa el registro `IDIOMAS` (agregar un idioma = agregar una entrada; ver `FUNCIONES.md` § 6).
8. **Carga: solo lo indispensable bloquea** el anillo (piezas de la portada, sus tipografías y los datos del invitado con tope). Lo demás, en segundo plano o a pedido.
9. **Una sola lectura del invitado** por visita (`BODA.invitado`): cuenta una «vista» en el panel.
10. **Conserva la estructura y el estilo del código existente**: cambios mínimos y localizados, comentarios en español explicando el *porqué*, sin dependencias nuevas ni frameworks.
11. **Librerías externas solo opcionales y a pedido** (v1.3: libphonenumber-js en `PYD.CDN`): si no cargan, el motor sigue con lo propio. Nada del flujo del invitado depende de una CDN nueva.
12. **`proyectos.tarjeta` guarda campos aditivos de varias pantallas** (`enlaces`, `mesas`…): quien la guarde conserva los que no maneja (lee la tarjeta al día y reemplaza solo lo suyo).
13. **No publiques** `v1_doc/`, `notas.txt` ni `*_originales/` (datos sensibles y copias) Tampoco `v1_doc/_backups/` (datos personales de invitados) ni el `.env` de `respaldo_csv.py` (llave service_role).

## 4. Flujo de trabajo
**Evento nuevo**
1. Elige el evento de referencia más parecido (`FUNCIONES.md` § 1: `ignacioysuly`, `miliyneville`, `moaniyjavier`) y copia su `index.html`; copia `rsvp.html` tal cual.
2. Pon la exportación de Canva (`invitacion.html` o `invitacion_es.html` / `invitacion_en.html`) y su `assets/`.
3. Genera las piezas de la portada con la herramienta del modelo de sobre (o adapta una: todas leen los PNG originales de la portada de Canva y escriben en `assets/`).
4. Ajusta `CONFIG`: `canva`, `anim`, `contador`, `enlaces`, `quitar`, `sobre` (tamaño del lienzo, zona segura, tiempos), textos por idioma, etiquetas `og:` y `miniatura.jpg`.
5. `python v1_doc/_herramientas/optimizar_assets.py <evento>` y después `verificar_rutas.py`.
6. Crea el evento en el panel (el identificador = nombre de la carpeta); si es bilingüe: idioma `es,en`, y links en inglés si hay página `/en/`.

**Cambio en el motor** → compatible hacia atrás · probar con todos los eventos · `verificar_rutas.py` · subir `PYD.VERSION` · `CAMBIOS.md` + `FUNCIONES.md`.

## 5. Cómo probar
- **Servidor local, no `file://`**: desde la raíz del sitio `python -m http.server 8000` y abrir `http://localhost:8000/<evento>/?to=CÓDIGO` (y `&lang=en`). Con `file://` el navegador bloquea la lectura de la exportación de Canva y aparece «Reintentar».
- **Sin Supabase**: las páginas siguen funcionando con datos genéricos; para simular un invitado se pueden interceptar las llamadas `…/rest/v1/rpc/rsvp_obtener` (Playwright `page.route`) y devolver `{ ok, encontrado, invitado, proyecto }`.
- **Celular**: probar al menos 360 × 640 y 390 × 844, con toque real (giros, pellizco, ventanas). Revisar la consola: el motor avisa ids inexistentes, rutas o errores de carga.
- **Vista previa al compartir**: WhatsApp guarda en caché cada URL; para ver cambios usa una URL nueva (p. ej. otro código).

## 6. Al responder al usuario
- Responde en español; los textos visibles de cada evento van en el idioma del evento o del invitado.
- Cuando cambies código, indica **qué archivo y qué bloque** cambiaste, si afecta a otros eventos y si requiere SQL.
- Si algo no se pudo probar (p. ej. un iPhone real o Supabase en vivo), dilo.
