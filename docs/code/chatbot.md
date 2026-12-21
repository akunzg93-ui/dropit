# Chat guiado y onboarding de establecimientos

> Documento de implementación
>
> Estado: En implementación
>
> Última actualización: 20/12/2026

---

# Objetivo

Ofrecer el mismo chat de respuestas precargadas en `dropitt.net` y `app.dropitt.net`, capturar solicitudes de contacto en Wix CRM y permitir que los establecimientos agenden una videollamada de onboarding.

El chat no usa un modelo de IA, no acepta preguntas de texto libre y no guarda transcripciones.

---

# Flujo funcional

1. El chat muestra botones con preguntas y caminos por perfil.
2. Emprendedor: consulta las respuestas y puede ir al registro de la app. Si solicita ayuda, puede dejar sus datos.
3. Establecimiento: puede revisar información, dejar sus datos y avanzar al servicio de onboarding en Wix Bookings.
4. El endpoint crea el contacto en Wix CRM con etiquetas de perfil y origen, cuando esas etiquetas están configuradas.
5. Después de guardar el contacto, el chat muestra el enlace de Wix Bookings.
6. Wix Bookings administra disponibilidad y reservas. Cada miembro del equipo sincroniza su calendario de Google desde Bookings.

La llamada de 30 minutos es para establecimientos. El chat no agenda llamadas para emprendedores en esta versión.

---

# Implementación

- `public/dropit-chat-widget.js`: widget JavaScript independiente, compartido por Wix y Next.js.
- `app/layout.js`: carga el widget en la app con origen `app`.
- `app/api/public/chat-lead/route.ts`: valida la solicitud y crea un contacto mediante Wix Contacts API v4.
- Wix carga el mismo archivo público desde `https://app.dropitt.net/dropit-chat-widget.js`.

El formulario guarda nombre, correo, WhatsApp y, para establecimientos, nombre del negocio. El checkbox autoriza a Dropit a contactar a la persona sobre esa solicitud y enlaza el Aviso de Privacidad. No se captura el historial del chat.

---

# Configuración requerida

Variables del servidor en Vercel:

| Variable | Uso |
|---|---|
| `WIX_API_KEY` | API key privada de Wix con permisos Read Contacts y Manage Contacts |
| `WIX_SITE_ID` | ID del sitio Wix asociado a la API key |
| `WIX_BOOKINGS_URL` | URL pública del servicio de onboarding en Wix Bookings |
| `WIX_CHAT_ESTABLISHMENT_LABEL_KEY` | Clave de etiqueta para leads de establecimientos |
| `WIX_CHAT_VENDOR_LABEL_KEY` | Clave de etiqueta para leads de emprendedores |
| `WIX_CHAT_GENERAL_LABEL_KEY` | Clave de etiqueta para solicitudes generales |
| `WIX_CHAT_LANDING_LABEL_KEY` | Clave de origen para leads de la landing |
| `WIX_CHAT_APP_LABEL_KEY` | Clave de origen para leads de la app |
| `CHAT_ALLOWED_ORIGINS` | Orígenes adicionales permitidos, separados por coma |

Las claves de etiquetas son opcionales para crear el contacto, pero deben existir en Wix antes de configurarlas. El endpoint conserva las etiquetas actuales de Wix sin duplicar contactos: si Wix responde que el contacto ya existe por correo o teléfono, el chat permite continuar a la agenda.

No se colocan credenciales de Wix en el navegador.

---

# Configuración de Wix

1. Crear una API key para el sitio con permiso de administrar contactos.
2. Crear etiquetas de perfil y origen en Contactos y copiar sus claves.
3. Crear el servicio gratuito de onboarding de 30 minutos en Wix Bookings.
4. Asignar al equipo disponible y conectar el Google Calendar personal de cada miembro desde Bookings.
5. Configurar Google Meet para el servicio, si el plan y la configuración de Wix lo permiten.
6. Configurar las variables anteriores en Vercel.
7. Agregar en Wix el código personalizado:

```html
<script src="https://app.dropitt.net/dropit-chat-widget.js" data-source="landing"></script>
```

El widget de la app se carga automáticamente y registra el origen como `app`.

---

# Automatizaciones del CRM

El código crea el contacto y agrega las etiquetas configuradas. Los correos de bienvenida, recordatorios para agendar y avisos internos se configuran en Wix Automations y Bookings. No se envían desde el widget para evitar duplicar mensajes.

El aviso al equipo por chat sin respuesta requiere otra regla de atención humana si se habilita entrada de texto libre en el futuro. En la versión actual no existe texto libre ni hay conversaciones sin respuesta que registrar.

---

# Pendientes de puesta en marcha

- Configurar la API key, el site ID y las claves de etiquetas en Vercel.
- Configurar y publicar Wix Bookings, conectar calendarios y confirmar la URL del servicio.
- Probar desde los dos dominios que el contacto aparezca en Wix y que la agenda muestre la disponibilidad correcta.
- Confirmar con Dropit los textos de precios, cobertura, tamaños y restricciones antes de publicar el widget.

