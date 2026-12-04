# Plantillas de correo (Supabase › Authentication › Emails › Templates)

Un solo proyecto de Supabase sirve a todos los eventos, así que estas plantillas son genéricas (marca Parte y Detalles).
`{{ .ConfirmationURL }}` es el enlace y `{{ .Token }}` el código de 6 dígitos (sirve si un filtro de correo corporativo "consume" el enlace).

## Reset Password
**Asunto:** Restablece tu contraseña · Parte y Detalles

```html
<div style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#2b2622">
  <p style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#b08d57;margin:0">Parte y Detalles</p>
  <h2 style="font-family:Georgia,serif;font-weight:400;margin:6px 0 16px">Restablecer contraseña</h2>
  <p>Recibimos una solicitud para cambiar tu contraseña del panel de invitados. Pulsa el botón para crear una nueva:</p>
  <p style="text-align:center;margin:24px 0">
    <a href="{{ .ConfirmationURL }}" style="background:#b9966f;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:600">Crear nueva contraseña</a></p>
  <p>¿El enlace no funciona? En el panel elige “¿Olvidaste tu contraseña?” y escribe este código:</p>
  <p style="font-size:26px;letter-spacing:8px;font-weight:700;text-align:center;margin:12px 0">{{ .Token }}</p>
  <p style="font-size:12px;color:#9a8f85">El enlace y el código vencen en 1 hora y sirven una sola vez. Si no lo pediste, ignora este correo.</p>
</div>
```

## Magic Link
**Asunto:** Tu enlace de acceso · Parte y Detalles

```html
<div style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#2b2622">
  <p style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#b08d57;margin:0">Parte y Detalles</p>
  <h2 style="font-family:Georgia,serif;font-weight:400;margin:6px 0 16px">Ingresa al panel de invitados</h2>
  <p style="text-align:center;margin:24px 0">
    <a href="{{ .ConfirmationURL }}" style="background:#b9966f;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:600">Ingresar</a></p>
  <p style="font-size:12px;color:#9a8f85">Ábrelo en el mismo dispositivo donde lo pediste. Vence en 1 hora y sirve una sola vez.</p>
</div>
```

## Confirm signup (solo si "Confirm email" está activado)
**Asunto:** Confirma tu cuenta · Parte y Detalles

```html
<div style="font-family:Helvetica,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#2b2622">
  <p style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#b08d57;margin:0">Parte y Detalles</p>
  <h2 style="font-family:Georgia,serif;font-weight:400;margin:6px 0 16px">Confirma tu cuenta</h2>
  <p>Creaste una cuenta para el panel de invitados. Pulsa el botón para confirmarla:</p>
  <p style="text-align:center;margin:24px 0">
    <a href="{{ .ConfirmationURL }}" style="background:#b9966f;color:#fff;text-decoration:none;padding:12px 26px;border-radius:999px;font-weight:600">Confirmar cuenta</a></p>
  <p style="font-size:12px;color:#9a8f85">Si no fuiste tú, ignora este correo.</p>
</div>
```
