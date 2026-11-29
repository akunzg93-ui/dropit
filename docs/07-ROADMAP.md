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

## Mobile — actualización 29/11/2026

- **Mobile V1 — Vendedor:** adaptación visual de navegación, Dashboard, Mis pedidos, Crear pedido y Coins aprobada; compilación local correcta. No equivale a una app nativa publicada ni a QA funcional completo.
- **Siguiente sesión: Mobile V2 — Establecimiento.** Adaptar su panel y flujos operativos, reutilizando la navegación compartida.
- **Después: Capacitor / Android.** Evaluar integración con Next.js App Router y APIs dinámicas, autenticación (incluido Google OAuth), Stripe y navegación; definir arquitectura antes de instalar Capacitor. Compilar, probar en dispositivo y preparar publicación en Google Play. No implementado.
- **QA pendiente:** Protección Dropit, login/registro y perfil si aplica, detalle de pedidos, Stripe móvil, OAuth, PWA instalada y regresión de escritorio. Revisar descarga de etiqueta con URL local y los estados/indicador de predeterminados.

### Escalabilidad de establecimientos — aplazada por decisión de producto

Diagnóstico inicial realizado; sin cambios en Supabase. Retomar después de la adaptación móvil: seleccionar columnas necesarias, filtrar capacidad en servidor, cargar horarios bajo demanda con caché temporal, revisar `StarsPromedio` y posibles consultas por tarjeta, paginación real y consultas geográficas. Confirmar límite de filas de Supabase (riesgo de truncamiento), revisar planes de ejecución e índices y medir con miles de establecimientos. No se ha aprobado PostGIS ni un nuevo RPC.
