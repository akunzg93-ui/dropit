# Roadmap de Dropit

## Estado

### ✅ Implementado

- Registro de usuarios
- Gestión de establecimientos
- Flujo completo del pedido
- Coins
- Stripe
- Tracking
- Correos
- QR
- Administración básica

---

### 🚧 En desarrollo

- Documentación oficial
- Mejoras administrativas

---

### 📋 Pendiente

## Operación

- Cancelaciones
- Expiraciones
- Devoluciones
- Entrega manual
- Promociones administrables

## Producto

- App móvil
- Notificaciones Push
- Evaluaciones
- Programa de referidos

## Infraestructura

- Arquitectura objetivo
- Refactor por capas
- Observabilidad
- Métricas

## IA

- Recomendación de establecimientos
- Predicción de capacidad
- Detección de anomalías

### Actualización

- ✅ Cancelación automática por falta de entrega (24 horas) implementada y validada de extremo a extremo.

## Mobile — actualización 01/12/2026

- **Mobile V1 — Vendedor:** adaptación visual aprobada, commit `da533f9` enviado a GitHub.
- **Mobile V2 — Establecimiento y Mobile V3 — Cliente/autenticación:** homologación visual local aprobada; build Next.js 16.1.6, TypeScript y 92/92 páginas correctos. Commit/push completados según confirmación del usuario; despliegue Vercel iniciado, sin confirmación de resultado final.
- **Mobile V4 — Administración (cierre parcial):** layout y dashboard homologados y aprobados visualmente; build Next.js 16.1.6, TypeScript y 92/92 páginas correctos. Commit/push de este bloque pendientes al actualizar este documento. Usuarios, establecimientos (listado, alta y detalle), Coins, retiros, devoluciones y protección se posponen para rediseño funcional y visual integral.
- **Siguiente bloque: auditoría de arquitectura Capacitor / Android.** Evaluar alternativas compatibles con App Router, APIs dinámicas, sesión, OAuth/deep links, Stripe y políticas de tiendas, QR, mapas, archivos, navegación y coexistencia web/PWA antes de instalar dependencias o elegir arquitectura. Después implementar, compilar, probar en dispositivo y preparar Google Play; iOS posteriormente. No implementado.
- **Administración — fase posterior:** rediseño integral de módulos pendientes; revisar enlace `/logout` y cierre de sesión, header redundante en móvil, acceso inexistente `/admin/mapa`, tarjeta Devoluciones sin enlace y ausencia de acceso a Protección desde Gestión. Conciliar diferencia observada de $6.30 MXN entre bruto menos cargo Dropit y neto de establecimientos; origen no confirmado, revisar retenciones y demás conceptos V2 antes de cambiar cálculos o textos.

### QA funcional y Go Live Audit pendientes

- Probar flujos completos de vendedor, cliente y establecimiento en dispositivos, regresión de escritorio y componentes compartidos (LoginCard, FlowGuideModal, perfiles fiscales y CountdownTimer).
- Cámara QR y portapapeles en contexto seguro HTTPS; recepción, entrega/devolución, aprobación y modales reales. Revisar mapa de edición de establecimiento, acceso móvil a RoleSwitcher y destino de Volver en aprobación.
- Registro, correo de verificación, OAuth, recuperación real de contraseña y cierre de sesión; revisar espera prolongada de updateUser y fallos de signOut. Validar PWA instalada y áreas seguras.
- Facturación: carga XML/PDF, validación, perfiles fiscales, descarga CFDI/liquidación, retiros y datos bancarios. Conservar pendientes de producción de Billing.
- Protección Dropit, Stripe móvil, detalle/drawer de pedidos, etiqueta con URL local, indicador/reset de predeterminados y compatibilidad de crypto.randomUUID en HTTP local.
- Cliente: confirmar selección y comportamiento de marcadores, revisar validación automática del folio (umbral actual >=10 frente a formato de 11 caracteres), evaluación doble parcialmente registrada si falla segunda solicitud y texto de tracking «tiempo real» (consulta al cargar, sin suscripción/polling). No se corrigen en este bloque.
- Advertencias de build: múltiples lockfiles y Browserslist desactualizado, no bloqueantes.

### Escalabilidad de establecimientos — después de Google Play

Diagnóstico inicial realizado; sin cambios en Supabase. Seleccionar columnas necesarias, filtrar capacidad en servidor, cargar horarios bajo demanda con caché temporal, revisar `StarsPromedio` y posibles consultas por tarjeta, paginación real y consultas geográficas. Confirmar límite de filas de Supabase (riesgo de truncamiento), revisar planes de ejecución e índices y medir con miles de establecimientos. No se ha aprobado PostGIS ni un nuevo RPC.

### Auditoría de formato de código — después de Google Play y escalabilidad

Revisar herramientas/configuración existentes antes de homologar formato. Separar cambios mecánicos de cambios funcionales; no refactorizar código estable ni imponer una configuración nueva sin revisión.

---

## Autenticación — actualización 20/12/2026

- QA funcional: registro por correo, confirmación obligatoria, plantillas institucionales, vinculación email → Google y recuperación con ambos accesos probados según usuario.
- QA: reenvío reportado funcional; Secure password change habilitado y recuperación posterior validada; rechazo de tokens ausentes, inválidos y reutilizados, tipos no permitidos y cambio sin sesión reportados correctos. Limpieza de logs y helper administrativo completada. Build 91/91 correcto.
- Siguiente commit: protección del acceso directo a `/update-password` y mensajes visuales para enlaces inválidos o vencidos.
- Otros pendientes: prueba específica de token vencido, sesión antigua (>24 h), Google-first, alta OAuth nueva tras cambios, integridad posterior a reset, sesiones obsoletas, móvil/PWA y configuración/despliegue de Producción. No eliminar `password_resets` sin auditoría. Auditoría de autorización de APIs operativas y financieras pendiente.
- Mantener mínimo de seis caracteres y sin nuevos requisitos de composición en esta etapa. No constituye auditoría integral de seguridad.
