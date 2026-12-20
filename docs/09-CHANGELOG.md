# Changelog de Dropit

> Todas las modificaciones relevantes del proyecto deberán registrarse en este documento.

El formato utilizado sigue el estándar **Keep a Changelog** adaptado a Dropit.

---

# [1.0.0] - En desarrollo

## 2026-12-20

### Autenticación — confirmación y recuperación nativas (QA/local)

- Habilitada confirmación obligatoria de correo en Supabase QA. Se observó una cuenta de prueba anterior sin contraseña almacenada; no se estableció causa raíz.
- Registros vendedor/establecimiento dejan de llamar al endpoint propio y eliminan signOut dentro del alta; se conserva metadata de rol y aceptación legal. Eliminada ruta `app/api/orders/auth/send-verification/route.ts`.
- Plantillas Confirm sign up y Reset password homologadas con diseño Dropit y enlaces TokenHash hacia `/auth/confirm`. SMTP Resend existente conservado. Se corrigió un error de renderizado HTML de plantilla durante QA.
- Validación de alta, bloqueo previo a confirmación (vendedor), confirmación, vinculación Google con mismo UUID y aceptación única, y recuperación funcional con contraseña nueva y Google reportada por usuario. Falta consulta de integridad posterior al reset.
- Build local correcto tras limpiar `.next`; advertencias de lockfiles/Browserslist no corregidas. Pendientes de seguridad y reenvío registrados en Roadmap y ADR-023. No consta commit/push ni cambios en Producción.

## 2026-12-01

### Mobile V4 — Dashboard administrativo (local, cierre parcial)

- Compactación responsive de `app/admin/layout.tsx` y `app/admin/page.tsx`: header, filtros, indicadores, gráficas, finanzas, atención y gestión. Corrección de codificación UTF-8 durante la iteración.
- Dashboard aprobado visualmente en iPhone. Sin cambios en APIs, BD, dependencias, permisos ni cálculos financieros.
- Dos archivos de código modificados; diff reportado: 98 inserciones y 93 eliminaciones. `git diff --check` sin errores reportados; build Next.js 16.1.6, TypeScript y 92/92 páginas correctos. Advertencias no bloqueantes de LF/CRLF, lockfiles y Browserslist.
- Por decisión de producto se pospone el resto de Administración para rediseño funcional y visual. Hallazgos de navegación y conciliación financiera registrados en Roadmap; no corregidos.
- Siguiente fase: auditoría de arquitectura Capacitor antes de implementar. Commit/push y despliegue de V4 pendientes al cierre documental.

### Mobile V2 — Establecimiento y Mobile V3 — Cliente/autenticación (local)

- Adaptación responsive de operación, balance, datos bancarios, facturación, registro y configuración fiscal de establecimiento; menú móvil ampliado sin cambiar barra inferior operativa.
- Cliente: búsqueda local por nombre/dirección/CP, detalles expandibles, paginación visual, agrupación de marcadores y selección única persistente al filtrar. Confirmación del punto redirige tras seis segundos.
- Tracking, CountdownTimer, evaluaciones, FlowGuideModal, perfiles fiscales compartidos, registro, login, recuperación, verificación y páginas legales homologados. LoginCard híbrido aprobado; Post-login revisado sin cambios.
- Update password: eliminado registro de sesión en consola y éxito artificial por timeout; se espera resultado de Supabase y se bloquea reenvío tras éxito.
- Eliminada ruta `/comprador/register`; búsqueda de referencias en app/components/lib sin resultados. Se conservan rutas técnicas del cliente y rol buyer existente.
- Crear pedido del vendedor presenta cambios de formato únicamente según diff revisado. Sin cambios reportados en APIs, BD, dependencias, administración ni motor financiero.
- 31 archivos de código afectados (incluida una eliminación); `git diff --check` correcto; build Next.js 16.1.6, TypeScript y 92/92 páginas correctos. Advertencias no bloqueantes de lockfiles y Browserslist.
- QA funcional móvil/escritorio pendiente; ver Roadmap. Commit/push confirmados por el usuario; despliegue Vercel iniciado, resultado final no confirmado. Sin publicación Android. Siguiente bloque de esa sesión: Mobile V4 — Administración; escalabilidad y auditoría de formato después de Google Play.

## 2026-11-29

### Mobile V1 — Vendedor (local)

- Se compactaron Navbar, ClientLayout y MobileBottomNav; navegación inferior integrada con área segura.
- Se adaptaron Dashboard, Mis pedidos, Crear pedido y Coins a móvil, manteniendo variantes de escritorio.
- Crear pedido incorpora pestañas, búsqueda local, filtro de zona, tarjetas expandibles y paginación visual de diez en diez; conserva selección y predeterminados.
- Se incorporó `leaflet.markercluster@1.5.3` con agrupación opcional y actualización selectiva de iconos sin reconstruir el grupo por cada selección.
- Sin cambios persistentes en APIs, autenticación, base de datos ni reglas de negocio. Optimización de consultas aplazada.
- Validación visual local aprobada por el usuario; `npm run build` exitoso con Next.js 16.1.6, TypeScript y 93/93 páginas. Advertencias no bloqueantes: múltiples lockfiles y Browserslist desactualizado.
- Pendientes: QA funcional móvil y escritorio, Stripe, OAuth, PWA instalada, Protección Dropit, indicador/reset de predeterminados, etiqueta con URL local y prueba de volumen. No se declara despliegue en producción ni publicación Android.
- Próxima sesión: Mobile V2 — Establecimiento.


### Facturación de retiros de establecimientos — QA/local

- Se documenta el CFDI de Dropit por retiro pagado, por comisión e IVA de comisión, separado de la factura del servicio del establecimiento.
- Se documenta el estado de liquidación informativo en PDF, sus campos, fuente de datos, storage privado y descarga desde Facturas de Dropit. No es CFDI.
- Se define elegibilidad del generador de liquidación para retiros V2 en MXN con aplicaciones consistentes; retiros V1/mixtos se conservan y no se fuerzan a V2.
- Se establece un perfil fiscal común por usuario para todos sus establecimientos; no se admiten perfiles distintos por ubicación. La regla ya fue alineada en datos QA, pero la garantía global en DB/API sigue pendiente de verificación.
- QA local confirmó retiro pagado por $118.98 MXN, CFDI Dropit por $12.00 + $1.92 IVA y PDF informativo con desglose.
- Pendiente antes de cierre: comprobar el filtro V2-only del listado, la corrección de signos PDF, variables PAC en Vercel y descarga/emisión en Producción. No se declara desplegado.


## 2026-11-21

### Vendedor — establecimientos y confirmación de Coins

- En crear pedido se muestran horarios semanales estructurados de establecimientos, agrupados por días e intervalos, con fallback al horario legado.
- Se identifican explícitamente las capacidades disponibles para paquetes pequeños y medianos, sin cambiar reglas de reserva.
- La compra de Coins redirige a crear pedido con `coins=ok` y presenta un `FlowGuideModal` reutilizado con siguientes pasos; al cerrar se limpia el parámetro.
- `FlowGuideModal` admite ausencia de dato principal (`heroValue`) sin afectar el popup de pedido creado.
- El parámetro de éxito no sustituye la acreditación server-side vía webhook.

## 2026-11-15

### Retiros — corte semanal en QA

- Se cambió `crear_retiro_desde_movimientos` de corte mensual a semanal (lunes 00:00, `America/Mexico_City`); error `SEMANA_NO_CERRADA`. La RPC compartida aplica a V1 y V2 en QA.
- `/api/orders/retiros/solicitar` traduce el nuevo error a respuesta 400.
- Balance filtra movimientos por semana cerrada y `status = available`, y muestra generación de la semana actual.
- Se mantiene solicitud voluntaria, aprobación y pago manual. Automatización aplazada.
- Prueba QA: movimiento 70, pedido 94, persona moral 601, neto $62.64, fiscal `determinado`, saldo disponible en BD, no elegible antes del lunes 16/11. No se ha probado todavía solicitud/pago/factura completa ni retenciones de otros regímenes.
- Pendiente: verificar control CFDI requerido (no presente en RPC), tratamiento fiscal de persona moral bajo reglas 2026, regresión V1, E2E y migración a PROD. ADR-020.

## 2026-10-20

### Billing V2 — liberación financiera y política semanal

- En QA se creó y probó `liberar_movimiento_financiero_v2(bigint)`, ejecutable solo por `service_role`, para cambiar `pending → available` tras determinación fiscal V2.
- Se validaron seis escenarios mediante `BEGIN/ROLLBACK`: rechazo V1, rechazo fiscal pendiente, liberación determinada, doble liberación, integridad de importes/snapshot y caso `no_sujeto` documentado.
- Se acordó como objetivo V2 el corte lunes-domingo y solicitudes habilitadas los lunes; CFDI pendiente bloquea solo movimientos afectados. **Todavía no implementado en retiros ni desplegado en Producción.**
- Se acordó liquidación semanal por establecimiento y CFDI de comisiones Dropit separado; detalles fiscales y de timbrado sujetos a validación.
- Se documentó ADR-019. V1 conserva su esquema mensual vigente.

## 2026-10-05

### Establecimientos - registro, horarios y panel operativo

- Se rediseñó el registro de establecimientos como flujo guiado de ubicación y datos.
- La ubicación puede seleccionarse mediante autocompletado, geolocalización o mapa.
- Se incorporaron horarios semanales estructurados con múltiples intervalos por día.
- Los horarios se almacenan en `establecimiento_horarios` y su edición utiliza `reemplazar_horarios_establecimiento`.
- Se estableció que los horarios son informativos para coordinación y no determinan disponibilidad ni visibilidad en tiempo real.
- El flujo permite continuar a configuración fiscal u omitirla por el momento.
- Se agregó la confirmación `¡Establecimiento registrado!` antes de entrar al panel.
- `/post-login` ahora dirige a cuentas de establecimiento sin ubicaciones hacia `/establecimiento` y a cuentas con al menos una ubicación hacia `/establecimiento/estado`; la configuración fiscal dejó de bloquear el acceso al panel.
- Se agregó `user_onboarding` para persistir onboarding educativo por usuario, funcionalidad y versión.
- El panel de establecimiento incorpora una introducción inicial versionada que puede completarse u omitirse.
- Se creó `OnboardingModal` como componente reutilizable para experiencias educativas.
- Se consolidó `FlowGuideModal` como patrón visual para hitos y siguientes pasos.
- El panel incorpora `Tus establecimientos`, permitiendo seleccionar una ubicación, consultar su dirección, agregar otra y administrar la seleccionada.
- `/establecimiento?editar=ID` abre el formulario existente en modo edición y reutiliza la carga y actualización de horarios.
- Se mantuvo separado el onboarding educativo de la configuración fiscal.

### Pendiente

- Definir y validar el tratamiento fiscal definitivo de establecimientos antes de convertir requisitos fiscales en reglas de activación, facturación, retenciones o retiros.
- Planificar posteriormente la migración/retiro del campo legado `establecimientos.horario` cuando ningún flujo dependa de él.

## 2026-09-23

### Establecimientos - mapas, disponibilidad y QR operativo

- Se mejoró el autocompletado de direcciones con proximidad, debounce y selección consistente entre búsqueda, geocodificación inversa y mapa.
- `MapaEstablecimientos` admite selección directa de ubicación sin remontar dinámicamente `MapContainer`, evitando errores de ciclo de vida de Leaflet.
- La selección del cliente filtra establecimientos inactivos; la validación server-side de establecimiento activo se conserva como segunda barrera.
- Completar correctamente el onboarding fiscal ahora asocia el perfil fiscal y activa el establecimiento (`activo = true`).
- `preview-vendedor` y `preview` resuelven el establecimiento asignado mediante `establecimiento_uuid` y devuelven su nombre en el resumen.
- Recepción admite QR `FOLIO|CODIGO_VENDEDOR`: una lectura válida muestra confirmación visual y ejecuta automáticamente el preview, sin confirmar la recepción física.
- Entrega al cliente admite QR `FOLIO|CODIGO_ENTREGA` con el mismo patrón: lectura y preview automáticos, manteniendo la confirmación explícita antes de pasar a `entregado`.
- El modo devolución de la pantalla de entrega conserva su comportamiento previo.

## 2026-09-19

### Autenticación - roles y aceptación legal

- Se agregó `aceptaciones_legales` para conservar evidencia versionada de Términos y Aviso de Privacidad; versión vigente `2026-09`.
- `handle_new_user_dynamic()` crea el perfil con un rol público permitido y nunca permite `admin` desde metadata del cliente.
- Los registros por correo de establecimiento y emprendedor envían aceptación explícita y versiones legales después de validar el checkbox obligatorio.
- Google OAuth conserva el contexto `vendor`/`establishment`, pero un usuario nuevo permanece inicialmente sin rol y sin aceptación legal.
- Se agregó `/completar-registro` y la RPC `completar_registro_oauth`, que asigna rol y registra aceptación legal atómicamente para usuarios autenticados.
- `/post-login` prioriza siempre `profiles.role`; un parámetro de URL no puede cambiar el rol de una cuenta existente.
- Se eliminó `/seleccionar-rol` y la autoasignación libre de roles desde cliente.
- QA validó correo y OAuth para vendedor y establecimiento, incluyendo el estado previo sin aceptación y el registro posterior `2026-09`.

### Retiros - datos bancarios y pago trazable

- Se agregó `titular_datos_bancarios` con una cuenta bancaria editable por titular/usuario, compartida entre sus establecimientos.
- El registro/edición exige consentimiento y conserva `consentimiento_at` y `aviso_privacidad_version`; el servidor controla identidad, timestamp y versión.
- Se agregó `GET/POST /api/orders/retiros/datos-bancarios` y la pantalla `/establecimiento/datos-bancarios`.
- `crear_retiro_desde_movimientos` exige datos bancarios y guarda en `retiros` un snapshot de titular, banco y CLABE para que cambios futuros no alteren solicitudes existentes.
- Balance detecta preventivamente la ausencia de cuenta, muestra CTA de registro y mantiene el bloqueo server-side `DATOS_BANCARIOS_REQUIRED`; el error de solicitud desplaza suavemente la vista hacia el mensaje.
- En desktop, Balance y Datos bancarios se agrupan bajo el menú `Finanzas`.
- Admin muestra el snapshot bancario del retiro para ejecutar la transferencia.
- `actualizar_retiro_admin` exige referencia no vacía en `approved → paid`; la API traduce `REFERENCIA_PAGO_REQUIRED`.
- QA validó registro y edición de cuenta, renovación de consentimiento, bloqueo sin cuenta, snapshot, solicitud de $92.16 con dos movimientos de $46.08, `pending → approved → paid`, referencia de pago y sincronización de ambos `balance_movimientos`.
- La extensión bancaria permanece pendiente de migración y validación en Producción.

## 2026-09-18

### Go Live Audit - recepción atómica y autorización

- `POST /api/orders/recibido` exige Bearer token y valida que el usuario autenticado sea propietario del establecimiento asignado.
- El valor financiero del servicio se resuelve antes de modificar el pedido.
- Se agregó `recibir_pedido_con_balance`, que bloquea el pedido y registra `codigo_entrega`, `pendiente_recoleccion`, `recibido_en` y `balance_movimientos` en una sola transacción.
- Si falla la creación del balance, toda la recepción hace rollback.
- La RPC sólo permite `EXECUTE` a `service_role`.
- Los nuevos movimientos mantienen comisión de 10% + IVA 16% sobre comisión y nacen como `available`.
- La atomicidad fue validada mediante rollback controlado y prueba end-to-end en QA.
- Producción validó el flujo end-to-end con recepción y movimiento financiero creados en la misma transacción.

## 2026-09-17

### Go Live Audit - pagos, protección y seguridad

- Se validó el flujo de compra de Coins: PaymentIntent exitoso → webhook Stripe → `acreditar_compra_stripe` → lotes y movimientos. La idempotencia evitó duplicación ante procesamiento repetido del mismo pago.
- Para desarrollo local se documentó el uso de Stripe CLI para reenviar eventos a `/api/orders/stripe/webhook`; no se modificó el flujo productivo por esta limitación local.
- `POST /api/orders/proteccion/create-intent` exige sesión y vincula el PaymentIntent al vendedor mediante metadata.
- Se agregó reembolso compensatorio de protección. Si falla la creación del pedido después del cobro se reembolsa; si falla `pedido_protecciones`, se cancela el pedido por el flujo oficial, se reintegra la Coin y se reembolsa.
- El reembolso de protección usa idempotency key determinística por PaymentIntent.
- QA validó happy path de protección y compensación completa: pedido cancelado, Coin reintegrada y refund Stripe exitoso.
- `POST /api/orders/rechazar-pedido` exige Bearer token y valida propiedad del establecimiento.
- Se endurecieron permisos `EXECUTE` de `crear_pedido_con_coin`, `confirmar_establecimiento_pedido` y `rechazar_establecimiento_pedido` en QA y Producción bajo mínimo privilegio.
- La comisión vigente para nuevos `balance_movimientos` es 10% + IVA 16% sobre comisión; los movimientos históricos conservan sus tasas originales.


## 2026-09-10

### Pedidos - creación atómica y reserva de capacidad

- La creación del pedido, consumo de Coin y registro de establecimientos candidatos se encapsularon en `crear_pedido_con_coin`.

- Se agregó `idempotency_key` para evitar pedidos duplicados ante reintentos de creación.

- Los establecimientos candidatos ya no descuentan capacidad al crear el pedido.

- La capacidad se reserva únicamente cuando el cliente selecciona un establecimiento mediante `confirmar_establecimiento_pedido`.

- La selección valida que el establecimiento sea candidato, comprueba capacidad disponible y realiza la reserva y asignación de forma transaccional.

- `rechazar_establecimiento_pedido` libera la capacidad reservada cuando el establecimiento rechaza y devuelve el pedido a `creado`.

- La aceptación conserva la reserva existente y no realiza un segundo descuento.

- `cancel_order_by_vendor` y `cancel_order_automatic` liberan únicamente la capacidad del establecimiento efectivamente reservado.

- QA validó creación e idempotencia, selección y reserva para `small` y `medium`, rechazo, aceptación, entrega, cancelación manual y cancelación automática.

- Producción fue inspeccionada y migrada de forma controlada; creación atómica, reserva de capacidad y liberaciones quedaron verificadas estructuralmente.

## 2026-09-06

# [1.0.0] - En desarrollo

## 2026-11-29

### Facturación de retiros de establecimientos — QA/local

- Se documenta el CFDI de Dropit por retiro pagado, por comisión e IVA de comisión, separado de la factura del servicio del establecimiento.
- Se documenta el estado de liquidación informativo en PDF, sus campos, fuente de datos, storage privado y descarga desde Facturas de Dropit. No es CFDI.
- Se define elegibilidad del generador de liquidación para retiros V2 en MXN con aplicaciones consistentes; retiros V1/mixtos se conservan y no se fuerzan a V2.
- Se establece un perfil fiscal común por usuario para todos sus establecimientos; no se admiten perfiles distintos por ubicación. La regla ya fue alineada en datos QA, pero la garantía global en DB/API sigue pendiente de verificación.
- QA local confirmó retiro pagado por $118.98 MXN, CFDI Dropit por $12.00 + $1.92 IVA y PDF informativo con desglose.
- Pendiente antes de cierre: comprobar el filtro V2-only del listado, la corrección de signos PDF, variables PAC en Vercel y descarga/emisión en Producción. No se declara desplegado.


## 2026-09-06

### Retiros - endurecimiento transaccional y Admin

- `POST /api/orders/retiros/solicitar` delega la creación a `crear_retiro_desde_movimientos`.
- La RPC bloquea con `FOR UPDATE` los movimientos seleccionados y crea `retiros`, `retiro_aplicaciones` y `retiro_detalles` en una sola transacción.
- `POST /api/orders/retiros/update` delega las transiciones a `actualizar_retiro_admin`.
- Aprobación, rechazo y pago quedaron protegidos transaccionalmente; el pago actualiza únicamente los movimientos exactos de la solicitud.
- Las RPC críticas son `SECURITY DEFINER` y sólo `service_role` conserva permiso de ejecución.
- Se agregó `GET /api/orders/retiros/admin` para lectura financiera server-side con validación de rol Admin, sin ampliar RLS del ledger al navegador.
- QA validó solicitud, prevención de doble solicitud activa, rechazo/liberación, aprobación, pago y sincronización entre `retiros`, `retiro_aplicaciones` y `balance_movimientos`.
- Se corrigió el comando local de Stripe CLI para reenviar webhooks a `/api/orders/stripe/webhook`.
- En tracking se desactivó `scrollWheelZoom` para evitar el error de lifecycle `_leaflet_pos` y no capturar el scroll de la página.
- Pendiente para Producción: inspección de históricos/orfandades y migración controlada de esquema, FKs, permisos y RPC.

## 2026-09-04

### Establecimientos - retiros por movimientos y cierre mensual

- `/establecimiento/balance` pasó de retiro por monto arbitrario a selección explícita de servicios elegibles.
- Una cuenta puede solicitar en un solo retiro movimientos de varios establecimientos.
- El backend calcula el total y valida propiedad, mes cerrado y ausencia de otro retiro activo.
- La elegibilidad inicia al cerrar el mes en `America/Mexico_City`; el saldo ganado de meses anteriores no expira.
- `retiro_aplicaciones` define los movimientos exactos del retiro y `retiro_detalles` conserva subtotales por establecimiento.
- El pago dejó de usar FIFO/splits: sólo se marcan `paid` los movimientos seleccionados.
- El rechazo conserva historial y vuelve a habilitar los movimientos.
- `POST /api/orders/retiros/update` exige autenticación y rol `admin`.
- QA validó solicitud multi-establecimiento, pago exacto y rechazo/liberación.
- Se agregaron en QA FKs desde `retiro_aplicaciones` hacia `retiros` y `balance_movimientos`, y `retiros` admite `user_id` y `establecimiento_id` nullable para el modelo global.
- Pendiente antes de Producción: encapsular creación/pago en transacciones/RPC atómicas y revisar datos históricos antes de aplicar FKs/migración.



## 2026-08-31

### Coins - expiración automática

- Se validó `expirar_coins_vencidas()` sin modificar su lógica: registra un movimiento `expiracion` y lleva a cero el saldo restante del lote vencido.
- Se habilitó `pg_cron` en QA y Producción.
- Se programó el job `expirar-coins-vencidas` con ejecución diaria a las `00:10 UTC` (`10 0 * * *`).
- Se sanearon los lotes vencidos que conservaban `cantidad_disponible > 0`: 6 lotes / 25 Coins en QA y 3 lotes / 10 Coins small en Producción.
- Se verificó que cada saneamiento generara su movimiento `expiracion` con referencia `expiracion_automatica`.
- El consumo FIFO ya excluía lotes vencidos por fecha; el cambio elimina saldos persistentes “fantasma” y automatiza su cierre contable en BD.

## Agregado

- Flujo completo de pedidos.
- Registro de vendedores.
- Registro de establecimientos.
- Registro de clientes.
- Selección de establecimiento por el cliente.
- Tracking público por folio.
- Sistema de QR para entrega.
- Códigos de recepción y entrega.
- Sistema de Coins.
- Integración con Stripe.
- Historial de eventos del pedido.
- Correos automáticos.
- Panel administrativo inicial.
- Documentación oficial del proyecto.

---

## Mejorado

- Consumo FIFO de coins.
- Arquitectura de APIs.
- UX unificada.
- Flujo de seguimiento.

---

## Seguridad

- Implementación de Row Level Security.
- Validación de códigos de recepción.
- Validación de códigos de entrega.
- Uso de Service Role para operaciones críticas.

---

## Documentación

- Arquitectura.
- Base de datos.
- APIs.
- Seguridad.
- Convenciones.
- Glosario.
- Reglas de negocio.


## 2026-08-31

### Seguridad - aceptación de pedidos

- `POST /api/orders/aceptar-establecimiento` ahora exige autenticación y valida propiedad del establecimiento asignado.
- Un usuario de otro establecimiento recibe `403` y no puede modificar el pedido.
- Se validaron en QA tanto el caso autorizado como el intento de aceptación por un establecimiento ajeno.

### Autenticación - post-login de establecimiento

- `/post-login` envía directamente a `/establecimiento/estado` cuando la cuenta ya posee al menos un establecimiento activo con perfil fiscal vinculado.
- Si ningún establecimiento ha completado el onboarding fiscal, se retoma el onboarding del establecimiento más reciente.
- Un establecimiento nuevo incompleto ya no obliga a repetir onboarding cuando la cuenta ya tiene otro establecimiento correctamente configurado.

## 2026-07-18

### Agregado
- Flujo automático de devolución por falta de recolección del cliente después de 48 horas.
- Estado `devolucion_pendiente` y código de devolución para el vendedor.
- Cierre de devolución con estado `devuelto`.
- Vencimiento automático de custodia después de 48 horas adicionales.
- Estado `custodia_vencida` y correo informativo al vendedor.
- Jobs protegidos `iniciar-devoluciones` y `custodia-vencida`.
- RPC `get_pedido_tracking` ampliada con timestamps y descripciones de eventos.
- Timers públicos para entrega, recolección y devolución.
- Componente reutilizable `CountdownTimer` con UX azul, sin segundos.
- Flujo dual en tracking: entrega normal y devolución.

### Mejorado
- Terminología visible estandarizada a “cliente”.
- Términos y Condiciones actualizados con plazos de 24/48/48 horas.
- Historial público ahora muestra descripciones reales de los eventos.

## 2026-07-14

### Agregado
- Cancelación automática de pedidos por falta de entrega al establecimiento después de 24 horas.
- Reintegro automático de Coin al lote original.
- Liberación automática de capacidad.
- Evento de tracking para cancelación automática.
- Endpoint protegido para ejecución mediante Cron.

### Agregado

- Sistema bidireccional de evaluaciones entre comprador, vendedor y establecimiento.
- Enlaces de evaluación automáticos desde los correos posteriores a la entrega.
- Registro de reputación asociado al pedido.

### Mejorado

- Resolución automática de participantes de las evaluaciones desde el servidor.
- Prevención de evaluaciones duplicadas.

## 2026-08-11

### Facturación

- Se implementó el flujo completo de solicitud de factura.
- Se añadieron perfiles fiscales reutilizables.
- Se agregó creación automática de invoice_requests.
- Se crean automáticamente dos registros en invoices (Dropit y Establecimiento).
- Se implementó consulta persistente del estado de facturación.
- Se agregó Timeline dinámico.
- Se agregó popup de confirmación.
- Se modularizó el frontend de Facturación mediante componentes y el hook useBilling.

### Pendiente

- Integración con SW Sapien (JSON).
- Timbrado CFDI.
- Descarga de XML/PDF.

## 2026-08-27

### Facturación - CFDI establecimiento

- Se cerró y validó en QA el flujo de carga de XML/PDF del establecimiento.
- Se agregó validación de RFC emisor contra perfil fiscal del establecimiento.
- Se valida RFC receptor contra snapshot fiscal del vendedor.
- Se valida el total contra `balance_movimientos.monto_bruto`.
- Se integró validación fiscal PAC/SAT con SW y aceptación únicamente de CFDI vigente/localizado.
- La factura validada cambia a `emitida` y conserva UUID, subtotal, total y fecha.
- La validación fiscal no libera el balance; permanece `pending` hasta conciliación mensual.
- Se consolidó `balance_movimientos` como fuente financiera operativa y se descartó `settlements` para nueva lógica.
- Se definió que el establecimiento emite externamente su CFDI y Dropit no emite en su nombre.
- Se definió como arquitectura objetivo un CFDI mensual consolidado de comisión Dropit por establecimiento, pendiente de validación final con contador.
- Se documentó ADR-011.

## 2026-11-05

### Facturación F1 — cierre de prueba QA de CFDI del establecimiento

- Se probó el pedido 85 (`EW-LOG65P6Z`) con un CFDI timbrado en SW Test por `$60.00 MXN`.
- La carga de XML/PDF y la validación automática terminaron correctamente; la factura quedó `emitida` con UUID, serie, folio y rutas de ambos archivos persistidos en Supabase QA.
- Se agregó a la pantalla de facturación del establecimiento el historial desplegable de **Facturas entregadas**, contadores de pendientes/entregadas/total y acceso a **Ver factura**; verificado en QA.
- `invoice_requests.estado` permaneció `solicitada` en la verificación; no se modificó el contrato de estados.
- Sin cambios de backend, base de datos ni lógica financiera para el historial. Prueba exitosa del camino positivo; escenarios negativos y conciliación fuera de este cierre.

## 2026-12-20 — Cierre local de autenticación y seguridad

- Secure password change habilitado en QA; recuperación y accesos posteriores reportados correctos. Reenvío reportado funcional.
- Restricción de tipos de token a `email` y `recovery`; pruebas negativas acordadas reportadas correctas (ausente, inválido, reutilizado, tipo no permitido y cambio sin sesión).
- Limpieza de logs temporales y sanitización de errores; eliminación de helper administrativo sin uso del cliente público. Sin cambio de lógica de post-login.
- Build Next.js 16.1.6, TypeScript y 91/91 páginas correctos; advertencias de lockfiles y Browserslist no bloqueantes.
- Siguiente commit: protección de acceso directo a recuperación y mensajes visuales de error. Producción, commit/push y auditoría integral pendientes al cierre de esta revisión.
