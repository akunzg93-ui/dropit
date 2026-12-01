"use client";

import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRouter } from "next/navigation";
import StarsPromedio from "@/app/components/StarsPromedio";
import FlowGuideModal from "@/components/ui/FlowGuideModal";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import {
  MapPin,
  Clock,
  CheckCircle2,
  Store,
  Copy,
  ExternalLink,
  X,
} from "lucide-react";

const MapaEstablecimientos = dynamic(
  () => import("../components/MapaEstablecimientos"),
  { ssr: false }
);

function calcularDistanciaKm(p1, p2) {
  if (!p1 || !p2) return null;

  const R = 6371;
  const toRad = (x) => (x * Math.PI) / 180;

  const dLat = toRad(p2.lat - p1.lat);
  const dLng = toRad(p2.lng - p1.lng);
  const lat1 = toRad(p1.lat);
  const lat2 = toRad(p2.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export default function CompradorPage() {
  const [pedidoId, setPedidoId] = useState(null);
  const [pedido, setPedido] = useState(null);
  const [establecimientos, setEstablecimientos] = useState([]);
  const [seleccion, setSeleccion] = useState(null);
  const [ubicacion, setUbicacion] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [zonaFiltro, setZonaFiltro] = useState("todas");
  const [establecimientoExpandido, setEstablecimientoExpandido] = useState(null);
  const [busquedaEstablecimiento, setBusquedaEstablecimiento] = useState("");
  const [limiteEstablecimientos, setLimiteEstablecimientos] = useState(10);
  const [showConfirmPopup, setShowConfirmPopup] = useState(false);
  const [popupFeedback, setPopupFeedback] = useState("");

  const router = useRouter();

  function normalizarBusqueda(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  const establecimientosFiltrados = useMemo(() => {
    const palabrasBusqueda = normalizarBusqueda(busquedaEstablecimiento)
      .split(/\s+/)
      .filter(Boolean);

    return establecimientos.filter((est) => {
      const coincideZona =
        zonaFiltro === "todas" || est.zona === zonaFiltro;

      if (!coincideZona) return false;

      const informacion = normalizarBusqueda(
        `${est.nombre ?? ""} ${est.direccion ?? ""} ${est.cp ?? ""}`
      );

      return palabrasBusqueda.every((palabra) =>
        informacion.includes(palabra)
      );
    });
  }, [establecimientos, zonaFiltro, busquedaEstablecimiento]);

  useEffect(() => {
    setLimiteEstablecimientos(10);
    setEstablecimientoExpandido(null);
  }, [busquedaEstablecimiento, zonaFiltro]);

  useEffect(() => {
    const pid = sessionStorage.getItem("pedido_id");
    if (pid) setPedidoId(Number(pid));
  }, []);

  useEffect(() => {
    if (!pedidoId) return;

    async function cargarPedido() {
      const { data } = await supabase
        .from("pedidos")
        .select("*")
        .eq("id", pedidoId)
        .single();

      if (!data) return;

      let vendedor = null;
      let vendedor_rating = null;

      if (data.vendedor_id !== null && data.vendedor_id !== undefined) {
        const res = await fetch("/api/orders/users/get-vendedor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vendedor_id: data.vendedor_id }),
        });

        const json = await res.json();
        const vend = json.data;

        vendedor = vend;

        if (vend?.id) {
          const { data: rating } = await supabase
            .from("ratings_resumen")
            .select("rating_promedio, total_reviews")
            .eq("user_id", vend.id)
            .maybeSingle();

          vendedor_rating = rating;
        }
      }

      setPedido({
        ...data,
        vendedor,
        vendedor_rating,
      });
    }

    cargarPedido();
  }, [pedidoId]);

  useEffect(() => {
    if (!pedidoId) return;

    supabase
      .from("pedido_establecimientos")
      .select(`
        establecimientos (
          id,
          uuid,
          usuario_id,
          nombre,
          direccion,
          cp,
          lat,
          lng,
          horario,
          zona,
          activo
        )
      `)
      .eq("pedido_id", pedidoId)
      .then(async ({ data }) => {
        const ests = (data || [])
          .map((r) => r.establecimientos)
          .filter((est) => est && est.activo === true);

        const { data: ratings } = await supabase
          .from("ratings_resumen")
          .select("user_id, rating_promedio, total_reviews");

        const estsConRating = ests.map((e) => {
          const r = ratings?.find((x) => x.user_id === e.uuid);

          return {
            ...e,
            rating_promedio: r?.rating_promedio ?? 0,
            total_reviews: r?.total_reviews ?? 0,
          };
        });

        setEstablecimientos(estsConRating);
      });
  }, [pedidoId]);

  const listaOrdenada = establecimientosFiltrados
    .map((e) => ({
      ...e,
      distancia: ubicacion
        ? calcularDistanciaKm(ubicacion, {
          lat: e.lat,
          lng: e.lng,
        })
        : null,
    }))
    .sort((a, b) => (a.distancia ?? 999) - (b.distancia ?? 999));

  const establecimientosPaginados =
    listaOrdenada.slice(0, limiteEstablecimientos);

  const establecimientoSeleccionado = establecimientos.find(
    (e) => e.id === seleccion
  );

  function copiarFolio() {
    if (!pedido?.folio) return;

    navigator.clipboard.writeText(pedido.folio);
    setPopupFeedback("Folio copiado");
    setTimeout(() => setPopupFeedback(""), 2500);
  }

  async function confirmarSeleccion() {
    if (!pedidoId || !seleccion) return;

    const res = await fetch("/api/orders/confirmado", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pedido_id: pedidoId,
        establecimiento_id: seleccion,
      }),
    });

    if (!res.ok) {
      setMensaje("❌ Error al confirmar el pedido");
      return;
    }

    setShowConfirmPopup(true);
    setTimeout(() => {
      router.push(`/track/${pedido.folio}`);
    }, 7000);
  }

  if (!pedidoId) {
    return (
      <p className="text-center mt-10 text-slate-500">
        No hay pedido validado
      </p>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-3 pt-4 pb-44 md:px-5 md:pt-12 md:pb-36">
      {showConfirmPopup && pedido && (
        <FlowGuideModal
          title="¡Punto de entrega confirmado!"
          subtitle="Excelente elección. Ahora solo espera mientras el establecimiento revisa tu pedido."
          heroLabel="Folio del pedido"
          heroValue={pedido.folio}
          feedback={popupFeedback}
          onClose={() => {
            setShowConfirmPopup(false);
            router.push(`/track/${pedido.folio}`);
          }}
          onCopyHeroValue={copiarFolio}
          tip="Guarda este folio. Lo necesitarás para consultar el estado de tu pedido cuando quieras."
          steps={[
            {
              emoji: "🚚",
              title: "El vendedor llevará el paquete",
              text: "Una vez aprobado, el vendedor entregará tu paquete en el establecimiento elegido.",
            },
            {
              emoji: "📧",
              title: "Te avisaremos",
              text: "Cuando el paquete esté listo para recoger recibirás un correo.",
            },
            {
              emoji: "📲",
              title: "Sigue tu pedido",
              text: "Puedes consultar el avance en cualquier momento usando tu folio.",
            },
          ]}
          actions={[
            {
              label: "Copiar folio",
              icon: <Copy size={18} />,
              onClick: copiarFolio,
              variant: "outline",
            },
            {
              label: "Ver seguimiento",
              icon: <ExternalLink size={18} />,
              onClick: () =>
                router.push(`/track/${pedido.folio}?confirmed=1`),
              variant: "primary",
            },
          ]}
        />
      )}

      <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
        <section className="min-w-0 bg-white border border-slate-200 rounded-2xl md:rounded-[2rem] p-4 md:p-8 shadow-sm">
          <div className="flex flex-col gap-3 md:gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-[10px] md:text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                Paso 2 de 3 · Punto de entrega
              </p>

              <h1 className="mt-2 md:mt-3 text-2xl md:text-4xl font-black leading-tight tracking-tight text-[#1e3a8a]">
                Selecciona dónde recogerás tu pedido
              </h1>

              {pedido && (
                <div className="mt-3 md:mt-4 space-y-2 break-words text-sm text-slate-600">
                  <p>
                    Pedido{" "}
                    <strong className="text-[#1e3a8a]">{pedido.folio}</strong>{" "}
                    — {pedido.producto}
                  </p>

                  {pedido?.vendedor && (
                    <div className="flex flex-col gap-2">
                      <p>
                        Vendedor:{" "}
                        <strong>
                          {pedido.vendedor?.nombre ||
                            pedido.vendedor?.email ||
                            "Vendedor"}
                        </strong>
                      </p>

                      <StarsPromedio
                        evaluado_id={pedido.vendedor.id}
                        tipo="vendedor"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="min-w-0 rounded-xl md:rounded-2xl bg-blue-50 border border-blue-100 px-3 py-3 md:px-5 md:py-4 text-[#1e3a8a]">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2563eb]">
                Progreso
              </p>
              <div className="mt-2 md:mt-3 h-2 w-full md:w-44 rounded-full bg-blue-100 overflow-hidden">
                <div className="h-full w-2/3 rounded-full bg-[#2563eb]" />
              </div>
            </div>
          </div>
        </section>

        {establecimientos.length > 0 && (
          <section className="min-w-0 bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-3 md:p-4 shadow-sm">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 md:h-10 md:w-10 shrink-0 items-center justify-center rounded-xl md:rounded-2xl bg-blue-50 text-[#2563eb]">
                  <MapPin size={18} />
                </div>

                <div>
                  <p className="font-semibold text-[#1e3a8a]">
                    Filtrar por zona
                  </p>
                  <p className="text-xs text-slate-500">
                    {establecimientosFiltrados.length} establecimiento(s)
                    disponible(s)
                  </p>
                </div>
              </div>

              <div className="w-full md:w-72">
                <Select value={zonaFiltro} onValueChange={setZonaFiltro}>
                  <SelectTrigger className="h-11 md:h-12 w-full min-w-0 rounded-xl bg-white border-slate-300 text-base md:text-sm">
                    <SelectValue placeholder="Selecciona zona" />
                  </SelectTrigger>

                  <SelectContent className="z-[9999]">
                    <SelectItem value="todas">Todas las zonas</SelectItem>
                    <SelectItem value="Norte">Zona Norte</SelectItem>
                    <SelectItem value="Sur">Zona Sur</SelectItem>
                    <SelectItem value="Oriente">Zona Oriente</SelectItem>
                    <SelectItem value="Poniente">Zona Poniente</SelectItem>
                    <SelectItem value="Centro">Zona Centro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </section>
        )}

        <section className="min-w-0 bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-3 md:p-6 shadow-sm space-y-4 md:space-y-6">

          <div className="relative">
            <Input
              placeholder="Buscar nombre, colonia o CP..."
              value={busquedaEstablecimiento}
              onChange={(e) =>
                setBusquedaEstablecimiento(e.target.value)
              }
              className="h-11 w-full rounded-xl border-slate-300 bg-white pr-10 text-base"
            />

            {busquedaEstablecimiento && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setBusquedaEstablecimiento("")}
                className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-lg text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            )}
          </div>

          <div className="relative z-0 h-[300px] md:h-[420px] w-full rounded-2xl md:rounded-3xl overflow-hidden border border-blue-100 shadow-sm ring-1 ring-blue-50">
            <MapaEstablecimientos
              establecimientos={establecimientosFiltrados}
              selectedPoint={ubicacion}
              onLocationSelected={setUbicacion}
              seleccionados={
                establecimientoSeleccionado
                  ? [establecimientoSeleccionado]
                  : []
              }
              agruparMarcadores={true}
            />
          </div>

          <div className="space-y-3 md:space-y-4">

            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base md:text-xl font-bold text-[#1e3a8a]">
                Establecimientos disponibles
              </h3>

              <span className="shrink-0 text-xs font-semibold text-slate-500">
                {listaOrdenada.length} resultados
              </span>
            </div>

            {listaOrdenada.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-2xl mb-2">📍</p>

                <p className="text-sm font-semibold text-[#1e3a8a]">
                  No encontramos establecimientos con estos filtros
                </p>

                <button
                  type="button"
                  onClick={() => {
                    setBusquedaEstablecimiento("");
                    setZonaFiltro("todas");
                  }}
                  className="mt-3 min-h-[44px] text-sm font-semibold text-[#2563eb]"
                >
                  Limpiar filtros
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
              {establecimientosPaginados.map((e, index) => {
                const activo = seleccion === e.id;
                const expandido = establecimientoExpandido === e.id;
                const esMasCercano =
                  index === 0 && e.distancia != null;

                return (
                  <div
                    key={e.id}
                    className={`relative min-w-0 border rounded-xl md:rounded-2xl p-3 md:p-4 transition-all duration-200 ${activo
                        ? "border-[#2563eb] bg-blue-50 shadow-sm"
                        : "bg-white hover:bg-slate-50 hover:border-blue-200 border-slate-200"
                      }`}
                  >
                    <div className="flex items-start gap-2 md:gap-3">

                      <button
                        type="button"
                        aria-label={`Seleccionar ${e.nombre}`}
                        aria-pressed={activo}
                        onClick={() => setSeleccion(e.id)}
                        className="flex h-10 w-8 shrink-0 items-start justify-center pt-1"
                      >
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-md border text-xs font-bold ${activo
                              ? "bg-[#2563eb] border-[#2563eb] text-white"
                              : "bg-white border-slate-300 text-transparent"
                            }`}
                        >
                          ✓
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">

                        <button
                          type="button"
                          onClick={() => setSeleccion(e.id)}
                          aria-pressed={activo}
                          className="w-full text-left"
                        >
                          <h4 className="break-words font-semibold text-base text-slate-900 leading-tight">
                            {e.nombre}
                          </h4>

                          <div className="mt-1 flex flex-wrap gap-1.5">
                            {activo && (
                              <span className="rounded-full bg-[#2563eb] px-3 py-1 text-[11px] font-semibold text-white">
                                Seleccionado
                              </span>
                            )}

                            {esMasCercano && (
                              <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-700">
                                Más cercano
                              </span>
                            )}
                          </div>
                        </button>

                        <div className="mt-1">
                          <StarsPromedio
                            evaluado_id={e.uuid}
                            tipo="establecimiento"
                          />
                        </div>

                        <p
                          className={`text-xs md:text-sm mt-1.5 break-words text-slate-600 ${expandido ? "" : "line-clamp-2"
                            }`}
                        >
                          {e.direccion}
                        </p>

                        {e.distancia != null && (
                          <p className="mt-2 text-xs font-semibold text-slate-500">
                            📍 {e.distancia.toFixed(2)} km
                          </p>
                        )}

                        <button
                          type="button"
                          aria-expanded={expandido}
                          onClick={() =>
                            setEstablecimientoExpandido(
                              expandido ? null : e.id
                            )
                          }
                          className="mt-2 min-h-[36px] text-xs md:text-sm font-semibold text-[#2563eb]"
                        >
                          {expandido
                            ? "Ocultar detalles ↑"
                            : "Ver detalles ↓"}
                        </button>

                        {expandido && (
                          <div className="mt-2 border-t border-slate-200 pt-3 space-y-3">

                            <div className="text-sm text-slate-600">
                              <p className="font-semibold mb-1">
                                🕒 Horarios de atención
                              </p>

                              <p className="whitespace-pre-line break-words text-xs leading-5">
                                {e.horario || "Horario no especificado"}
                              </p>
                            </div>

                            <div className="text-xs text-slate-600">
                              <p className="font-semibold mb-1">
                                📍 Ubicación
                              </p>

                              <p>Zona: {e.zona || "No definida"}</p>

                              {e.cp && (
                                <p className="mt-1">
                                  Código postal: {e.cp}
                                </p>
                              )}
                            </div>

                          </div>
                        )}

                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {listaOrdenada.length > 0 && (
              <div className="space-y-2 text-center pt-2">

                <p className="text-xs text-slate-500">
                  Mostrando {establecimientosPaginados.length} de{" "}
                  {listaOrdenada.length} establecimientos
                </p>

                {establecimientosPaginados.length < listaOrdenada.length && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setLimiteEstablecimientos((prev) => prev + 10)
                    }
                    className="h-11 w-full md:w-auto rounded-xl border-blue-200 text-[#2563eb] hover:bg-blue-50"
                  >
                    Ver más establecimientos ↓
                  </Button>
                )}

              </div>
            )}

          </div>
        </section>

        {mensaje && (
          <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-center text-sm font-medium text-red-600 break-words">{mensaje}</p>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-5 md:py-4">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 md:gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] md:text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Punto seleccionado
            </p>
            <p className="break-words text-sm md:text-base font-bold text-[#1e3a8a]">
              {establecimientoSeleccionado
                ? establecimientoSeleccionado.nombre
                : "Selecciona un establecimiento para continuar"}
            </p>
          </div>

          <Button
            disabled={!seleccion}
            onClick={confirmarSeleccion}
            className={`h-12 w-full md:w-auto md:shrink-0 rounded-xl px-4 md:px-8 text-sm md:text-base font-semibold ${seleccion
                ? "bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-white shadow hover:shadow-lg"
                : "bg-slate-300 text-slate-500 cursor-not-allowed"
              }`}
          >
            Confirmar punto de entrega
          </Button>
        </div>
      </div>
    </div>
  );
}