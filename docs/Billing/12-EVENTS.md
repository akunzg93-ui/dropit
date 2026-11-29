# Billing - Events

> Última actualización: 29/11/2026

## OrderReceivedByEstablishment

El flujo logístico genera el movimiento financiero del pedido mediante la función vigente de balance. El movimiento usa el importe nominal del tamaño, comisión vigente e inicia con `status = available`.

## InvoiceRequested

El vendedor solicita factura. Se crea `invoice_requests`, snapshot fiscal y el invoice pendiente del establecimiento.

## EstablishmentInvoiceUploaded

El establecimiento carga XML/PDF. Los documentos se almacenan y la factura pasa a `procesando`.

## EstablishmentInvoiceValidated

El CFDI supera validaciones locales y PAC/SAT. La factura pasa a `emitida`. Este evento no libera el balance.

## EstablishmentInvoiceRejected

La validación falla. La factura pasa a `error` con motivo trazable.

## EstablishmentPaid

El administrador confirma el pago del retiro. La transición se realiza antes de los procesos documentales posteriores; un error PAC/PDF no revierte `paid`.

## DropitRetirementCommissionInvoiceIssued (QA/local)

Después del pago, Dropit emite un CFDI consolidado por retiro para la comisión e IVA de comisión. No representa la factura del servicio del establecimiento.

## EstablishmentSettlementStatementGenerated (QA/local)

Se crea un PDF informativo con el desglose de importes financieros almacenados en movimientos V2 del retiro. El PDF no es CFDI y no determina legalmente retenciones.

La conciliación mensual continúa siendo una función distinta; no debe describirse como disparador del flujo documental probado por retiro.
