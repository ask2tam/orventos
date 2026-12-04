// generar-mensaje v3.1 — Redacta el mensaje de WhatsApp con IA (respuesta en streaming) con modelos de respaldo.
// Despliegue: Supabase › Edge Functions › (función existente "generar-mensaje") › Code › pegar › Deploy.
// Secrets (Edge Functions › Secrets):
//   AI_API_KEY     clave de Google AI Studio                                   — obligatorio
//   AI_MODELS      lista en orden de preferencia (se usa el siguiente si uno falla, se satura o tarda)
//                  por defecto: gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3-flash,gemini-2.5-flash-lite,gemini-2.5-flash
//   AI_BASE_URL    por defecto https://generativelanguage.googleapis.com/v1beta/openai/
//   AI_TIMEOUT_MS  espera máxima por modelo hasta que empiece a responder (por defecto 12000)
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Expose-Headers": "x-modelo",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

const SISTEMA = {
  es: `Eres redactor de invitaciones de boda para Parte y Detalles (Perú). Escribe en español neutro y cálido.
Redacta UN solo mensaje de WhatsApp que los novios enviarán a cada invitado junto con el link de su invitación digital.
Reglas obligatorias:
- Usa estos marcadores literales (con llaves), el sistema los reemplaza por cada invitado:
  {nombre} (nombre del invitado, en el saludo), {link} (link personal: inclúyelo UNA vez, solo en su línea), {novios} (firma).
  Opcionales: {tratamiento} (Señor, Familia…, antes de {nombre}), {pases} (p. ej. "2 pases"), {fecha_limite} (solo si se indica que existe).
- No inventes fechas, horas, lugares, nombres ni datos que no te den.
- Pide confirmar asistencia desde el link.
- Formato WhatsApp: *negrita* con asteriscos, emojis con moderación, párrafos cortos, sin títulos ni markdown, sin comillas envolventes.
- Máximo 900 caracteres. Responde solo con el mensaje.`,
  en: `You write wedding invitations for Parte y Detalles. Write in warm, natural English.
Write ONE WhatsApp message the couple will send to each guest together with the link to their digital invitation.
Mandatory rules:
- Use these literal placeholders (with braces), the system replaces them per guest:
  {nombre} (guest name, in the greeting), {link} (personal link: include it ONCE, on its own line), {novios} (signature).
  Optional: {tratamiento} (Mr., Family…, before {nombre}), {pases} (e.g. "2 seats"), {fecha_limite} (only if a deadline exists).
- Do not invent dates, times, places, names or details you were not given.
- Ask them to RSVP through the link.
- WhatsApp format: *bold* with asterisks, few emojis, short paragraphs, no titles or markdown, no wrapping quotes.
- Maximum 900 characters. Reply with the message only.`,
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  const KEY = Deno.env.get("AI_API_KEY");
  if (!KEY) return json({ error: "sin_configurar" }, 500);
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { proyecto, instrucciones = "", tonos = [], base = "", idioma = "es" } = await req.json();
    const { data: mis } = await sb.rpc("mis_proyectos");
    const p = (mis ?? []).find((x: { id: number; rol: string }) => x.id === Number(proyecto) && (x.rol === "admin" || x.rol === "novios"));
    if (!p) return json({ error: "no_autorizado" }, 403);
    const { data: pr } = await sb.from("proyectos").select("nombre, fecha_limite, tarjeta").eq("id", p.id).single();
    const en = idioma === "en", t = pr?.tarjeta ?? {}, ev = t.evento ?? {};
    const datos = [
      `${en ? "Couple" : "Novios"}: ${t.titulo || pr?.nombre}`,
      t.fecha ? `${en ? "Wedding date" : "Fecha de la boda"}: ${t.fecha}` : "",
      t.lugar || ev.lugar ? `${en ? "Place" : "Lugar"}: ${t.lugar || ev.lugar}` : "",
      pr?.fecha_limite ? (en ? "There is an RSVP deadline: use {fecha_limite}." : "Hay fecha límite para confirmar: usa {fecha_limite}.")
                       : (en ? "No RSVP deadline: do not use {fecha_limite}." : "No hay fecha límite: no uses {fecha_limite}."),
    ].filter(Boolean).join("\n");
    const pedido = [
      datos,
      tonos.length ? `${en ? "Tone" : "Tono"}: ${tonos.slice(0, 5).join(", ")}.` : "",
      String(instrucciones).trim() ? `${en ? "Couple's instructions" : "Indicaciones de los novios"}: ${String(instrucciones).slice(0, 800)}` : "",
      String(base).trim() ? `${en ? "Rewrite and improve this message keeping its intent" : "Reescribe y mejora este mensaje manteniendo su intención"}:\n${String(base).slice(0, 1500)}` : "",
    ].filter(Boolean).join("\n\n");

    const modelos = (Deno.env.get("AI_MODELS") ??
      "gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-3.8-flash,gemini-3.6-flash,gemini-3-flash,gemini-2.5-flash-lite,gemini-2.5-flash")
      .split(",").map((s) => s.trim()).filter(Boolean);
    const baseUrl = (Deno.env.get("AI_BASE_URL") ?? "https://generativelanguage.googleapis.com/v1beta/openai/").replace(/\/?$/, "/");
    const espera = Number(Deno.env.get("AI_TIMEOUT_MS") ?? 12000);
    const errores: string[] = [];

    for (const modelo of modelos) {
      // Sin "pensamiento" para que responda rápido: 2.5 admite "none"; los modelos 3.x, "minimal".
      for (const razon of [modelo.includes("2.5") ? "none" : "minimal", ""]) {
        const cuerpo: Record<string, unknown> = {
          model: modelo, stream: true, temperature: 0.9, max_tokens: 800,
          messages: [{ role: "system", content: SISTEMA[en ? "en" : "es"] }, { role: "user", content: pedido }],
        };
        if (razon) cuerpo.reasoning_effort = razon;
        const ctl = new AbortController(), t0 = setTimeout(() => ctl.abort(), espera);
        let r: Response;
        try {
          r = await fetch(baseUrl + "chat/completions", {
            method: "POST", signal: ctl.signal,
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` }, body: JSON.stringify(cuerpo),
          });
        } catch (_e) {
          clearTimeout(t0); errores.push(`${modelo}: sin respuesta en ${espera / 1000}s`); break;
        }
        clearTimeout(t0);
        if (r.ok && r.body) {
          return new Response(r.body, { headers: { ...CORS, "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "x-modelo": modelo } });
        }
        const txt = (await r.text()).slice(0, 300);
        if (r.status === 400 && razon && /reason|think/i.test(txt)) continue;      // reintenta el mismo modelo sin ese parámetro
        if (r.status === 401 || r.status === 403) return json({ error: "clave", detalle: txt }, 502);
        errores.push(`${modelo}: ${r.status}${r.status === 429 ? " (límite alcanzado)" : r.status === 404 ? " (modelo no disponible)" : ""}`);
        break;
      }
    }
    return json({ error: "ia", detalle: errores.join(" · ") }, 502);
  } catch (e) {
    return json({ error: "interno", detalle: String(e) }, 500);
  }
});
