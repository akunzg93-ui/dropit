# Billing - PAC Integration

> Última actualización: 29/11/2026

## Proveedor actual

QA utiliza SW Sapien mediante una capa de abstracción (`PacProvider`). El dominio no debe depender directamente de SW fuera del adapter.

## Emisión

El proveedor configurado por `getPacProvider()` emite en QA/local el CFDI de comisión Dropit después de que el retiro se confirma como `paid`. La emisión se realiza por retiro consolidando comisión e IVA de los movimientos elegibles. El flujo se mantiene separado de la factura del servicio que el establecimiento emite al vendedor.

La configuración fiscal del emisor es de servidor y utiliza `SW_RFC_EMISOR`, `SW_NOMBRE_EMISOR`, `SW_REGIMEN_EMISOR` y `SW_CP_EMISOR`. No incluir credenciales ni CSD en documentación o cliente. La configuración de estas variables en Vercel y la prueba del proveedor desde Producción están pendientes de verificación.

## Validación de CFDI externo

El establecimiento emite su CFDI fuera de Dropit. Dropit envía el XML al PAC para validación fiscal después de superar las validaciones locales.

Con SW se utiliza `/validate/cfdi`. El adapter no debe considerar válido un CFDI únicamente porque la petición HTTP sea 200. Debe interpretar la respuesta fiscal y aceptar únicamente un comprobante exitoso, localizado y `Vigente` ante SAT.

## Responsabilidades

PAC/SW:
- validación fiscal y consulta SAT;
- timbrado de CFDI cuando Dropit es emisor;
- UUID/XML de emisiones propias.

Dropit:
- validación de correspondencia con la operación;
- almacenamiento privado de XML/PDF;
- estados internos;
- trazabilidad y conciliación.

## PDF

El estado de liquidación es generado por el servicio PDF propio (`POST /generar-liquidacion` en local). No es un PDF fiscal emitido por PAC ni una representación del CFDI.

Para la prueba QA se comprobó la generación de representación PDF a partir del XML mediante SW. La arquitectura objetivo mantiene al XML timbrado como documento fiscal fuente y permite que Dropit genere su propia representación PDF para documentos propios, evitando dependencia visual del PAC.

## Seguridad

Credenciales, tokens y CSD nunca deben exponerse al cliente ni persistirse en documentación. Toda interacción con PAC se ejecuta en servidor mediante variables de entorno.

## Prueba de SW Test — 05/11/2026

Se utilizó el script QA existente `scripts/qa/emitir-cfdi-establecimiento-test.ts` con `BILLING_PAC_ENV=test` y `BILLING_PAC_PROVIDER=sw` para timbrar un comprobante de prueba destinado al pedido 85. Resultado: UUID `76C82B00-7655-46CB-9F87-6A367757111E`, XML `EST85-1793925191537.xml` y total `$60.00 MXN`.

La ejecución independiente del script requiere acceso a las variables de autenticación `SW_USER` y `SW_PASSWORD` en el proceso Node. No registrar credenciales ni tokens en documentación. La emisión de este CFDI fue una **preparación manual de prueba QA**, no una emisión automática del establecimiento dentro de Dropit.
