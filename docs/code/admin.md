# Módulo Administración

> Documento Oficial
>
> Versión: 1.0
>
> Estado: En construcción
>
> Última actualización: 01/12/2026

---

# Objetivo

El módulo Administración concentra las herramientas de supervisión y configuración de la plataforma.

No participa directamente en el flujo operativo de un pedido.

Su responsabilidad es administrar la red Dropit.

---

# Responsabilidades

- Administrar usuarios.
- Administrar establecimientos.
- Administrar Coins.
- Administrar protecciones.
- Administrar retiros.
- Visualizar el mapa de la red.

---

# Pantallas

| Ruta | Responsabilidad |
|------|-----------------|
| /admin | Dashboard administrativo |
| /admin/usuarios | Administración de usuarios |
| /admin/establecimientos | Administración de establecimientos |
| /admin/mapa | Acceso previsto; ruta no presente en build actual |
| /admin/coins | Administración de Coins |
| /admin/proteccion | Configuración de protección |
| /admin/retiros | Administración de retiros |
| /admin/devoluciones | Administración de devoluciones |
| /admin/establecimientos/nuevo | Alta de establecimiento |
| /admin/establecimientos/[id] | Detalle de establecimiento |

---

# Observaciones

El administrador no sustituye a los actores del negocio.

Su función es supervisar y configurar la plataforma.

---

# Pantalla: Dashboard administrativo

## Ruta

`/admin`

## Responsabilidad

Muestra una vista general de la operación de Dropit y ofrece accesos rápidos a los módulos administrativos.

## Implementación actual

- `app/admin/layout.tsx`: consulta usuario y `profiles.role`; redirige a `/login` sin usuario y a `/` si no es admin. Esta comprobación de interfaz no sustituye autorización server-side. Header sticky y contenido responsive. `admin.css` sin cambios.
- `app/admin/page.tsx`: consulta `GET /api/orders/admin/dashboard` con parámetros `period` (7d, 30d, 90d, all) y `zona`, y token Bearer de la sesión Supabase. Periodo inicial 30d, zona all. La consulta se repite al cambiar filtros. No se inspeccionó el endpoint en esta fase, por lo que no se certifican sus tablas ni fórmulas internas.

## Información mostrada

- Tubería: creados, pendientes de aceptación, en tránsito, pendientes de recolección y entregados; tasas de entrega, devolución y cancelación.
- Gráficas Recharts: evolución temporal y distribución por estado.
- Finanzas: bruto, comisión, IVA de comisión, cargo Dropit, neto, pagado, pendiente por pagar, disponible y retiro en proceso. Control de facturación, reintegros y reversiones.
- Atención: retiros, devoluciones y soporte previsto. Gestión: establecimientos, retiros, usuarios, Coins, mapa previsto, soporte y P&L previstos.

## Mobile V4 — cierre parcial

Header compacto, filtros en una fila móvil, tarjetas responsive, gráficas de 185 px en móvil y 260 px desde md, fechas ISO abreviadas en el eje temporal, finanzas y atención compactas. Dashboard aprobado visualmente en iPhone; build 92/92 correcto. Sin cambios en lógica de negocio ni API.

Pendientes: verificar cierre de sesión (`/logout` no figura en build), header redundante móvil, enlace a mapa inexistente, enlace de devoluciones ausente en tarjeta de atención y acceso a protección ausente en Gestión. Revisar diferencia financiera observada de $6.30 MXN; no se confirmó su origen. Los restantes módulos se posponen para rediseño integral, no se consideran homologados.

---

# Pantalla: Protección Dropit

## Ruta

`/admin/proteccion`

## Responsabilidad

Permite configurar la protección opcional de pedidos.

## Configuraciones

- Activar o desactivar protección.
- Definir porcentaje de cobro.
- Definir valor máximo asegurable.

## Tabla utilizada

- dropit_config

## Claves administradas

- proteccion_enabled
- proteccion_porcentaje
- proteccion_valor_maximo

## Resultado

Los cambios afectan la opción de protección mostrada al vendedor al crear un pedido.

---

# Pantalla: Administración de Coins

## Ruta

`/admin/coins`

## Responsabilidad

Permite asignar Coins manualmente a vendedores y auditar esas asignaciones.

## Funcionalidades

- Consultar saldo disponible por vendedor.
- Asignar Coins small o medium.
- Registrar cantidad y motivo.
- Consultar Coins históricamente asignadas por admin.
- Consultar Coins disponibles y consumidas.
- Revisar historial de asignaciones manuales. :contentReference[oaicite:0]{index=0}

## APIs utilizadas

- `POST /api/orders/coins/admin-resumen`
- `POST /api/orders/coins/admin-asignar`

## Validaciones

- Sesión válida de administrador.
- Cantidad mayor a cero.
- Motivo obligatorio.
- Vendedor válido. :contentReference[oaicite:1]{index=1}

## Información mostrada

- Vendedor.
- Coins small disponibles.
- Coins medium disponibles.
- Histórico asignado por admin.
- Coins admin disponibles.
- Coins admin consumidas.
- Fecha, cantidad y motivo de cada asignación. :contentReference[oaicite:2]{index=2}
---

# Pantalla: Retiros

## Ruta

`/admin/retiros`

## Responsabilidad

Permite revisar solicitudes globales, consultar los servicios y establecimientos incluidos, aprobar o rechazar solicitudes pendientes y registrar el pago de solicitudes aprobadas.

La lectura del detalle financiero se realiza mediante `GET /api/orders/retiros/admin`, con autenticación y validación server-side de `profiles.role = admin`. El frontend no obtiene acceso financiero amplio a `balance_movimientos` mediante RLS.

Las mutaciones usan `POST /api/orders/retiros/update`, que delega las transiciones financieras a una RPC transaccional.

El detalle muestra el snapshot bancario guardado al solicitar el retiro: titular, banco y CLABE completa para realizar la transferencia. Estos datos pertenecen al retiro y no cambian si posteriormente el titular edita su cuenta.

Para pasar de `approved` a `paid` el administrador debe registrar una referencia de pago. La validación existe tanto en el flujo de Admin como en la RPC; una referencia vacía produce `REFERENCIA_PAGO_REQUIRED`.
