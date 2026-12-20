# Sistema de Correos

> Documento Oficial
>
> Versión: 1.1
>
> Estado: Activo
>
> Última actualización: 20/12/2026

---

# Objetivo

Centralizar el envío de correos electrónicos automáticos de Dropit.

Las notificaciones operativas utilizan `lib/email.ts`; los correos de autenticación utilizan Supabase Auth con SMTP de Resend. Ambos comparten proveedor e identidad visual.

---

# Proveedor

Proveedor oficial:

- Resend

Remitente:

```
Dropit <no-reply@drop-itt.com>
```

---

# Servicio

Ubicación:

```
lib/email.ts
```

Responsabilidad:

- Crear el cliente de Resend.
- Enviar correos HTML.
- Centralizar el envío de emails.

---

# Variables de entorno

```
RESEND_API_KEY
```

---

# Plantillas

Actualmente existen las siguientes plantillas:

| Plantilla | Responsabilidad |
|-----------|-----------------|
| pedidoCreado | Confirmación inicial del pedido |
| puntoEntregaConfirmado | Confirmación del punto de entrega seleccionado |
| rechazoEstablecimiento | Notificación de rechazo del establecimiento |

---

# Principios

Todo correo deberá:

- utilizar una plantilla;
- enviarse desde `lib/email.ts` si es operativo, o desde Supabase Auth si es de autenticación;
- contener únicamente información necesaria;
- mantener la identidad visual de Dropit.

No deberán construirse correos HTML directamente dentro de las API Routes.

---

# Flujo

API Route

↓

Plantilla

↓

lib/email.ts

↓

Resend

↓

Destinatario

---

# Evolución

Las nuevas notificaciones deberán implementarse creando primero una plantilla y posteriormente integrándola al servicio de envío.

---

# Correos de autenticación — QA

Configuración externa al repositorio: Authentication → Emails en Supabase QA; Custom SMTP habilitado, host `smtp.resend.com`, puerto 587, usuario `resend`, remitente Dropit indicado arriba. No almacenar credenciales en documentación.

| Plantilla | Asunto | Enlace |
|---|---|---|
| Confirm sign up | Confirma tu cuenta de Dropit | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email` |
| Reset password | Restablece tu contraseña de Dropit | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery` |

HTML independiente homologado con `lib/emailTemplates/baseEmailTemplate.ts`: tarjeta blanca de 560 px, fondo #f4f6f8, encabezado degradado #2563eb a #1e40af, logo `https://app.dropitt.net/brand/logo-dropit2.png?v=2`, botón azul, aviso de seguridad y pie institucional. No existe sincronización automática con la plantilla TypeScript. Confirmación visual en Gmail desktop y recuperación reportada funcional; falta revisión móvil y replicación controlada en Producción. No se cambia el envío operativo ni fiscal.

Reenvío de confirmación reportado funcional en QA; no se inspeccionó su implementación. Notificaciones de seguridad (cambio de contraseña/correo o identidad) permanecen pendientes de evaluación.
