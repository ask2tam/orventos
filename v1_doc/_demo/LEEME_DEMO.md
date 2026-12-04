# Demo «Joseph & Mary» · evento de demostración (v1.3.3)

Evento **ficticio** para mostrar el sistema con datos que se comportan como los reales: **120 invitaciones y 250 pases**, RSVP abierto 3 meses
(15/08 → 31/10/2026), boda el sábado 14/11/2026 en Cieneguilla y recepción con ingresos registrados. Joseph es de Miami y Mary de Lima:
el evento es bilingüe (17 invitaciones con la categoría «Inglés» y teléfonos +1).

> Nombres, mensajes y teléfonos son inventados. Los +1 usan la central 555-01xx (reservada para ficción en EE. UU.); los +51 son aleatorios
> y podrían coincidir con uno real: **no envíes WhatsApp desde la demo**.

## Cómo cargarlo

| Opción | Qué trae | Pasos |
|---|---|---|
| **A · SQL (recomendada)** | evento + configuración (formulario, tarjeta, fecha) + invitados + **historial** + **plano de mesas** | Supabase › SQL Editor › pegar `salida/josephymary_demo.sql` › Run. Es repetible (borra y recrea solo `josephymary`). |
| B · Excel | invitados con respuestas, vistas, mensajes, mesas e ingresos (sin historial ni plano) | Panel › Nuevo evento con identificador `josephymary`, idioma Bilingüe › Importar `salida/invitados_josephymary_respaldo_demo.xlsx` › Restaurar. |

Para regenerar (otros datos con la misma lógica): `python v1_doc/_demo/generar_demo_josephymary.py` (cambia la semilla `R` para otra variante).

**Qué se simuló y de dónde salió cada comportamiento** (respaldos reales de nov-2026): envíos de WhatsApp por oleadas (familia, amigos, trabajo);
primera apertura con mediana ≈ 1 h; la mitad responde en la misma visita y el resto días después, con picos a las 9–10 h y 20–22 h;
recordatorio el 20/10 a los pendientes; ~19 % registrado por los novios desde el panel; ~6 % confirma menos pases; 4 cambian de opinión (sí ↔ no);
6 se registran solos desde la invitación; ~47 % de los que confirmaron por su cuenta deja mensaje y los novios contestan ~39 %; repunte de aperturas la semana de la boda
(dirección y hora); la mamá de la novia abrió la invitación más de 30 veces; 21 mesas con el orden de los asientos y espacios (pista, DJ, barra, lounge comodín); ingresos entre 19:00 y 22:10 con pico
cerca de las 19:50 (la mesa principal llega antes).

## Guion de demostración (≈ 5 minutos)

1. **El problema** (30 s) · «Organizar 120 invitaciones con Excel y WhatsApp sueltos es un caos: nadie sabe quién abrió, quién respondió ni dónde se sienta».
2. **La invitación y el RSVP** (45 s) · mostrar una invitación real (sobre que se abre) y el RSVP: confirma, elige menú, deja un mensaje, recibe su tarjeta con QR.
3. **El panel** (1 min) · indicadores (95 invitaciones confirmaron · 184 personas, 93 % de respuesta), filtros «Indecisos», «Cambiaron su respuesta», «Mensajes sin contestar»,
   la búsqueda tolerante («robert karter» encuentra a «Mr. & Mrs. Robert Carter»), WhatsApp por idioma (los invitados en inglés reciben su link en inglés).
4. **✨ Historia** (1 min 30 s) · tocar ✨ con 🔊: «Todo empezó el 15 de agosto», el embudo, «¡Dijeron que sí!» con confeti, el pico de respuestas
   tras el primer envío y tras el recordatorio, la hora favorita, «De dónde llegan» (Perú y EE. UU.), la nube de palabras en corazón, los mensajes,
   **«Así fue la llegada»** (173 personas, la hora punta) y el resumen. Luego 🎬: el mismo relato como **video para compartir** en WhatsApp/Instagram.
5. **Gestor de Mesas** (1 min) · el plano con 21 mesas y los espacios del salón (arrastra sobre el plano para elegir varias y moverlas juntas); buscar a alguien y verlo brillar en su asiento; arrastrar una pareja a otra mesa (se mueve junta),
   intercambiar dos asientos, «Sugerir», imprimir el plano y la lista por mesa para el salón.
6. **El día de la boda** (30 s) · recepción en el celular: escanear el QR o buscar «¿dónde se sienta…?» (mesa y asiento, ✓ si ya llegó);
   funciona sin señal. En el panel, la Historia muestra la lámina **«El gran día, en vivo»** que se actualiza sola mientras llegan.

**Frase de cierre**: «Los novios dejan de perseguir respuestas y se quedan con la historia de su evento».

## Simulador con botones (v1.3.3 · reemplaza a `simular.mjs`)

Abre **`simulador_josephymary.html`** con doble clic (no necesita Node ni archivos al lado: trae los datos de la demo y la URL/llave de
`pyd-config.js`). Tiene 3 bloques:

| Bloque | Botones | Qué ves |
|---|---|---|
| **1 · Preparar la escena** (sesión de admin) | 🎬 «Llegan las confirmaciones» (evento vacío + lista inicial, RSVP abierto 30 días) · 🎬 «El gran día» (todo respondido, plano con pista, DJ, barra y lounge comodín, sin ingresos, boda en 1 h) · 📦 Demo completa (sin historial) · 🗑 Borrar | Reemplaza a `josephymary_video1_evento.sql` + importar el Excel, y a `josephymary_video2_dia.sql`. |
| **2 · RSVP en vivo** (sin sesión, como invitado) | ▶ Pico (cantidad y segundos con deslizadores, ⏸ pausa, ⏹ detener) · 👀 Abre la invitación · 🎉 Confirma con mensaje · ✅ Confirma · 💛 No podrá · 🔄 Cambia de opinión · 🙋 Se registra solo | Panel (Realtime): aperturas, sí/no, menús y mensajes llegando. |
| **3 · El gran día** (sesión admin o staff) | ▶ Llegadas (ritmo real comprimido) · 🚪 Llega el siguiente · 👑 Mesa principal · 💔 Avisa que no vendrá (conserva su lugar: borde rojo) · 😮 …pero llega igual (✓ con borde rojo) · 🛋 Llega alguien sin mesa (→ lounge comodín) · ↺ Reiniciar ingresos | Recepción › 📺 pantalla en vivo y Panel › ✨ Historia «en vivo». |

Cada acción queda en el registro de la derecha con la hora. Para repetir una toma: «Preparar la escena» otra vez (o «Reiniciar ingresos»).
**Úsalo solo con el evento de demostración.** Para la Historia con su línea de tiempo real (3 meses de RSVP) carga `salida/josephymary_demo.sql`:
el historial no se puede insertar desde el navegador (lo escriben los disparadores con la hora actual).

**Video 1 · «Llegan las confirmaciones» (≈ 1 min)**: 🎬 escena 1 → abre el panel → ▶ Pico (45 respuestas en 60 s) y graba.
**Video 2 · «El gran día» (≈ 1–2 min)**: 🎬 escena 2 → recepción › 📺 (pantalla completa) → ▶ Llegadas (90 s) y graba; intercala 💔 / 😮 / 🛋 para mostrar el borde rojo y el comodín.

## Archivos

| Archivo | Para qué |
|---|---|
| `generar_demo_josephymary.py` | el generador (parámetros documentados al inicio) |
| `salida/josephymary_demo.sql` | carga completa en Supabase |
| `salida/invitados_josephymary_respaldo_demo.xlsx` | respaldo en el formato del panel (Restaurar) |
| `salida/historial_josephymary_demo.csv` | el historial de cambios (344 filas) |
| `simulador_josephymary.html` | simulador con botones (lo genera el script; `simulador_plantilla.html` es su plantilla) |
| `salida/josephymary_demo.json` | todo junto, para probar `historia.js` / `mesas.js` sin Supabase (`contrastar_telefonos.html` también lo lee) |

`v1_doc/` no se sube al hosting.
