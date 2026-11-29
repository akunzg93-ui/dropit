# Billing - Legal Notes

## Objetivo

Documentar las decisiones fiscales, legales y operativas relacionadas con el dominio Billing antes de incorporarlas a los documentos legales oficiales de Dropit.

Este documento sirve como bitácora de trabajo entre producto, arquitectura, contador y asesor legal.

No representa los Términos y Condiciones oficiales de la plataforma.

---

# Decisiones aprobadas

## LN-001

### Facturación centralizada

El vendedor siempre solicitará sus facturas a través de Dropit.

Dropit será responsable de gestionar internamente el proceso de facturación sin requerir que el vendedor contacte directamente al establecimiento.

Estado:

✅ Aprobado.

---

## LN-002

### Coins

Las Coins representan un prepago del servicio.

No representan un producto independiente.

Su consumo ocurre cuando el establecimiento recibe físicamente el paquete e inicia la prestación efectiva del servicio.

Estado:

✅ Aprobado.

---

## LN-003

### Comisión Dropit

Dropit emitirá el CFDI correspondiente a la comisión generada por la plataforma.

Estado:

🟡 Aprobado como decisión de producto; pendiente de validación fiscal final con el contador.

---

## LN-004

### Factura del establecimiento

El establecimiento será responsable de emitir el CFDI correspondiente al servicio prestado.

Dropit gestionará la solicitud, recepción y validación del documento.

Estado:

🟡 Aprobado como decisión de producto; pendiente de validación fiscal final con el contador.

---

## LN-005

### Liquidaciones

La liberación del pago al establecimiento dependerá del cumplimiento de las condiciones definidas por la plataforma.

Estado:

✅ Aprobado.

Pendiente de definir la política exacta de liberación.

---

## LN-006

### Zona horaria fiscal

Todos los plazos de facturación de Dropit en México se calculan utilizando la zona horaria:

`America/Mexico_City`

El periodo para solicitar factura finaliza al comenzar el primer día del mes siguiente, conforme a dicha zona horaria.

Estado:

✅ Aprobado.

# Pendientes con contador

- Confirmar el momento fiscal en que nace la prestación del servicio.
- Confirmar el tratamiento fiscal definitivo de las Coins.
- Confirmar el modelo de facturación tipo Uber / inDrive.
- Confirmar el tratamiento fiscal cuando un establecimiento no emita CFDI.
- Confirmar el plazo oficial para solicitar facturas.
- Confirmar la política de cancelación de CFDI.
- Confirmar impuestos y retenciones aplicables.

---

# Pendientes para Términos y Condiciones

## Vendedores

- Solicitud de factura.
- Plazo para solicitarla.
- Administración de perfiles fiscales.
- Gestión centralizada por Dropit.

## Establecimientos

- Obligación de emitir CFDI cuando sea requerido.
- Plazo de emisión.
- Condiciones para liberar la liquidación.
- Consecuencias por incumplimiento.

## Dropit

- Facturación de la comisión.
- Gestión del proceso de facturación.
- Recepción y validación de CFDI.
- Política de liquidaciones.

---

## Principio

Ninguna modificación a los Términos y Condiciones deberá realizarse sin que previamente exista una decisión documentada en este archivo y validada con el asesor fiscal correspondiente.

---

## LN-007 — Política de retiros semanales V2 (decisión de producto, 20/10/2026)

- Corte lunes-domingo, hora `America/Mexico_City`; movimientos elegibles se solicitan desde el lunes siguiente.
- CFDI de custodia requerido pero no validado: el pedido no es elegible para retiro; no bloquea otros movimientos del mismo establecimiento. Validación posterior al corte: siguiente lunes.
- Liquidación semanal consolidada por establecimiento, distinta del CFDI de comisión que Dropit emite por sus ingresos y de los CFDI del servicio de custodia.
- Tres CFDI vencidos no regularizados: suspensión operativa y reingreso vía soporte, sujeto a definir plazos, notificaciones y tratamiento de saldos.
- Las retenciones se calculan por operación, con porcentajes vigentes confirmados operativamente con el contador; su declaración/entero se concilia mensualmente. Cambios 2027 se gestionarán por vigencias sin alterar snapshots anteriores.

**Estado:** decisión funcional aceptada, **no implementada** en el flujo de retiros. La aplicación exacta de reglas fiscales, CFDI consolidados y cláusulas legales requiere validación/documentación formal con contador y asesor legal. V1 permanece mensual.

## Estado de liquidación del retiro

El PDF llamado estado de liquidación es un documento informativo con desglose de importes persistidos en los movimientos y aplicaciones del retiro. No es CFDI, no sustituye comprobantes fiscales de servicio/comisión y no constituye por sí mismo una declaración o determinación de retenciones.

Las tasas y bases de retenciones almacenadas en los snapshots V2 incluyen reglas cuyo estado se documentó como provisional y cuya aplicabilidad al servicio Dropit requiere validación profesional. No modificar movimientos históricos pagados para reflejar cambios posteriores; cualquier corrección debe seguir un proceso contable/fiscal definido.
