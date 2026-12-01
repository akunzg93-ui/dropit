# Módulo Cliente

> Documento Oficial  
> Versión: 1.1  
> Estado: En construcción  
> Última actualización: 01/12/2026

# Objetivo

El cliente selecciona el punto de entrega, consulta el tracking y recoge el pedido.

Los nombres técnicos históricos bajo `/comprador` se mantienen por estabilidad; toda UX visible utiliza **cliente**.

# Pantallas

| Ruta | Responsabilidad |
|---|---|
| `/comprador` | Selección de establecimiento |
| `/comprador/validar-pedido` | Validación de folio |
| `/track/[folio]` | Seguimiento público |

# Flujo

1. Validar folio.
2. Elegir entre establecimientos propuestos por el vendedor que continúen activos al momento de la selección. Los candidatos inactivos se filtran en UI y la confirmación server-side vuelve a validar disponibilidad.
3. Confirmar el punto.
4. Esperar aceptación del establecimiento.
5. Consultar avance y plazos.
6. Recoger con código de entrega.

Si no recoge dentro de 48 horas desde `recibido_en`, el pedido inicia devolución al vendedor.

# Tracking

La pantalla pública muestra:

- estado actual;
- ruta normal o ruta de devolución;
- historial con descripciones y fechas;
- timer de 24 horas en `en_transito`;
- timer de 48 horas en `pendiente_recoleccion`;
- timer de 48 horas en `devolucion_pendiente`;
- aviso de `custodia_vencida`.

La consulta se realiza mediante `get_pedido_tracking`.

## Mobile V3 — 01/12/2026

- `app/comprador/page.js`: consulta de candidatos incluye `cp`; conserva filtro de activos, zona y orden por distancia. Búsqueda normalizada por nombre, dirección o CP (todas las palabras), `useMemo`, detalles expandibles con horario legado, zona y CP. Lista de diez en diez; búsqueda/zona reinician límite y expansión. No hay nueva consulta de horarios semanales.
- Selección única por id; el resumen busca en el conjunto completo para no perder selección al filtrar. Mapa recibe resultados filtrados y agrupación habilitada. Confirmación conserva POST `/api/orders/confirmado`; FlowGuideModal y redirección a tracking tras 6000 ms (antes 3000).
- `validar-pedido/page.jsx`: entrada de folio y estados visuales adaptados; RPC y navegación conservadas. Revisar umbral de autovalidación >=10 frente a folio de 11 caracteres.
- `track/[folio]/page.tsx`: resumen, pasos, avisos e historial compactos; plazos y RPC intactos. La consulta se realiza al cargar/cambiar folio, no hay actualización continua; revisar texto «tiempo real».
- `/evaluar/[pedidoId]`: UI compartida para cliente (vendedor y establecimiento) y vendedor (establecimiento), estrellas táctiles y comentario opcional de hasta 500 caracteres. Dos solicitudes consecutivas del cliente pueden producir registro parcial si falla la segunda; revisar API antes de corregir.
- Eliminada `/comprador/register` sin referencias encontradas en app/components/lib; no se elimina el rol buyer ni el flujo público. QA real de selección, marcadores, portapapeles HTTPS y evaluaciones pendiente.
