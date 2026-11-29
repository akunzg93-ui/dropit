# Documentos de retiros: CFDI Dropit y estado de liquidación

> Última actualización: 29/11/2026  
> Estado: probado en QA local; despliegue a Vercel pendiente.

## Alcance y regla documental

Al confirmar un retiro como `paid`, Dropit genera dos documentos distintos para el establecimiento:

1. **CFDI de Dropit:** comprobante fiscal por la comisión de intermediación y el IVA correspondiente. En QA local se emite consolidado por retiro pagado; el subtotal se obtiene de la suma de `comision_monto`, el IVA de la suma de `iva_monto` y el total es la suma de ambos conceptos.
2. **Estado de liquidación:** PDF informativo que desglosa los movimientos del retiro. No es CFDI, no sustituye el comprobante fiscal ni modifica los importes históricos.

La factura del servicio que el establecimiento presta al vendedor es un flujo separado. No se mezcla con el CFDI de comisión de Dropit.

## Contenido del estado de liquidación

El documento muestra por pedido/establecimiento el folio, subtotal e IVA del servicio, retenciones ISR e IVA guardadas en el movimiento, comisión Dropit, IVA de la comisión y neto aplicado al retiro. También incluye totales del retiro y referencia de pago cuando existe.

La fuente son las aplicaciones del retiro (`retiro_aplicaciones`) y sus `balance_movimientos`; no se recalculan retenciones desde reglas vigentes. Por eso el documento explica qué importes se transfirieron según el snapshot financiero de cada movimiento.

## Elegibilidad y consistencia

El generador de la liquidación acepta retiros pagados con movimientos V2, en MXN, con aplicaciones consistentes con `neto_establecimiento`. Los retiros mixtos o con movimientos V1 producen `RETIRO_REQUIRES_V2_ONLY` y no se deben presentar como liquidaciones V2. No recalcular ni alterar movimientos históricos para hacerlos elegibles.

La consulta del panel debe evitar mostrar una liquidación para retiros que incluyan movimientos V1, sin versión, no pagados o inconsistentes. La actualización de ese filtro y su verificación local siguen pendientes al cierre de esta revisión documental.

## Flujos y almacenamiento

- El admin cambia el retiro a `paid` mediante `actualizar_retiro_admin`.
- La emisión del CFDI y la creación de la liquidación son pasos posteriores e independientes. Un fallo documental no revierte el pago confirmado.
- El CFDI y XML se guardan en el bucket privado `billing-documents`, bajo `retiros/{retiroId}/dropit/{invoiceId}/`.
- El PDF de liquidación se guarda en el mismo bucket privado bajo `retiros/{retiroId}/liquidacion/estado-liquidacion.pdf`.
- `GET /api/orders/billing/dropit-invoices` lista documentos Dropit asociados a retiros pagados del usuario.
- `GET /api/orders/billing/dropit-settlements/{retiroId}` verifica titularidad y retiro pagado, y descarga la liquidación; si no existe, puede generarla bajo demanda.
- El servicio local de PDFs expone `POST /generar-liquidacion` en `pdf-service`.

Los documentos se sirven desde APIs autenticadas; el bucket permanece privado y no se debe exponer su ruta como URL pública.

## Evidencia de QA local

Se probó el retiro con dos movimientos V2 pagados: subtotal de servicios $120.00 MXN, IVA de servicios $19.20, retenciones $6.30, comisión $12.00, IVA de comisión $1.92 y transferencia neta $118.98. El PDF resultante mostró el desglose por movimiento y los totales.

También se confirmó que un retiro histórico mixto V1/V2 es rechazado por el generador. El endpoint PDF inicialmente devolvió 404 porque el proceso activo no tenía cargada la ruta nueva; al reiniciar `npm run dev:all`, el servicio local expuso `/generar-liquidacion` y generó el PDF.

Esta evidencia corresponde a QA/local. No confirma despliegue a Vercel, configuración de variables de entorno en Producción ni pruebas de descarga en el entorno desplegado.

## Limitaciones fiscales y pendientes

- Las retenciones se imprimen desde `balance_movimientos`/`fiscal_snapshot`; las reglas guardadas pueden tener estado provisional. El PDF es explicativo y no declara ni certifica cumplimiento fiscal.
- La aplicabilidad de las retenciones y su fundamento deben validarse con el contador antes de tratarlas como determinación fiscal definitiva.
- Un movimiento histórico conserva el perfil y regla usados al determinarlo, aunque después se corrija el perfil del usuario. No reescribir snapshots ni importes ya pagados.
- Confirmar en Vercel las variables fiscales del emisor y el acceso del servicio de PDF; emitir/descargar un CFDI real desde Producción solo después de validar configuración y proveedor PAC.
- Revisar el formato de signos negativos en el PDF de liquidación. La corrección propuesta a guion ASCII aún requiere confirmar regeneración del documento.
- Desplegar el filtro V2-only del listado de liquidaciones y verificar que retire mixto/V1 no aparezca.

## Perfil fiscal de establecimientos

Un usuario propietario de establecimientos mantiene un único perfil fiscal compartido para todos sus establecimientos. `establecimientos.fiscal_profile_id` debe referir a ese perfil común; no se debe crear ni permitir un perfil fiscal distinto por establecimiento. Ver ADR-021. La alineación de los datos QA fue comprobada; la garantía global de base de datos/API sigue pendiente de revisión.
