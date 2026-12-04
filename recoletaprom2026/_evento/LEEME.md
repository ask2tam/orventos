# recoletaprom2026 · PROM Recoleta 2026 (motor v1.3.5)

Sábado 5 de diciembre de 2026 · 8:00 p. m. · Fundo Antonieta, Pachacamac. **El RSVP y la elección de mesa cierran el sábado 5 a las 7:00 p. m.** (1 h antes).

`_evento/` **no se sube al hosting** (como `v1_doc/`). La carpeta del evento debe llamarse `recoletaprom2026` en el hosting (el evento se toma del
nombre de la carpeta). Si va en otra ruta (p. ej. `/prom-recoleta/`), agrega en el `<head>` de `index.html` y `rsvp.html`:
`<script>window.BODA_PROYECTO = 'recoletaprom2026';</script>` antes de `pyd-config.js`.

## Qué hay
| Archivo | Para qué |
|---|---|
| `index.html` | Portada (ticket de 2 cuerpos, reconstruido en HTML/CSS, responsivo) + invitación de Canva (Shadow DOM) + RSVP con «Elige tu mesa» |
| `invitacion.html` | Export de Canva tal cual. `index.html` lo lee y corrige al vuelo: quita «Dale Play», pone la bola girando, el fondo liviano y la cuenta regresiva propia |
| `rsvp.html` | Destino del QR (plantilla del motor) |
| `assets/bola.mp4` | La bola de la cabecera (el original traía el alfa «empaquetado» arriba: 14 MB → 0,85 MB, ya combinado) |
| `assets/fondo.mp4` · `fondo_poster.jpg` | Fondo de bolas (540 px, 0,3 MB) y su primer cuadro (se ve al instante) |
| `assets/ticket_arriba.png` · `ticket_abajo.png` | Las dos mitades del ticket original, cortadas en la perforación |
| `assets/musica.mp3` | **Falta.** Cuando la pongas, suena al rasgarse el ticket y aparece el botón ♪. Sin ella no se muestra nada (no rompe) |
| `_evento/alumnos_recoletaprom2026.xlsx` | 119 alumnos para Panel › Importar (hoja «Invitados»). «Control» compara con la lista del colegio |
| `_evento/evento.json` | Configuración del panel (fechas, textos, preguntas, colores, plano) — la única fuente |
| `_evento/configurar_evento.sql` | Lo mismo por SQL Editor (crea/actualiza sin tocar alumnos) |
| `_evento/simulador.html` | Botones: configurar, cargar alumnos, simular respuestas/elección de sitios/llegadas, respaldo / restaurar, resetear y borrar el evento |
| `_evento/generar.py` | Regenera el SQL y el simulador si cambias `evento.json` o el Excel |
| `_evento/fuentes/` | Lo que llegó: listas en Word, plano en PDF y la portada de Canva original |

## Puesta en marcha
1. Supabase › SQL Editor: `v1_doc/_supabase/01_esquema.sql` (v1.3.4) completo.
2. `_evento/simulador.html` › Iniciar sesión (admin) › **Aplicar configuración** › **Cargar los 119 alumnos** (o: `configurar_evento.sql` + Panel › Importar el Excel).
3. Prueba lo que quieras (sección 2 y 3) y antes de enviar los links: **Reset › Borrar respuestas, sitios e ingresos**.
4. Panel › Accesos: crea el acceso del comité (rol «novios»: ve todo, mueve sitios en el Gestor de Mesas) y el de recepción (staff).

## Configuración aplicada (evento.json)
- Pregunta: **«¿Vas a la mejor fiesta del año?»** · «¡Sí, ahí estaré! 🪩» / «No podré ir 😢» · mensaje: «Déjale un mensaje a la Promo».
- Preguntas: 🚌 bus desde Lima (obligatoria: ida y vuelta / solo ida / solo vuelta / no) · 🎧 canciones para el DJ · alergias.
- 1 pase por alumno; máximo 2. **Pareja de fuera de la promo:** súbele a 2 pases en su ficha → confirma 2, escribe el nombre de su pareja y separa 2 sitios juntos.
- Sin registros nuevos (solo los de la lista). Crédito discreto. Reporte diario a los 4 correos de notas.txt.
- Plano: 13 mesas redondas de 10 (130 sitios para 119 alumnos), pista, DJ, barra, mesa de dulces, BBQ, entrada, cabina de fotos y **salitas lounge = comodín**
  (quien llega sin sitio). Se dejó fuera lo que no ayuda a ubicarse (seguridad, baños, buses, cocina, zona de juegos…).

## Elige tu mesa (cómo lo vive el alumno)
Confirma → se abre el plano → toca una mesa (ve quién ya está: nombre y primer apellido) → toca sus sitios libres → «Separar aquí».
Gana quien llega primero (si dos piden la misma silla a la vez, el segundo recibe «alguien acaba de separar ese sitio»). Puede cambiarse o soltar
mientras esté abierto; si responde «no», su sitio se libera solo. El comité y el admin mueven a cualquiera en el Gestor de Mesas y ubican a quienes no eligieron.

Nombres en el plano: «Nombre + primer apellido». Con apellido compuesto sin partícula sale el segundo: Alejandro **Alvarez** (Vargas Alvarez Calderón) y Daniela **Alvarado** (Vento Alvarado Ortiz).
