# Sistema de Mapas

> Documento Oficial

---

# Objetivo

Administrar la ubicación geográfica de establecimientos y apoyar la selección del punto de entrega.

---

# Tecnologías

- Leaflet
- Geocodificación
- Geolocalización del navegador

---

# Componentes

## MapaEstablecimientos

Mapa principal utilizado en:

- Crear pedido.
- Registro de establecimientos.
- Selección del punto de entrega.

---

# Funcionalidades

- Mostrar establecimientos.
- Seleccionar ubicaciones.
- Calcular distancias.
- Obtener ubicación actual.
- Buscar direcciones.
- Autocompletar direcciones con debounce y sesgo de proximidad cuando existe un punto seleccionado.
- Sincronizar búsqueda, geocodificación inversa y marcador seleccionado sin remontar dinámicamente `MapContainer`.

---

# Principios

El mapa es un apoyo visual.

Las decisiones del negocio nunca dependen exclusivamente de la ubicación geográfica.

## Tracking y scroll

En mapas embebidos dentro de páginas de tracking, `scrollWheelZoom` permanece desactivado para evitar que Leaflet procese eventos de rueda durante desmontajes/remounts del componente y para no capturar accidentalmente el scroll de la página. El zoom táctil y los controles del mapa permanecen disponibles.

## Agrupación de marcadores — Mobile V1 (29/11/2026)

- Dependencia exacta: `leaflet.markercluster@1.5.3`, con Leaflet 1.9.4 y react-leaflet 5.0.0 en el entorno revisado.
- `app/components/MapaEstablecimientos.js` incorpora la prop `agruparMarcadores` (por defecto `false`); Crear pedido la habilita. Los demás consumidores conservan su comportamiento previo.
- `MarcadoresAgrupados` usa `L.markerClusterGroup`, radio máximo de 50 px, zoom al grupo, spiderfy al máximo zoom y eliminación de capas fuera del área visible. Los popups muestran nombre, dirección y capacidades; su contenido textual se construye con `textContent`.
- Los marcadores se indexan por `uuid || id` en una referencia. Los cambios de selección actualizan sólo los iconos afectados; el callback de selección se mantiene mediante referencia. El grupo se reconstruye cuando cambia el conjunto de establecimientos y se limpia al desmontar.
- Crear pedido memoriza el conjunto filtrado con `useMemo`; el mapa recibe todos los resultados filtrados, no sólo las diez tarjetas visibles.
- Validado visualmente en móvil. No hay benchmark de miles de puntos ni consultas por viewport; la agrupación es del lado cliente y no reduce por sí misma la descarga desde Supabase.

## Mobile V3 — selección del cliente (01/12/2026)

`app/comprador/page.js` habilita `agruparMarcadores` y pasa el conjunto filtrado completo y la selección única. La lista visible se limita progresivamente de diez en diez, sin paginación de servidor. Se conserva orden por distancia y filtro de zona. Validar comportamiento de selección desde marcadores en QA; no se declara probado. El registro de establecimiento mantiene su mapa de ubicación; revisar tamaño en edición. No se añaden dependencias ni consultas geográficas nuevas.
