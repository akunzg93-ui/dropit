"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

function CrearPin({ seleccionado = false }) {
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width:${seleccionado ? "46px" : "38px"};
        height:${seleccionado ? "46px" : "38px"};
        border-radius:50% 50% 50% 0;
        background:#2563eb;
        transform:rotate(-45deg);
        display:flex;
        align-items:center;
        justify-content:center;
        box-shadow:0 8px 18px rgba(37,99,235,.35);
        border:${seleccionado ? "4px solid #bfdbfe" : "3px solid white"};
      ">
        <div style="
          transform:rotate(45deg);
          color:white;
          font-size:${seleccionado ? "22px" : "18px"};
          line-height:1;
        ">
          📦
        </div>
      </div>
    `,
    iconSize: seleccionado ? [46, 46] : [38, 38],
    iconAnchor: seleccionado ? [23, 46] : [19, 38],
    popupAnchor: [0, -40],
  });
}

function MarcadoresAgrupados({
  establecimientos,
  seleccionados,
  onMarkerClick,
}) {
  const map = useMap();

  const marcadoresRef = useRef(new Map());
  const onMarkerClickRef = useRef(onMarkerClick);

  const seleccionadosIds = useMemo(() => {
    return new Set(
      seleccionados.map((est) => est.uuid || est.id)
    );
  }, [seleccionados]);

  const seleccionadosIdsRef = useRef(seleccionadosIds);

  useEffect(() => {
    onMarkerClickRef.current = onMarkerClick;
  }, [onMarkerClick]);

  useEffect(() => {
    seleccionadosIdsRef.current = seleccionadosIds;
  }, [seleccionadosIds]);

  // Crear marcadores cuando cambien los establecimientos.
  useEffect(() => {
    const grupo = L.markerClusterGroup({
      maxClusterRadius: 50,
      showCoverageOnHover: false,
      zoomToBoundsOnClick: true,
      spiderfyOnMaxZoom: true,
      removeOutsideVisibleBounds: true,

      iconCreateFunction: (cluster) => {
        const cantidad = cluster.getChildCount();

        return L.divIcon({
          className: "",
          html: `
            <div style="
              width: 44px;
              height: 44px;
              border-radius: 50%;
              background: #2563eb;
              border: 4px solid #bfdbfe;
              color: white;
              display: flex;
              align-items: center;
              justify-content: center;
              font-size: 14px;
              font-weight: 700;
              box-shadow: 0 4px 12px rgba(37,99,235,.30);
            ">
              ${cantidad}
            </div>
          `,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });
      },
    });

    const marcadores = new Map();

    establecimientos.forEach((est) => {
      const identificador = est.uuid || est.id;

      const seleccionado =
        seleccionadosIdsRef.current.has(identificador);

      const marcador = L.marker(
        [Number(est.lat), Number(est.lng)],
        {
          icon: CrearPin({ seleccionado }),
        }
      );

      const contenidoPopup = document.createElement("div");

      const nombre = document.createElement("strong");
      nombre.textContent = est.nombre ?? "";

      const direccion = document.createElement("div");
      direccion.textContent = est.direccion ?? "";

      const capacidad = document.createElement("span");
      capacidad.className = "text-xs";
      capacidad.textContent =
        `Pequeño: ${est.capacidad_small} — Mediano: ${est.capacidad_medium}`;

      contenidoPopup.append(nombre, direccion, capacidad);

      marcador.bindPopup(contenidoPopup);

      marcador.on("click", () => {
        onMarkerClickRef.current?.(est);
      });

      marcadores.set(identificador, {
        marcador,
        seleccionado,
      });
    });

    marcadoresRef.current = marcadores;

    grupo.addLayers(
      Array.from(marcadores.values()).map(
        (registro) => registro.marcador
      )
    );

    map.addLayer(grupo);

    return () => {
      map.removeLayer(grupo);
      grupo.clearLayers();
      marcadores.clear();
      marcadoresRef.current = new Map();
    };
  }, [map, establecimientos]);

  // Actualizar únicamente los iconos que cambiaron.
  useEffect(() => {
    marcadoresRef.current.forEach(
      (registro, identificador) => {
        const seleccionado =
          seleccionadosIds.has(identificador);

        if (registro.seleccionado === seleccionado) {
          return;
        }

        registro.marcador.setIcon(
          CrearPin({ seleccionado })
        );

        registro.seleccionado = seleccionado;
      }
    );
  }, [seleccionadosIds]);

  return null;
}
function ResizeMap() {
  const map = useMap();

  useEffect(() => {
    let resizeTimeout;
    let visibilityTimeout;
    let active = true;

    const invalidarMapa = () => {
      if (!active) return;

      try {
        const container = map.getContainer();

        if (!container || !container.isConnected) return;

        map.invalidateSize({
          animate: false,
          pan: false,
        });
      } catch (error) {
        console.warn("No se pudo reajustar el mapa:", error);
      }
    };

    resizeTimeout = window.setTimeout(() => {
      invalidarMapa();
    }, 250);

    const handleVisibility = () => {
      if (document.visibilityState !== "visible") return;

      window.clearTimeout(visibilityTimeout);

      visibilityTimeout = window.setTimeout(() => {
        invalidarMapa();
      }, 300);
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      active = false;

      window.clearTimeout(resizeTimeout);
      window.clearTimeout(visibilityTimeout);

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [map]);

  return null;
}

function SelectorUbicacion({ onLocationSelected }) {
  const map = useMap();

  useEffect(() => {
    if (!onLocationSelected) return;

    const handleClick = (event) => {
      onLocationSelected({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      });
    };

    map.on("click", handleClick);

    return () => {
      map.off("click", handleClick);
    };
  }, [map, onLocationSelected]);

  return null;
}

export default function MapaEstablecimientos({
  establecimientos = [],
  seleccionados = [],
  onMarkerClick,
  selectedPoint = null,
  onLocationSelected,
  agruparMarcadores = false,
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const establecimientosValidos = useMemo(() => {
    return establecimientos.filter((est) => {
      const lat = Number(est?.lat);
      const lng = Number(est?.lng);

      return Number.isFinite(lat) && Number.isFinite(lng);
    });
  }, [establecimientos]);

  const selectedPointValido =
    selectedPoint &&
    Number.isFinite(Number(selectedPoint.lat)) &&
    Number.isFinite(Number(selectedPoint.lng));

  const center = selectedPointValido
    ? [
        Number(selectedPoint.lat),
        Number(selectedPoint.lng),
      ]
    : establecimientosValidos.length > 0
    ? [
        Number(establecimientosValidos[0].lat),
        Number(establecimientosValidos[0].lng),
      ]
    : [19.432608, -99.133209];


  if (!mounted) {
    return (
      <div className="h-full w-full animate-pulse rounded-xl bg-slate-100" />
    );
  }

  return (
    <MapContainer
      center={center}
      zoom={12}
      style={{
        height: "100%",
        width: "100%",
      }}
      scrollWheelZoom
    >
      <ResizeMap />

      <SelectorUbicacion
        onLocationSelected={onLocationSelected}
      />

      <TileLayer
        attribution="© Mapbox © OpenStreetMap"
        url={`https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/256/{z}/{x}/{y}?access_token=${process.env.NEXT_PUBLIC_MAPBOX_TOKEN}`}
      />

      {selectedPointValido && (
        <Marker
          position={[
            Number(selectedPoint.lat),
            Number(selectedPoint.lng),
          ]}
          icon={CrearPin({
            seleccionado: true,
          })}
        >
          <Popup>
            <strong>
              Ubicación del establecimiento
            </strong>
            <br />
            Punto exacto seleccionado
          </Popup>
        </Marker>
      )}

      {agruparMarcadores && (
  <MarcadoresAgrupados
    establecimientos={establecimientosValidos}
    seleccionados={seleccionados}
    onMarkerClick={onMarkerClick}
  />
)}

{!agruparMarcadores && establecimientosValidos.map((est) => {
        const identificador =
          est.uuid || est.id;

        const seleccionado = seleccionados.some(
          (seleccionadoActual) =>
            (seleccionadoActual.uuid ||
              seleccionadoActual.id) ===
            identificador
        );

        return (
          <Marker
            key={identificador}
            position={[
              Number(est.lat),
              Number(est.lng),
            ]}
            icon={CrearPin({
              seleccionado,
            })}
            eventHandlers={{
              click: () => {
                onMarkerClick?.(est);
              },
            }}
          >
            <Popup>
              <strong>{est.nombre}</strong>
              <br />

              {est.direccion}
              <br />

              <span className="text-xs">
                Pequeño: {est.capacidad_small} —
                Mediano:{" "}
                {est.capacidad_medium}
              </span>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}