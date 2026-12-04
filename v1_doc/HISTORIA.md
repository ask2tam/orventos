# Historia del proyecto y decisiones de diseño

Este documento cuenta **cómo llegó el sistema a su forma actual y por qué**. No es una lista de cambios (eso es `CAMBIOS.md`, que arranca en v1.1.0) ni un manual (eso es `LEEME.md`); sirve para que alguien nuevo —persona o IA— entienda las razones detrás del código y **no repita problemas que ya se resolvieron**. Lo que el sistema hace hoy está en `FUNCIONES.md`.

---

## 1. Etapas

| Etapa | Qué pasó |
|---|---|
| **3.x** (hasta 3.10) | Un solo evento (`ignacioysuly`) en el que se construyó casi todo: RSVP con tarjeta y QR, panel con categorías y búsqueda tolerante, recepción sin señal, respaldo en Excel, sobre animado, carga rápida, cuenta regresiva propia, crédito. Cada mejora se numeraba 3.4, 3.5… |
| **«Carril v4»** | Para mejorar sin romper lo publicado, convivieron dos motores: el original (congelado) y uno nuevo con fondos avanzados (opacidad, zoom, posición, biblioteca de fondos). El panel aprendió a reconocer qué motor usa cada evento (comprobación retirada en v1.1.1: todos los eventos usan v1). |
| **v1.0.0** | Se unieron los dos motores en una sola carpeta versionada `v1/` (+ `v1_doc/`), las rutas pasaron a deducirse solas (`PYD.BASE`, `PYD.SITIO`, `PYD.RUTAS`), las clases CSS de Canva salieron del código compartido a la configuración de cada evento, y se escribió la documentación para lectores nuevos. |
| **Eventos nuevos sobre v1.0** | `miliyneville` (portada a pantalla completa con paisaje, tarjeta que sube del sobre, tarjetas que giran, todo en inglés) y `moaniyjavier` (bilingüe por invitado, sobre de doble puerta, RSVP y guía en ventanas). Ninguno necesitó tocar el motor: todo fue configuración y código del propio evento. |
| **v1.1.0** (punto de partida actual) | Primer cambio del motor desde v1.0, **compatible hacia atrás**: el idioma de cada invitado (por su Categoría) decide su enlace, RSVP, pases y fecha en el panel. Se consolidó toda la documentación y el historial en este conjunto de archivos. |

Las numeraciones anteriores (3.x, carril v4, 1.0.0) ya no se usan. Quien encuentre una referencia a ellas en un comentario antiguo puede leerla como «etapa anterior a v1.1».

---

## 2. Decisiones y su porqué

### Arquitectura
- **Sitio estático + Supabase.** Sin servidor propio ni compilación: se sube por FTP o Git y funciona. La seguridad está en las reglas (RLS) y funciones SQL, no en ocultar la llave.
- **Un motor versionado para todos los eventos.** Si el motor cambiara para un evento nuevo, cambiaría para los publicados. Por eso `v1/` es estable: los cambios entran solo si son compatibles hacia atrás (v1.x) y los que no, irían a una carpeta nueva (`v2/`). Ver `VERSIONES.md`.
- **Lo propio de un evento va en su `index.html`**, no en el motor. Cada diseño de Canva es distinto (ids, clases, secciones, tiempos del sobre); si algo de un evento obliga a tocar un JS compartido, falta un parámetro.
- **La base de datos no se bifurca.** Configuración nueva = campos aditivos dentro de los JSON existentes (`tarjeta`, `formulario`). Un panel anterior ignora lo que no conoce. Ejemplo: los links en inglés de v1.1 viven en `tarjeta.enlaces`, sin SQL nuevo.

### Canva
- **Shadow DOM para todo lo de Canva y para la portada.** El CSS exportado por Canva es global y agresivo; aislado no rompe la portada ni las ventanas, y viceversa.
- **Los `@font-face` van fuera del Shadow DOM**: Chrome los ignora dentro. Además se agrupan por archivo, porque Canva declara uno por peso y el navegador bajaba el mismo archivo hasta 11 veces.
- **Las clases de Canva cambian en cada exportación** (`ZRRuDw`, `_28USrA`…). Por eso son configuración (`CONFIG.canva`) y no código.
- **Se quita `crossorigin` de las imágenes**: con él, la misma imagen se descargaba dos veces.
- **Los iframes de Canva se reemplazan** (cuenta regresiva de tickcounter, RSVP de terceros invisibles sobre botones): traían marca, publicidad, idioma propio o capturaban los toques.

### Rendimiento
- **Solo lo indispensable bloquea.** La versión 3.8 esperaba 12 MB antes de mostrar el sobre (12 s en 4G). Separar «sobre» de «invitación» lo bajó a 0,4 MB y 2,3 s. Regla vigente: el anillo solo espera lo que se ve primero.
- **Imágenes a la escala en que se ven** y en el formato adecuado (`optimizar_assets.py`). Reducir una PNG puede hacerla más pesada: la herramienta ya no reemplaza en ese caso.
- **Sin sonido en el sobre** y música solo si los novios la piden (peso, autoplay bloqueado y molestias).

### Animación
- **Se anima siempre, aunque el teléfono pida «reducir movimiento».** Muchos iPhone lo traen activado sin que el usuario lo sepa y la invitación se veía «rota» (sin sobre, sin tarjeta). Es una decisión consciente de producto.
- **Giros 3D sin `backface-visibility`**: en iPhone se veía el texto en espejo. La cara se cambia a los 90°.
- **Animaciones con criterio**, no al azar: el bloque, luego su título, luego su texto; cada elemento vuelve a **su opacidad de Canva** (forzarla a 1 tapaba fotos con velos).
- **Los giros con el dedo** necesitan capturar el puntero sin bloquear el desplazamiento; luego hubo que permitir **el zoom con dos dedos** (`pan-y pinch-zoom`) y cancelar el giro con el segundo dedo.

### Idioma
- **Chrome traducía solo una parte** (los textos agregados por código, como DÍAS/HORAS) y la cuenta regresiva salía en español por momentos. Se marca todo con `translate="no"` y `notranslate`, también dentro de cada Shadow DOM.
- **Bilingüe por invitado, no por página separada.** Un evento, una lista, un panel, un RSVP. El idioma de cada invitado se marca en su Categoría (sin columna nueva en la base); el link se adapta solo.
- **La vista previa de WhatsApp no ejecuta JavaScript.** Por eso existe la página mínima `/en/` con sus propias etiquetas `og:`; `?lang=en` cambia la página, pero no la vista previa.

### Datos y operación
- **Excel como respaldo completo** (3 hojas) que se puede restaurar campo por campo: los novios lo entienden y lo guardan.
- **Recepción sin señal** con cola local y «gana el más reciente»: en los salones la señal falla justo el día de la boda.
- **Una sola lectura del invitado** (`BODA.invitado`) en la portada; el RSVP en ventana reutiliza esa conexión para no contar dos vistas.

---

#### v1.3
- **El plano no reemplaza a `invitados.mesa`.** La mesa de cada invitado sigue en su columna (la usan el RSVP, recepción, el Excel y el mensaje `{mesa}`); el plano (forma, posición y orden de asientos) es un campo aditivo de la tarjeta. Así nada de lo anterior cambia y un plano incompleto nunca deja a nadie sin mesa.
- **Una invitación = un bloque de asientos.** En este modelo una pareja suele ser UN registro con 2 pases: sentarla contigua por defecto resuelve «no los separes» sin vínculos extra; dentro de la mesa se puede reordenar asiento por asiento.
- **El video se dibuja, no se filma.** La historia es HTML/SVG animado en un Shadow DOM y los navegadores no graban el DOM (salvo compartir pantalla, que pide permiso y no existe en celulares). Se dibuja una versión en `<canvas>` con las mismas cifras y se graba con `MediaRecorder`.
- **libphonenumber-js como segunda opinión, no como dependencia.** Pesa ~145 kB y vive en una CDN: se carga solo al contrastar o al abrir la Historia (tope 1,5 s). Lo que mostró el contraste (el +1 por código de área) se incorporó a `telefono.js`, que sigue sin dependencias.

## 3. Problemas que ya aparecieron (y su causa)
| Síntoma | Causa | Dónde está resuelto |
|---|---|---|
| «Reintentar» y la invitación no carga | página abierta como `file://`: el navegador bloquea `fetch` de la exportación | probar con servidor local (`LEEME.md` § 12) |
| Contador a veces en español | traducción automática del navegador | `translate="no"` (§ 2 Idioma) |
| Texto en espejo al girar (iPhone) | `backface-visibility` | cambio de cara a 90° |
| Sobre sin animación en algunos iPhone | «reducir movimiento» | se anima siempre |
| Tipografía bajada 11 veces | un `@font-face` por peso al mismo archivo | `unirFuentes` |
| Imágenes descargadas dos veces | `crossorigin` en las `<img>` de Canva | se quita al montar |
| No se podía hacer zoom con dos dedos sobre tarjetas que giran | `touch-action: pan-y` | `pan-y pinch-zoom` + cancelar con el segundo dedo |
| Sobre «vacío» al abrir | faltaba contenido al abrirse | tarjeta del invitado dentro del sobre |
| Link de invitado en inglés con vista previa en español | el link era el principal | idioma por Categoría + link `/en/` (v1.1) |
| Menú de las páginas de Canva desalineado | diseño de Canva | barra propia en la ventana de la guía |
