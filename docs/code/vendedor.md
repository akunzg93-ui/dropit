# Módulo Vendedor

> Documento Oficial
>
> Versión: 1.0
>
> Estado: En construcción
>
> Última actualización: 01/12/2026

---

# Objetivo

El módulo Vendedor concentra todas las funcionalidades relacionadas con la creación y administración de pedidos.

Es el principal consumidor del sistema de Coins.

---

# Responsabilidades

- Crear pedidos.
- Administrar pedidos.
- Consultar estados.
- Comprar Coins.
- Verificar pedidos.
- Acceder al panel del vendedor.

---

# Pantallas

| Ruta | Responsabilidad |
|------|-----------------|
| /vendedor/dashboard | Panel principal |
| /vendedor/crear-pedido | Crear un nuevo pedido |
| /vendedor/pedidos | Administración de pedidos |
| /vendedor/estado | Consulta de estado |
| /vendedor/coins | Compra y consulta de Coins |
| /vendedor/verificar | Validación de pedidos |
| /vendedor/login | Inicio de sesión |
| /vendedor/register | Registro |

---

# APIs utilizadas

(Se documentarán conforme se revisen las pantallas.)

---

# Base de datos

Tablas principales:

- pedidos
- pedido_establecimientos
- coin_lotes
- coin_movimientos
- profiles

---

# Flujo principal

1. Crear pedido.
2. Consumir Coin.
3. Registrar establecimientos.
4. Esperar selección del cliente.
5. Entregar paquete al establecimiento.
6. Finalizar flujo.

---

# Componentes

Pendiente de documentar.

---

# Observaciones

El módulo Vendedor constituye el punto de inicio del flujo principal de Dropit.

---

# Pantalla: Crear Pedido

## Ruta

`/vendedor/crear-pedido`

## Responsabilidad

Representa el punto de entrada del flujo principal de Dropit.

Desde esta pantalla el vendedor:

- Crea un pedido.
- Consume una Coin.
- Selecciona los establecimientos candidatos.
- Opcionalmente protege el pedido.
- Envía la información inicial al sistema.

---

## Flujo

1. Capturar información del paquete.
2. Seleccionar tamaño.
3. Consultar Coins disponibles.
4. Cargar establecimientos compatibles.
5. Aplicar establecimientos predeterminados del vendedor.
6. Seleccionar establecimientos.
7. Aceptar declaración legal.
8. (Opcional) Contratar protección.
9. Crear atómicamente pedido + consumo de Coin + establecimientos candidatos mediante `crear_pedido_con_coin`.
10. Si existe protección pagada, registrar `pedido_protecciones`.
11. Si falla la creación del pedido después del cobro de protección, solicitar reembolso compensatorio.
12. Si falla el registro de protección, cancelar el pedido por el flujo oficial, reintegrar la Coin y solicitar el reembolso.
13. Guardar establecimientos predeterminados.
14. Enviar correo de confirmación.
15. Mostrar tarjeta para compartir.

---

## Tablas utilizadas

- pedidos
- pedido_establecimientos
- vendedor_establecimientos_default
- coin_lotes
- coin_movimientos
- pedido_protecciones
- establecimientos

---

## RPC utilizadas

- `crear_pedido_con_coin` (creación atómica, consumo FIFO e inserción de candidatos)

---

## APIs utilizadas

- `/api/orders/proteccion/config`
- `/api/orders/proteccion/create-intent`
- `/api/orders/proteccion/refund`
- `/api/orders/cancelar` (compensación cuando falla el registro de protección)
- `/api/orders/email/pedido-creado`

---

## Componentes principales

- MapaEstablecimientos
- SharePedidoCard
- StarsPromedio
- ProteccionCheckoutForm
- CoinBalanceCard

---

## Integraciones

- Supabase Auth
- Supabase Database
- Stripe Elements
- Leaflet (Mapa)
- Sistema de correo

---

## Observaciones

Esta pantalla concentra la mayor parte de la lógica del módulo Vendedor y constituye el inicio del flujo operativo de Dropit. La protección usa compensación ante fallos entre Stripe y base de datos; no existe una transacción distribuida Stripe/PostgreSQL. Los reembolsos usan una idempotency key determinística por PaymentIntent.

---

# Pantalla: Mis Pedidos

## Ruta

`/vendedor/pedidos`

## Responsabilidad

Centraliza la administración de todos los pedidos creados por el vendedor.

Permite consultar el historial, aplicar filtros, visualizar métricas y descargar la etiqueta del pedido. :contentReference[oaicite:0]{index=0}

---

## Funcionalidades

- Consulta de pedidos del vendedor autenticado.
- Búsqueda por folio y producto.
- Filtro por tamaño.
- Filtro por estado.
- Métricas del módulo.
- Descarga de etiqueta PDF.
- Visualización del detalle del pedido.
- Diseño responsive para móvil y escritorio. :contentReference[oaicite:1]{index=1} :contentReference[oaicite:2]{index=2}

---

## Tablas utilizadas

- pedidos

---

## Componentes principales

- MetricCard
- EstadoBadge
- InfoBox
- Drawer
- EmptyState

---

# Pantalla: Coins

## Ruta

`/vendedor/coins`

## Responsabilidad

Administrar la compra de Coins utilizadas para crear pedidos.

Representa el punto de entrada del sistema de pagos de Dropit. :contentReference[oaicite:3]{index=3}

---

## Funcionalidades

- Consulta de saldo disponible.
- Compra individual.
- Compra por paquetes.
- Aplicación de cupones.
- Cálculo automático de descuentos.
- Pago mediante Stripe.
- Actualización del saldo.
- Redirección a Crear Pedido tras una compra exitosa. :contentReference[oaicite:4]{index=4} :contentReference[oaicite:5]{index=5}

---

## Tablas utilizadas

- coin_lotes

---

## Integraciones

- Stripe
- Supabase Auth
- CheckoutForm

---

## Flujo

1. Consultar saldo.
2. Seleccionar Coins.
3. Aplicar descuentos o cupones.
4. Procesar pago.
5. Acreditar Coins.
6. Redirigir al flujo de creación del pedido.
## Ajustes en crear pedido — noviembre 2026

**Horarios y capacidad de establecimientos**

- `app/vendedor/crear-pedido/page.jsx` consulta establecimientos activos y `establecimiento_horarios` (`establecimiento_uuid`, `dia_semana`, `hora_apertura`, `hora_cierre`).
- Asocia horarios a cada establecimiento mediante `establecimientos.uuid`, formatea intervalos por día y agrupa días consecutivos con horario idéntico. Si no hay registros semanales, utiliza el campo legado `establecimientos.horario` cuando existe.
- Las tarjetas indican «Capacidad disponible» con `capacidad_small` y `capacidad_medium`. El filtrado de candidatos por capacidad positiva para el tamaño elegido se mantiene; no se reserva capacidad por mostrarlos o seleccionarlos como candidatos.

**Confirmación visual posterior a compra de Coins**

- `app/vendedor/coins/page.jsx` redirige después de `onSuccess` a `/vendedor/crear-pedido?coins=ok`.
- `app/vendedor/crear-pedido/page.jsx` detecta el parámetro y muestra `FlowGuideModal` con pasos para crear pedido, elegir establecimientos y compartir folio.
- El cierre oculta el modal y elimina el parámetro mediante navegación sin scroll; no modifica el consumo de Coins ni la creación del pedido.
- `coins=ok` no es prueba de acreditación; la acreditación real sigue el webhook/RPC de Stripe. La verificación de saldo permanece separada.

## Mobile V1 — 29/11/2026

Archivos modificados:

| Archivo | Ajuste |
|---|---|
| `app/vendedor/dashboard/page.jsx` | Encabezado, saldo, métricas y acciones compactas en móvil. |
| `app/vendedor/pedidos/page.jsx` | Márgenes, métricas en cuadrícula 2×2 y filtros compactos. |
| `app/vendedor/crear-pedido/page.jsx` | Formulario responsive, selector multilínea y selección de establecimientos reorganizada. |
| `app/vendedor/coins/page.jsx` | Saldo, selectores, paquetes, cupón y resumen de pago compactos. |

### Selección de establecimientos

- `cargarEstablecimientos()` consulta activos y horarios semanales, filtra capacidad positiva según `tamano` en cliente y recupera predeterminados por vendedor. Se conservan `id` bigint para candidatos/defaults y `uuid` para horarios y valoraciones.
- Estados de interfaz: `pestanaEstablecimientos`, `establecimientosPredeterminados`, `establecimientoExpandido`, `busquedaEstablecimiento`, `limiteEstablecimientos` (10 inicialmente). La búsqueda normaliza acentos y mayúsculas, y exige coincidencia de todas las palabras en nombre, dirección o CP.
- `establecimientosFiltrados` se memoriza; Explorar muestra diez tarjetas inicialmente y agrega diez por acción. Predeterminados y Seleccionados no se paginan. Cambiar búsqueda, zona, pestaña o tamaño reinicia límite y expansión.
- `toggleEstablecimiento` conserva selección por `id` entre pestañas y filtros. Cambiar tamaño vuelve a cargar y aplicar predeterminados. El mapa usa todos los resultados filtrados y agrupación opcional.
- Los horarios y capacidades se muestran al expandir detalles; se mantienen el formateo semanal y el fallback legado. El RPC `crear_pedido_con_coin` y el guardado de predeterminados tras crear pedido no cambian.

### Pendientes técnicos y QA

- El indicador «Predeterminado» usa actualmente `defaultsAplicados && activo`, por lo que puede marcar candidatos nuevos como habituales. Corregir con pertenencia a `establecimientosPredeterminados`; revisar reinicio de estados nuevos tras crear pedido.
- Revisar detalle/drawer de pedidos, descarga de etiqueta con URL local, Protección Dropit, Stripe móvil, OAuth y PWA instalada. La prueba visual y compilación local no sustituyen QA funcional.
- Escalabilidad aplazada: `select("*")`, consulta global de horarios, filtro local y paginación visual siguen vigentes. Confirmar límite de filas y evitar truncamiento. Los índices de horarios por UUID y defaults por vendedor ya existen; no hay índice específico de evaluaciones por evaluado/tipo. Revisar `StarsPromedio` antes de decidir cambios. No se modificó Supabase.

## Ajustes compartidos — 01/12/2026

Registro y LoginCard homologados; se elimina el párrafo legal redundante del registro, conservando checkbox obligatorio, enlaces y metadata. FlowGuideModal y perfiles fiscales compartidos requieren regresión en vendedor. El diff de `crear-pedido/page.jsx` revisado corresponde a formato, sin cambios funcionales. Se mantienen pendientes de Mobile V1; escalabilidad y auditoría de formato se retoman después de Google Play.
