# Architecture Decision Records (ADR)

> Documento Oficial
>
> Versión: 1.1
>
> Estado: Activo
>
> Última actualización: 07/08/2026

---

# Objetivo

Este documento registra las decisiones arquitectónicas permanentes de Dropit.

Un ADR explica:

- Qué decisión se tomó.
- Por qué se tomó.
- Qué alternativas existían.
- Cuándo podría revisarse.

Las ADR evitan que el proyecto cambie de dirección por decisiones impulsivas o pérdida de contexto.

---

# Formato

Cada ADR deberá contener:

- Estado
- Contexto
- Decisión
- Consecuencias

---

# ADR-001

## Nombre

La documentación oficial es la fuente de verdad.

## Estado

Aceptada.

## Contexto

El proyecto dejó de depender del historial de conversaciones para documentar su funcionamiento.

## Decisión

Toda regla funcional o arquitectónica deberá registrarse dentro de `docs/`.

Las conversaciones sirven para diseñar.

La documentación oficial representa el comportamiento del sistema.

## Consecuencias

- Menor dependencia del historial.
- Incorporación más sencilla de nuevos desarrolladores.
- Mayor consistencia del proyecto.

---

# ADR-002

## Nombre

No refactorizar código estable.

## Estado

Aceptada.

## Contexto

Un refactor innecesario aumenta el riesgo de introducir errores.

## Decisión

El código estable no se modifica únicamente por razones estéticas.

Todo refactor deberá justificar un beneficio funcional o de mantenimiento.

## Consecuencias

- Mayor estabilidad.
- Menor riesgo en producción.

---

# ADR-003

## Nombre

Las APIs actuales permanecen bajo `app/api/orders`.

## Estado

Aceptada.

## Contexto

La estructura actual evolucionó durante el desarrollo.

Mover las rutas únicamente por organización implica riesgo.

## Decisión

La reorganización de APIs se realizará únicamente mediante un refactor planificado.

## Consecuencias

La estructura actual permanece estable hasta una futura versión mayor.

---

# ADR-004

## Nombre

Row Level Security es obligatorio.

## Estado

Aceptada.

## Contexto

La seguridad depende de las políticas RLS.

## Decisión

Nunca desactivar RLS en producción.

Toda tabla nueva deberá contar con políticas de acceso.

## Consecuencias

- Mayor seguridad.
- Aislamiento de datos.

---

# ADR-005

## Nombre

El vendedor controla la red de establecimientos disponibles.

## Estado

Aceptada.

## Contexto

El cliente únicamente debe elegir entre establecimientos previamente autorizados por el vendedor.

## Decisión

El cliente nunca podrá buscar establecimientos arbitrarios.

Siempre elegirá uno de los propuestos por el vendedor.

## Consecuencias

- Mejor control operativo.
- Menor riesgo logístico.
- Flujo consistente.

---

# ADR-006

## Nombre

Los vencimientos logísticos se resuelven con timestamps persistidos, RPC idempotentes y jobs protegidos.

## Estado

Aceptada.

## Contexto

Los plazos de entrega, recolección y devolución no pueden depender de que un usuario mantenga abierta una pantalla ni del reloj local del navegador.

## Decisión

Cada plazo comienza en un timestamp persistido en `pedidos`:

- `establecimiento_aceptado_at`
- `recibido_en`
- `devolucion_iniciada_at`

Los cambios automáticos de estado se ejecutan mediante jobs protegidos por `CRON_SECRET`, y cada transición se delega a una RPC idempotente.

El frontend únicamente representa el tiempo restante.

## Consecuencias

- Los vencimientos continúan aunque nadie use la aplicación.
- Se evita depender del navegador.
- Se reducen dobles cancelaciones, devoluciones o notificaciones.
- Los timers pueden mostrar un breve intervalo vencido antes de la siguiente ejecución del job.

---

# ADR-007

## Nombre

La devolución por falta de recolección forma parte de la máquina oficial de estados.

## Estado

Aceptada.

## Contexto

Un paquete no recogido no puede permanecer indefinidamente en el establecimiento.

## Decisión

Después de 48 horas en `pendiente_recoleccion`, el pedido pasa a `devolucion_pendiente`.

El vendedor dispone de 48 horas adicionales para recogerlo.

La devolución termina en:

- `devuelto`
- `custodia_vencida`

## Consecuencias

- Se delimita la responsabilidad temporal del establecimiento.
- El vendedor recibe una oportunidad formal para recuperar el paquete.
- El tracking requiere una ruta específica para devoluciones.
- Los Términos y Condiciones deberán reflejar estos plazos.

---

# ADR-008

## Nombre

La resolución de participantes en evaluaciones se realiza exclusivamente en servidor.

## Estado

Aceptada.

## Contexto

Las primeras implementaciones permitían que el frontend enviara `evaluador_id` y `evaluado_id`, generando posibles inconsistencias.

## Decisión

La API obtiene automáticamente los participantes a partir del pedido.

El frontend únicamente envía:

- `pedido_id`
- `rating`
- `comentario`
- `tipo_evaluador`
- `tipo_evaluado`

## Consecuencias

- Mayor seguridad.
- Menor lógica en el cliente.
- Imposibilidad de falsificar participantes.
- Arquitectura consistente.

---

# ADR-009

## Nombre

Las Coins representan un prepago y se consumen al iniciar la prestación del servicio.

## Estado

Aceptada.

## Contexto

Inicialmente las Coins se consumían al crear un pedido.

Con la incorporación del dominio Billing se identificó que la creación del pedido no representa el inicio efectivo de la prestación del servicio.

El servicio comienza cuando el establecimiento recibe físicamente el paquete.

## Decisión

Las Coins representan un prepago del servicio.

Su ciclo de vida será:

- Disponible.
- Reservada al crear el pedido.
- Consumida cuando el establecimiento recibe el paquete.

El evento oficial que provoca el consumo será la transición del pedido a `pendiente_recoleccion`.

## Consecuencias

- Se separa el prepago del consumo efectivo.
- El flujo económico queda alineado con el inicio del servicio.
- Billing utiliza un evento único para iniciar facturación y liquidaciones.
- Las cancelaciones anteriores a la recepción liberan la reserva de la Coin.

---

# ADR-010

## Nombre

Dropit centraliza todo el proceso de facturación.

## Estado

Parcialmente reemplazada por ADR-011.

## Contexto

El vendedor interactúa únicamente con Dropit durante todo el proceso de facturación.

La plataforma coordina internamente la emisión de los documentos necesarios sin requerir que el vendedor contacte directamente al establecimiento.

## Decisión

Toda solicitud de factura se realiza desde Dropit.

Internamente Billing administra:

- la factura correspondiente a la comisión de Dropit;
- la solicitud de factura al establecimiento;
- la recepción y validación de los documentos fiscales;
- la liberación de la liquidación cuando corresponda.

El vendedor nunca interactúa directamente con el establecimiento para obtener sus facturas.

## Consecuencias

- Experiencia consistente.
- Un único punto de contacto para el vendedor.
- Menor carga operativa.
- Billing se convierte en el dominio responsable de la facturación y las liquidaciones.

---

# ADR-011

## Nombre

CFDI externo del establecimiento, validación fiscal por Dropit y conciliación mensual separada.

## Estado

Aceptada.

## Contexto

El diseño inicial contemplaba que una solicitud generara dos facturas y que Dropit coordinara la emisión por pedido. Esto implicaba que Dropit pudiera emitir en nombre del establecimiento o custodiar/operar sus certificados, además de acoplar la validación fiscal con la liberación económica.

Durante la implementación se validó que el establecimiento puede emitir su CFDI externamente y que Dropit puede verificarlo contra la operación y contra SAT mediante PAC, sin asumir la emisión en nombre del establecimiento. También se decidió abandonar la liquidación por retiro como arquitectura objetivo y conciliar por periodos mensuales.

## Decisión

- El vendedor solicita factura exclusivamente desde Dropit.
- La solicitud crea actualmente el CFDI requerido al establecimiento; no una factura Dropit por pedido.
- El establecimiento emite externamente el CFDI por el valor bruto real del servicio y carga XML + PDF.
- Dropit valida emisor, receptor, monto y vigencia fiscal mediante PAC/SAT.
- Un CFDI válido queda `emitida`, pero no libera automáticamente el balance.
- `balance_movimientos` es la fuente financiera operativa; `settlements` no se usa para nueva lógica.
- El pago al establecimiento se resolverá mediante cierre y conciliación mensual.
- La comisión de Dropit se plantea mediante CFDI consolidado mensual por establecimiento, sujeto a validación fiscal final con contador.

Esta decisión reemplaza las partes de ADR-010 que implicaban emisión de factura Dropit por pedido o liberación automática de liquidación al recibir el CFDI. Se conserva de ADR-010 el principio de que el vendedor gestiona la solicitud y seguimiento desde Dropit.

## Consecuencias

- Dropit no necesita custodiar el CSD del establecimiento para este flujo.
- Se reduce el riesgo de emitir fiscalmente en nombre de terceros.
- La validación documental y el pago quedan desacoplados.
- El establecimiento conserva la responsabilidad de emitir su CFDI.
- Se requiere un proceso administrativo mensual de conciliación.
- La política de incumplimiento/reembolso y el disparador fiscal del CFDI mensual de comisión deben cerrarse con contador y Términos y Condiciones.

# ADR-012

## Nombre

Retiros por movimientos después del cierre mensual, con solicitud global multi-establecimiento.

## Estado

Aceptada, implementada y validada en QA y Producción.

## Contexto

ADR-011 estableció `balance_movimientos` como fuente financiera y separó validación fiscal de liquidación. Durante el diseño del cierre mensual se concluyó que eliminar por completo la solicitud de retiro quitaba al establecimiento control sobre cuándo cobrar servicios ya ganados y dificultaba agrupar varios establecimientos de una misma cuenta. El modelo anterior de retiro por monto arbitrario, FIFO y partición de movimientos tampoco garantizaba trazabilidad exacta entre solicitud y servicios pagados.

## Decisión

- El cierre mensual habilita elegibilidad; no fuerza el retiro completo del periodo.
- La zona horaria oficial para determinar el mes cerrado es `America/Mexico_City`.
- El establecimiento selecciona movimientos concretos de `balance_movimientos`; no captura un monto.
- El saldo de meses cerrados no expira y puede mezclarse entre periodos.
- Una solicitud puede incluir movimientos de varios establecimientos pertenecientes al mismo usuario.
- `retiros` funciona como cabecera global; `retiro_detalles` conserva subtotales por establecimiento; `retiro_aplicaciones` define los movimientos exactos y su snapshot monetario.
- Un movimiento no puede pertenecer a dos retiros activos (`pending`/`approved`). Un retiro `reversed` conserva historial pero libera sus movimientos.
- El pago sigue `pending → approved → paid`; el rechazo es `pending → reversed`.
- Al pagar se actualizan únicamente los movimientos seleccionados. Se elimina FIFO, split y generación de sobrantes.
- Backend calcula montos y valida propiedad/elegibilidad; el frontend nunca es autoridad financiera.

Esta ADR precisa y reemplaza únicamente la parte de ADR-011 que describía una conciliación mensual sin retiro elegido por el establecimiento. Se mantienen de ADR-011 `balance_movimientos` como fuente financiera, el desacoplamiento fiscal y el no uso de `settlements` para nueva lógica.

## Consecuencias

- Existe trazabilidad pedido → movimiento → aplicación → retiro.
- El establecimiento conserva control sobre cuándo cobrar saldo ya ganado.
- Una cuenta puede retirar conjuntamente saldo de varias sucursales.
- El administrador paga exactamente lo solicitado, sin selección FIFO implícita.
- Rechazar una solicitud no destruye historial.
- La creación y actualización crítica se ejecutan mediante RPC transaccionales con `FOR UPDATE`, evitando doble selección concurrente y estados parciales.
- QA validó solicitud, bloqueo de reutilización activa, rechazo/liberación, aprobación y pago exacto.
- La migración a Producción se realizó de forma controlada el 08/09/2026, inspeccionando previamente el esquema existente y aplicando únicamente las diferencias necesarias para el flujo de Retiros


---

# ADR-013

## Nombre

La capacidad se reserva cuando el cliente selecciona el establecimiento.

## Estado

Aceptada, implementada y validada en QA y Producción.

## Contexto

El modelo anterior descontaba capacidad en cada establecimiento candidato al momento de crear un pedido.

Esto provocaba que una misma orden reservara capacidad simultáneamente en varios establecimientos aunque el cliente finalmente utilizara sólo uno.

Además, un vendedor con múltiples pedidos podía seleccionar repetidamente los mismos establecimientos como candidatos y reducir artificialmente su disponibilidad sin que existieran reservas reales.

## Decisión

- Los establecimientos incluidos en `pedido_establecimientos` son únicamente candidatos y no consumen capacidad.

- La capacidad se reserva cuando el cliente selecciona un establecimiento concreto.

- La selección se ejecuta transaccionalmente mediante `confirmar_establecimiento_pedido`.

- La operación valida que el establecimiento pertenezca a los candidatos del pedido, comprueba capacidad disponible, bloquea el establecimiento para evitar sobreasignación concurrente, descuenta una unidad y asigna el establecimiento al pedido.

- Si el establecimiento rechaza, `rechazar_establecimiento_pedido` libera la capacidad reservada y devuelve el pedido a `creado`.

- La aceptación del establecimiento no realiza un segundo descuento; conserva la reserva existente.

- Las cancelaciones manuales y automáticas liberan únicamente la capacidad del establecimiento efectivamente reservado.

- La entrega o devolución libera la reserva al finalizar el flujo correspondiente.

## Consecuencias

- La capacidad representa compromisos reales y no establecimientos potenciales.

- Un vendedor no puede acaparar capacidad únicamente seleccionando establecimientos candidatos.

- La capacidad disponible puede cambiar entre la creación del pedido y la selección del cliente.

- Si al momento de la selección ya no existe capacidad, el establecimiento no puede ser confirmado.

- La reserva y el cambio de estado se realizan en una misma operación transaccional, evitando asignaciones sin capacidad o descuentos parciales.

- Las liberaciones afectan únicamente al establecimiento que tenía la reserva.

- El modelo fue validado en QA para `small` y `medium`, incluyendo selección, rechazo, aceptación, entrega, cancelación manual y cancelación automática.
---

# ADR-014

## Nombre

Protección pagada con compensación explícita entre Stripe y Orders.

## Estado

Aceptada, implementada y validada en QA.

## Contexto

El cobro de protección ocurre en Stripe y la creación del pedido y su registro de protección ocurren en PostgreSQL. No existe una transacción distribuida que pueda confirmar o revertir ambas plataformas como una sola operación. Cobrar primero sin compensación podía dejar un pago exitoso sin pedido o sin `pedido_protecciones`.

## Decisión

- El PaymentIntent de protección se crea server-side para un vendedor autenticado y conserva `vendedor_id` en metadata.
- Después de un pago exitoso se crea el pedido mediante `crear_pedido_con_coin` y posteriormente se registra `pedido_protecciones`.
- Si falla la creación del pedido después del cobro, se solicita un refund compensatorio.
- Si el pedido fue creado pero falla `pedido_protecciones`, el pedido se cancela mediante la API oficial, recuperando la Coin por las reglas normales, y después se solicita el refund.
- El endpoint de refund valida sesión, propiedad del PaymentIntent y estado del pago.
- Los refunds usan una idempotency key determinística por PaymentIntent para tolerar reintentos sin crear reembolsos independientes.
- Correos, defaults y cierre exitoso de UI ocurren después de completar el estado crítico de pedido/protección.

## Consecuencias

- Se evita dejar intencionalmente un cobro sin compensación ante los fallos controlados del flujo.
- La cancelación reutiliza la lógica oficial de Orders y no replica manualmente el reintegro de Coins.
- QA validó tanto el happy path como el fallo forzado de `pedido_protecciones`, comprobando pedido cancelado, movimiento `reintegro_cancelacion` y refund exitoso en Stripe.
- La solución no equivale a atomicidad distribuida: persiste una ventana ante crash o pérdida de conectividad entre operaciones externas. Una reconciliación/webhook adicional puede incorporarse si el volumen operativo lo requiere.

---

# ADR-015

## Nombre

Recepción física y generación de balance como una sola transacción.

## Estado

Aceptada, implementada y validada en QA y Producción.

## Contexto

La recepción física actualizaba primero el pedido a `pendiente_recoleccion` y posteriormente intentaba crear `balance_movimientos`.

Si fallaba la determinación del valor financiero o la creación del movimiento, el pedido podía quedar recibido sin saldo asociado al establecimiento.

Además, conocer folio y `codigo_vendedor` no debía ser suficiente para ejecutar una transición reservada al establecimiento asignado.

## Decisión

- `POST /api/orders/recibido` requiere Bearer token.
- El servidor valida que el usuario autenticado sea propietario del establecimiento asignado.
- `getOrderServiceValue` determina el bruto antes de realizar cualquier mutación crítica.
- La recepción se delega a `recibir_pedido_con_balance`.
- La RPC bloquea el pedido con `FOR UPDATE`.
- La generación de `codigo_entrega`, creación de `balance_movimientos`, transición a `pendiente_recoleccion` y registro de `recibido_en` ocurren en una sola transacción.
- Si falla cualquiera de esas operaciones, toda la recepción hace rollback.
- La RPC es `SECURITY DEFINER` y sólo `service_role` puede ejecutarla.
- QR, Storage y correo permanecen fuera de la transacción financiera.

## Consecuencias

- No puede confirmarse una recepción crítica sin crear simultáneamente su movimiento financiero.
- Los errores de trazabilidad financiera dejan el pedido en su estado anterior.
- El establecimiento que recibe queda vinculado al mismo `establecimiento_uuid` utilizado para generar su saldo.
- Las operaciones externas no prolongan ni condicionan la transacción de PostgreSQL.
- QA validó rollback ante fallo financiero y el flujo end-to-end.
- Producción validó un pedido real de prueba con bruto de $90.00, comisión de $9.00, IVA de $1.44 y neto de $79.56.


---

# ADR-016

## Nombre

El rol se origina en el flujo de alta y OAuth requiere aceptación legal explícita.

## Estado

Aceptada, implementada y validada en QA.

## Contexto

El flujo histórico creaba `profiles` sin rol y enviaba al usuario a `/seleccionar-rol`, donde una cuenta autenticada podía elegir libremente vendedor, establecimiento o comprador. Esto contradecía los registros específicos de vendedor/establecimiento y permitía cambiar la intención de alta después de autenticarse.

Google OAuth añadía otro problema: crear/autenticar la cuenta no exigía una acción explícita de aceptación de Términos y Aviso de Privacidad.

## Decisión

- El rol operativo proviene del flujo de alta iniciado y no de una selección posterior al login.
- Los registros por correo envían el rol de origen; el trigger sólo admite roles públicos permitidos y excluye `admin`.
- La aceptación legal se persiste en `aceptaciones_legales` con versiones documentales y timestamp.
- Autenticarse mediante Google no constituye aceptación legal.
- El contexto OAuth `vendor` o `establishment` se conserva hasta `/post-login`, pero nunca sustituye un `profiles.role` ya asignado.
- Un OAuth nuevo sin rol debe pasar por `/completar-registro`, aceptar explícitamente los documentos y ejecutar `completar_registro_oauth`.
- La RPC asigna rol y aceptación legal dentro de una misma transacción y no permite cambiar un rol existente.
- `/seleccionar-rol` se elimina.
- `admin` continúa siendo una asignación controlada y no puede originarse desde registro público.

## Consecuencias

- Registro por correo y OAuth comparten una regla consistente: la cuenta queda asociada al tipo de alta que inició.
- Existe evidencia versionada de aceptación legal independiente de la mera creación/autenticación del usuario.
- Un parámetro `role` manipulado no puede convertir una cuenta existente a otro rol.
- OAuth puede tener temporalmente `profiles.role = NULL`; ese estado representa un registro incompleto y no una cuenta operativa.
- La eliminación de `/seleccionar-rol` reduce una vía de autoasignación de privilegios desde cliente.
- QA validó los flujos de vendedor y establecimiento tanto por correo como por Google OAuth.

---

# ADR-017

## Nombre

Horarios de establecimientos normalizados e informativos.

## Estado

Aceptada e implementada en QA.

## Contexto

El campo histórico `establecimientos.horario` no representa adecuadamente horarios distintos por día, múltiples intervalos en una misma jornada ni días cerrados.

Además, utilizar el horario para decidir automáticamente si un establecimiento está disponible introduciría un comportamiento de entrega inmediata que no corresponde al modelo operativo de Dropit. Dropit coordina entregas y recolecciones programadas entre vendedores, clientes y establecimientos; no funciona como un sistema de disponibilidad instantánea tipo Uber.

## Decisión

- Los nuevos horarios estructurados se almacenan en `establecimiento_horarios`.
- Cada fila representa un intervalo de un día.
- Un día puede contener múltiples intervalos.
- Un día sin intervalos se considera cerrado.
- Los horarios se relacionan mediante `establecimientos.uuid`.
- La edición reemplaza la configuración mediante `reemplazar_horarios_establecimiento`.
- `establecimientos.horario` permanece temporalmente por compatibilidad.
- Los horarios son informativos y sirven para coordinación.
- El horario actual no determina automáticamente la visibilidad o disponibilidad del establecimiento.
- `activo` continúa siendo el atributo separado de participación/visibilidad mientras no exista una decisión posterior que lo sustituya.

## Consecuencias

- La UI puede representar horarios reales más complejos sin almacenar JSON o texto gigante.
- Los establecimientos pueden tener varios periodos de atención en un mismo día.
- La aplicación no debe introducir etiquetas o filtros como `Abierto ahora` para determinar disponibilidad operativa basándose únicamente en estos horarios.
- Una futura migración puede retirar el campo legado cuando ningún flujo dependa de él.

---

# ADR-018

## Nombre

Onboarding educativo persistente y versionado por funcionalidad.

## Estado

Aceptada e implementada en QA.

## Contexto

Las nuevas funciones de Dropit necesitan explicación inicial sin mostrar repetidamente instrucciones a usuarios que ya conocen el flujo. Persistir este estado sólo en el navegador impediría compartirlo entre dispositivos y dificultaría volver a presentar una introducción cuando una funcionalidad cambie significativamente.

El onboarding educativo tampoco debe confundirse con requisitos legales, fiscales u operativos.

## Decisión

- El estado se persiste en `user_onboarding`.
- Se identifica mediante `user_id`, `feature` y `version`.
- La combinación es única.
- Los estados admitidos son `completed` y `skipped`.
- Omitir una introducción cuenta como experiencia vista para esa versión.
- Una nueva versión puede volver a presentar el onboarding sin eliminar el historial anterior.
- El primer uso implementado es `establishment_panel`, versión `1`.
- La presentación utiliza `OnboardingModal`.
- La persistencia y reglas de negocio permanecen fuera del componente visual.
- El onboarding educativo se mantiene independiente de configuración fiscal, aceptación legal y otras condiciones operativas.

## Consecuencias

- La experiencia de primera vez permanece consistente entre sesiones.
- El usuario no recibe repetidamente instrucciones que ya completó u omitió.
- Dropit puede introducir futuras versiones educativas de forma controlada.
- Las pantallas pueden compartir un lenguaje visual sin acoplar la persistencia al componente.



---

# ADR-019

## Nombre

Separación de liberación fiscal V2 y elegibilidad semanal de retiros.

## Estado

Aceptada como decisión funcional. Liberación financiera implementada y probada en QA; periodicidad semanal, control CFDI y facturación consolidada pendientes de implementación y validación fiscal. **No desplegada en Producción.**

## Contexto

ADR-011 y ADR-012 definieron facturación desacoplada y retiros posteriores al cierre mensual. El modelo V2 determina retenciones por pedido y necesita distinguir saldo financieramente determinado de saldo elegible para solicitar retiro. Producto acordó habilitación semanal los lunes, sin permitir solicitar retiros de pedidos con CFDI requerido todavía pendiente.

## Decisión

1. `determinar_fiscalmente_movimiento_v2` fija importes fiscales y snapshot sin liberar el estado financiero.
2. `liberar_movimiento_financiero_v2` permite `pending → available` solo en V2 fiscalmente `determinado` o `no_sujeto` documentado; no verifica CFDI ni corte semanal.
3. El retiro V2 tendrá cortes lunes-domingo (hora `America/Mexico_City`) y será solicitable desde el lunes siguiente; los CFDI requeridos no validados bloquean solo sus movimientos. Validaciones posteriores al corte habilitan el movimiento en el lunes siguiente.
4. V1 conserva su elegibilidad mensual; la implementación actual de `crear_retiro_desde_movimientos` continúa mensual hasta una modificación explícita y probada.
5. Dropit generará liquidación semanal detallada por establecimiento; se propone CFDI semanal consolidado **de comisiones Dropit**, separado del documento de liquidación y de los CFDI de custodia emitidos por establecimientos. Confirmar tratamiento con contador antes de automatizar timbrado.
6. Las retenciones se determinan por pedido con reglas vigentes parametrizadas y se concilian mensualmente para declaración y entero al SAT. Para 2027 se crearán nuevas vigencias, conservando snapshots históricos.
7. Tres CFDI vencidos y no regularizados motivarán suspensión operativa y solicitud de reingreso mediante soporte; definición exacta de conteo, notificación y regularización pendiente.

## Alcance y consecuencias

Esta ADR **reemplaza para V2 como objetivo** la periodicidad mensual de ADR-011/ADR-012, sin invalidar su implementación V1 existente ni su trazabilidad por movimientos. La decisión semanal **no está aún desplegada**. Se requiere adaptar backend, SQL de retiro, controles de aprobación/pago, conciliación, UI, pruebas end-to-end y documentación legal. No se asume que el CFDI semanal de comisiones sea el CFDI del pago al establecimiento.


---

# ADR-020

## Nombre

Corte semanal de retiros y control manual de pagos en lanzamiento.

## Estado

Aceptada e implementada parcialmente en QA el 15/11/2026. Sin despliegue a Producción ni E2E de retiro/pago completado.

## Contexto

ADR-012 estableció retiro manual posterior al cierre mensual; ADR-019 propuso cortes semanales para V2 y mantener V1 mensual. Se decidió reducir la espera de cobro y conservar revisión y dispersión manual por Dropit durante el arranque.

## Decisión

1. Corte lunes 00:00 `America/Mexico_City`; los movimientos de semanas anteriores pueden solicitarse si cumplen condiciones financieras y fiscales.
2. El establecimiento solicita expresamente el retiro; Dropit aprueba y realiza la transferencia manualmente; el administrador registra la referencia y confirma `paid`. No hay pago automático ni retiro generado por el corte.
3. Se modificó en QA la RPC **compartida** `crear_retiro_desde_movimientos` de mes a semana, por lo que **V1 y V2 quedan bajo corte semanal en QA**. Esto sustituye en QA la periodicidad descrita en ADR-012 y el objetivo de preservar V1 mensual de ADR-019; revisar compatibilidad histórica antes de migrar a Producción.
4. La RPC exige `available`, propiedad, cuenta bancaria, no duplicidad activa y, en V2, determinación fiscal resuelta y neto positivo. La UI Balance filtra por semana cerrada y `available`.
5. El bloqueo por CFDI requerido, previsto en ADR-019, **no está implementado en la RPC actual**; sigue pendiente. Las retenciones por otros regímenes y el E2E de aprobación, pago y factura consolidada tampoco están validados.
6. La automatización de pagos se pospone explícitamente a una fase futura.

## Validación y alcance

QA: función verificada con `SEMANA_NO_CERRADA`; Balance carga tras ajustes; movimiento 70 del pedido 94, $62.64, `available`/`determinado`, todavía no elegible el 15/11/2026. Pendiente comprobar solicitud desde el lunes 16/11/2026, aprobación, pago y facturación; pendiente migración a Producción.

---

# ADR-021

## Perfil fiscal único compartido por establecimientos de una cuenta

**Estado:** Aceptada. Datos QA alineados; garantía completa de DB/API pendiente de revisión.  
**Fecha:** 29/11/2026

### Contexto

Los establecimientos pertenecen a una cuenta de usuario. Permitir que cada ubicación tenga identidad fiscal diferente crea duplicidad de identidad y puede producir CFDI al receptor incorrecto. La revisión QA encontró asignaciones divergentes que se corrigieron para usar el perfil fiscal del titular.

### Decisión

Cada usuario propietario tendrá un perfil fiscal común para todos sus establecimientos. `establecimientos.fiscal_profile_id` debe referir al perfil común del usuario. La interfaz no ofrecerá perfiles diferentes por establecimiento. No alterar los snapshots ni movimientos históricos ya determinados o pagados.

### Consecuencias

- Al crear/editar establecimiento, validar titularidad del perfil y que coincida con el perfil común de la cuenta.
- Revisar si la unicidad y consistencia están protegidas en base de datos y todas las APIs; una restricción solo visual no satisface la regla.
- Cambiar el perfil común debe tener una política para snapshots nuevos y preservar evidencia histórica.

---

# ADR-022

## Separación del CFDI de comisión y el estado informativo de liquidación

**Estado:** Aceptada; probada en QA/local. Despliegue a Vercel pendiente.  
**Fecha:** 29/11/2026

### Contexto

El CFDI de Dropit acredita los ingresos por comisión e IVA de comisión. El establecimiento necesita además entender cuánto recibió por los servicios y cómo se compone el neto del retiro. Mezclar conceptos en un único comprobante puede atribuir carácter fiscal a un desglose informativo.

### Decisión

Después de confirmar un retiro como `paid`, emitir un CFDI Dropit consolidado por retiro solo por la comisión e IVA de comisión y producir, por separado, un estado de liquidación PDF informativo. Este PDF lista importes ya persistidos, incluye retenciones guardadas en cada snapshot y no es CFDI ni recalcula determinaciones fiscales. El fallo documental nunca revierte el pago confirmado.

La generación de estado acepta movimientos V2 en MXN con importes consistentes. Retiros V1 o mixtos se excluyen sin modificar su historial.

### Consecuencias

- Mantener APIs autenticadas, archivos privados y `tipo_emisor = dropit` asociado a `retiro_id`.
- La tasa/base de retenciones conserva la advertencia de validación profesional; el PDF no prueba su aplicabilidad.
- Verificar filtros del panel, signos negativos, entorno PDF/PAC y descarga en Vercel antes de cerrar despliegue.

---

# ADR-023

## Confirmación de correo y recuperación mediante Supabase Auth nativo

**Estado:** Aceptada e implementada en QA/local; pruebas funcionales y negativas acordadas realizadas. Producción y mejoras adicionales pendientes.
**Fecha:** 20/12/2026

### Contexto

El registro combinaba `signUp` con una ruta propia que generaba magic links administrativos y enviaba correo mediante Resend. En QA se detectó confirmación automática por configuración y una cuenta sin contraseña almacenada; no se demostró la causa de esta última. Se requiere separar confirmación de alta de inicio de sesión y conservar identidad, rol y aceptación legal al alternar proveedores.

### Alternativas

- Mantener envío y generación administrativa propios.
- Delegar confirmación, recuperación y tokens a Supabase Auth, con SMTP Resend y plantillas institucionales.

### Decisión

Adoptar la segunda alternativa. Habilitar Confirm email; usar `signUp` y `resetPasswordForEmail`, verificar TokenHash en `/auth/confirm` con tipos `email` y `recovery` según plantilla y usar `updateUser` para cambiar contraseña. Retirar el endpoint propio de verificación. Mantener OAuth, reglas de rol, aceptación legal y correos operativos/fiscales existentes. La vinculación de identidades verificadas por correo se deja a Supabase; no crear cuentas paralelas ni reasignar roles por proveedor.

### Consecuencias

- Plantillas y SMTP son configuración externa por entorno; homologar visualmente sin asumir sincronización automática con TypeScript.
- QA comprobó una cuenta email → Google con dos identidades y una aceptación legal; recuperación y acceso posterior reportados exitosos. No generalizar a Google-first sin pruebas.
- Reenvío reportado funcional (mecanismo no inspeccionado). Tipos de token restringidos, pruebas negativas acordadas correctas y logs sanitizados. Helper administrativo sin uso eliminado del cliente público.
- Secure password change habilitado en QA; recuperación posterior validada. Mantener mínimo de seis caracteres sin requisitos adicionales por ahora. Prueba de sesión antigua y expiración específica pendientes.
- Protección de acceso directo y mensajes visuales de error se difieren al siguiente commit. Producción pendiente. No eliminar tablas históricas sin comprobar dependencias.
- No se cambia el modelo financiero ni el flujo operativo.

# ADR-024

## Nombre

Chat guiado compartido para información y onboarding

## Estado

Aceptada.

## Contexto

Dropit necesita responder preguntas frecuentes en la landing y en la app, capturar solicitudes de contacto y facilitar el onboarding de establecimientos. El contenido de referencia ya está redactado y no requiere respuestas generativas.

## Decisión

Usar un widget JavaScript compartido y alojado con la app de Next.js. El widget presenta menús y respuestas precargadas, no acepta texto libre y no usa un modelo de IA. El servidor crea o etiqueta contactos en Wix CRM mediante Wix Contacts API. Para establecimientos, el widget ofrece después la página de Wix Bookings; Bookings administra reservas y sincroniza disponibilidad con los calendarios de Google del equipo.

La llamada de onboarding de 30 minutos corresponde a establecimientos. El alta de emprendedores continúa en la app. Los datos de contacto sólo se envían después de que la persona complete el formulario y acepte el Aviso de Privacidad y el contacto sobre su solicitud. No se guarda la transcripción del chat.

## Consecuencias

- Wix API key y site ID se guardan como variables privadas en Vercel; nunca se exponen al widget.
- Wix requiere configurar etiquetas, Bookings, miembros del equipo y sincronización de calendarios.
- Los textos comerciales y operativos del widget deben mantenerse alineados con Términos, precios y reglas vigentes de Dropit.
- La agenda depende de un plan de Wix compatible con sincronización de calendarios y videoconferencia.
- Si se agregan texto libre, historial o más canales, revisar privacidad, controles de abuso y esta decisión arquitectónica.
