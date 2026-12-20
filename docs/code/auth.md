# Módulo Autenticación

> Documento Oficial
>
> Versión: 1.3
>
> Estado: En construcción
>
> Última actualización: 20/12/2026

---

# Objetivo

Centralizar autenticación, sesión, asignación segura del rol de alta y finalización del registro OAuth mediante Supabase Auth.

El usuario no selecciona libremente su rol después de autenticarse. El rol proviene del flujo de alta iniciado.

---

# Registro por correo

Los registros específicos de vendedor y establecimiento envían metadata explícita con el rol de origen y, después de validar el checkbox obligatorio, las versiones legales aceptadas.

`handle_new_user_dynamic()` crea `profiles` y sólo copia roles públicos permitidos (`vendor`, `establishment`, `buyer`). `admin` nunca puede asignarse desde metadata del cliente. Si `acepta_terminos = true`, el trigger registra en `aceptaciones_legales` las versiones de Términos y Privacidad.

Versión vigente en QA: `2026-09`.

Desde el 20/12/2026, `app/vendedor/register/page.jsx` y `app/establecimiento/register/page.jsx` utilizan exclusivamente `supabase.auth.signUp` con correo, contraseña y metadata legal. Se eliminan las llamadas al endpoint propio de verificación y los cierres de sesión dentro del registro. QA tiene **Confirm email** habilitado; antes de confirmar no se permite iniciar sesión con contraseña. El registro dirige a `/verificar`, que informa al usuario y permite volver al login; no verifica el token por sí mismo ni implementa reenvío.

Supabase envía la plantilla Confirm sign up mediante SMTP de Resend. El enlace usa `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=email`. Se elimina `app/api/orders/auth/send-verification/route.ts`, que generaba un magic link administrativo. No se usa magic link como sustituto de confirmación de alta.

---

# Google OAuth

Los accesos de `/login` y `/vendedor/login` conservan el contexto de alta en el `redirectTo`:

- establecimiento → `/auth/callback?role=establishment`
- emprendedor → `/auth/callback?role=vendor`

El parámetro sólo se admite para esos dos valores y no sustituye un rol ya existente.

Un usuario OAuth nuevo se crea inicialmente sin rol y sin aceptación legal. Autenticarse con Google no equivale a aceptar Términos o Aviso de Privacidad.

---

# Ruta: /auth/callback

## Responsabilidad

1. Recibe `code` y, cuando aplica, el contexto `role`.
2. Intercambia el código por sesión (`exchangeCodeForSession`).
3. Persiste cookies.
4. Valida el contexto a `vendor` o `establishment`.
5. Redirige a `/post-login?role=...` o `/post-login`.
6. En error redirige a `/login?error=auth_callback`.

No asigna roles ni registra aceptación legal.

---

# Ruta: /completar-registro

Pantalla exclusiva para finalizar un alta OAuth nueva con `profiles.role = NULL`.

- Sólo admite `role=vendor` o `role=establishment`.
- Exige checkbox explícito de Términos y Aviso de Privacidad.
- Llama a `completar_registro_oauth` con versiones `2026-09`.
- La RPC asigna rol y registra aceptación legal atómicamente.
- Si la cuenta ya tiene rol, la pantalla no permite cambiarlo y regresa a `/post-login`.

---

# Ruta: /post-login

Actúa como router según el rol ya existente.

- `vendor` → `/vendedor/dashboard`.
- `buyer` → `/comprador`.
- `admin` → `/admin`.
- `establishment` → resuelve su estado de onboarding.
- perfil sin rol + contexto OAuth válido → `/completar-registro?role=...`.
- perfil sin rol sin origen válido o rol desconocido → cierra sesión y regresa a `/login`.

Para establecimiento:

- sin ubicaciones registradas → `/establecimiento`;
- con al menos una ubicación registrada → `/establecimiento/estado`.

La configuración fiscal no controla el acceso al panel desde `/post-login`.

El onboarding fiscal se administra como una configuración independiente del establecimiento. Su omisión no provoca que `/post-login` fuerce nuevamente esa pantalla.

Esta decisión de navegación no define por sí misma las reglas de activación operativa, facturación, retenciones o retiros, que se mantienen sujetas al modelo fiscal correspondiente.

La antigua ruta `/seleccionar-rol` fue eliminada: ningún usuario autenticado puede autoasignarse libremente `vendor`, `establishment` o `buyer`.

---

# Ruta: /auth/confirm

Procesa `token_hash` y `type` mediante `verifyOtp()` y persiste las cookies de sesión. `recovery` redirige a `/update-password`; otros casos continúan hacia `/post-login`. Actualmente no hay lista explícita de tipos admitidos; token ausente o inválido redirige a `/reset-password` con parámetro `error`. Ver pendientes de seguridad.

# Recuperación de contraseña

`/reset-password` llama a `resetPasswordForEmail(email, { redirectTo: origin + "/auth/confirm" })`. La plantilla Reset password usa `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&amp;type=recovery`. Tras verificar el token, `/update-password` exige contraseña de al menos seis caracteres y confirmación coincidente, espera `updateUser({ password })`, informa éxito sólo sin error, cierra sesión y dirige a `/login` tras 1200 ms. No se usa la tabla `password_resets` en este flujo; no se elimina sin auditar dependencias.

---

# Rutas principales

| Ruta | Función |
|---|---|
| `/login` | Login de establecimiento / entrada Google de establecimiento |
| `/vendedor/login` | Login de emprendedor / entrada Google de emprendedor |
| `/completar-registro` | Aceptación legal y asignación atómica de rol para OAuth nuevo |
| `/post-login` | Router por rol y estado de onboarding |
| `/auth/callback` | Callback OAuth |
| `/auth/confirm` | Confirmación y recuperación |
| `/reset-password` | Solicitar recuperación |
| `/update-password` | Definir nueva contraseña |

---

# Validación QA

Se validaron altas por correo y Google OAuth para vendedor y establecimiento. En OAuth se comprobó el estado intermedio `role = NULL` sin aceptación legal y, tras el checkbox, la creación de `role` y aceptación `2026-09` antes de continuar al destino correspondiente.

## Mobile V3 — 01/12/2026

- LoginCard compartido: versión híbrida aprobada, conserva selector de roles y diseño promocional desktop, campos de 16 px en móvil y controles de visibilidad de 48 px. No se cambian OAuth ni redirecciones.
- Registro vendedor/establecimiento, completar registro, reset-password y verificar correo adaptados; se mantienen checkbox obligatorio y versiones legales. Eliminada ruta histórica `/comprador/register`, sin referencias en app/components/lib; no cambia la asignación de roles.
- `/post-login` revisado sin cambios: sigue siendo router por rol, no selector de perfil. Comprueba usuario y correo confirmado, espera hidratación y reintenta consulta de perfil. No se elimina.
- `/update-password`: se elimina getSession usado sólo para imprimir sesión y el `Promise.race` que declaraba éxito tras ocho segundos. Se espera `supabase.auth.updateUser({ password })` y se confirma únicamente si no devuelve error. Guard de envío `loading || mensaje` y botón deshabilitado tras éxito; se conserva cierre de sesión y redirección a login tras 1200 ms.
- Riesgos pendientes: espera prolongada sin timeout propio, fallo de signOut durante redirección diferida y QA real de recuperación, correo, OAuth y registro. El build correcto no verifica esos flujos.

---

# QA — 20/12/2026

- Alta por correo de vendedor y establecimiento, confirmación nativa y navegación posterior probadas. En vendedor se comprobó bloqueo antes de confirmar y acceso posterior con contraseña. En establecimiento se observó confirmación y sesión; no consta prueba separada de login con contraseña tras cerrar sesión.
- Cuenta de vendedor creada con correo y luego vinculada mediante Google: una fila de `auth.users`, dos identidades (`email`, `google`) con el mismo UUID, rol `vendor`, contraseña almacenada y una aceptación legal. Acceso alternando ambos métodos confirmado por el usuario.
- Recuperación completa y pruebas posteriores (contraseña anterior rechazada, nueva aceptada y acceso Google) confirmadas por el usuario. Falta repetir consulta de integridad posterior al cambio de contraseña.
- Build local correcto tras eliminar `.next` por referencias generadas a la ruta eliminada. No consta commit/push de este bloque ni despliegue a Producción.
- Reenvío reportado funcional; mecanismo no inspeccionado. Secure password change activado en QA y recuperación posterior probada. Se conserva mínimo de seis caracteres.
- `/auth/confirm` sólo admite `email` y `recovery`. Tipo no permitido: `/login?error=invalid_type`; token ausente o inválido: `/verificar` o `/reset-password` con `error=missing_token` o `error=invalid_token`. Pruebas acordadas de token ausente, inválido, reutilizado, tipo no permitido y cambio sin sesión reportadas correctas.
- Logs temporales retirados; callback, confirm y post-login registran únicamente códigos de error. Diff de post-login sin espacios confirma que no cambia la redirección por rol. Build final Next.js 16.1.6 y TypeScript correcto, 91/91 páginas.
- Siguiente commit: protección de acceso directo a `/update-password` y mensajes visuales para enlaces inválidos/vencidos. Supabase permite cambio de contraseña propia con sesión normal reciente; no confundir protección visual con autorización.
- Otros pendientes: Google-first → contraseña, alta OAuth nueva tras cambios, prueba específica de expiración y sesión >24 h, integridad posterior a reset, sesión obsoleta, móvil/PWA y Producción. Ver `../11-SEGURIDAD.md` y ADR-023.
