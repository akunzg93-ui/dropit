# Billing - Processes

> Última actualización: 29/11/2026

## P-001 Valor económico del servicio

Billing crea `balance_movimientos` por pedido con importe nominal de $60 MXN para `small` o $90 MXN para `medium`, comisión Dropit de 10%, IVA 16% sobre la comisión y estado inicial `available`. Los movimientos históricos no se recalculan cuando cambia la comisión vigente.

## P-002 Solicitud de factura

1. Validar vendedor y pedido.
2. Validar inicio del servicio y plazo.
3. Validar perfil fiscal.
4. Crear `invoice_requests`.
5. Guardar snapshot fiscal.
6. Crear `invoice` del establecimiento en `pendiente`.

## P-003 Carga de CFDI

1. Autenticar establecimiento.
2. Verificar propiedad del pedido.
3. Recibir XML/PDF.
4. Guardar en `billing-documents`.
5. Cambiar invoice a `procesando`.

## P-004 Validación CFDI establecimiento

1. Descargar XML.
2. Parsear CFDI.
3. Validar RFC emisor contra perfil del establecimiento.
4. Validar RFC receptor contra snapshot.
5. Validar total contra `monto_bruto`.
6. Persistir UUID/subtotal/total/fecha.
7. Validar fiscalmente con PAC/SAT.
8. Si es vigente: `emitida`; si falla: `error`.

## P-005 Conciliación mensual (pendiente)

Revisar líneas del periodo, cumplimiento documental, excepciones y autorización de pago. No forma parte del proceso de validación del CFDI.

## P-006 CFDI Dropit por retiro pagado (QA/local)

1. El administrador confirma el retiro como `paid` mediante `actualizar_retiro_admin`.
2. La aplicación suma `comision_monto` e `iva_monto` de las aplicaciones del retiro V2.
3. Dropit emite un CFDI consolidado por retiro de su comisión y su IVA; el documento queda asociado a `retiro_id` y se guarda en storage privado.
4. Un fallo PAC se registra como fallo de facturación sin revertir el pago.

No incluye el servicio facturado por el establecimiento ni las retenciones del movimiento. La periodicidad y tratamiento fiscal se deben confirmar con el especialista fiscal.

## P-007 Estado informativo de liquidación (QA/local)

Después de confirmar `paid`, se genera un PDF no fiscal con el desglose de cada movimiento V2 aplicado y los totales. La fuente son los importes y snapshots persistidos; no se recalculan retenciones. Se almacena de forma privada y el establecimiento lo descarga desde Facturas de Dropit.

El generador rechaza retiros mixtos/V1. Un error al crear el PDF no revierte el retiro. Ver [Documentos de retiros](./15-dropit-retirement-documents.md) para evidencia QA y pendientes de Vercel.
