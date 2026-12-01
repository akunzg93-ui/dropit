"use client";

import { useRef, useState, useEffect } from "react";
import { supabase } from "@/lib/supabaseClient";
import {
  PackageCheck,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Search,
  MapPin,
  Clock,
} from "lucide-react";

export default function ValidarPedidoPage() {
  const [folio, setFolio] = useState("");
  const [validando, setValidando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [estadoVisual, setEstadoVisual] = useState("idle");

  const validandoRef = useRef(false);

  useEffect(() => {
    const limpio = folio.trim().toUpperCase();

    if (limpio.length >= 10 && limpio.startsWith("EW-")) {
      validarPedido();
    }
    // eslint-disable-next-line
  }, [folio]);

  async function validarPedido() {
    if (validandoRef.current) return;

    if (!folio.trim()) {
      setMensaje("Ingresa el folio del pedido");
      return;
    }

    validandoRef.current = true;
    setValidando(true);
    setMensaje("");
    setEstadoVisual("buscando");

    try {
      const { data, error } = await supabase.rpc(
        "get_pedido_by_folio_public",
        { folio_param: folio.trim().toUpperCase() }
      );

      const pedido = Array.isArray(data) ? data[0] : data;

      if (error || !pedido) {
        setMensaje("Pedido no encontrado");
        setEstadoVisual("idle");
        return;
      }

      setEstadoVisual("encontrado");

      await new Promise((resolve) => setTimeout(resolve, 900));

      if (pedido.establecimiento_uuid) {
        sessionStorage.removeItem("pedido_id");
        window.location.replace(`/track/${pedido.folio}`);
        return;
      }

      if (pedido.estado !== "creado") {
        sessionStorage.removeItem("pedido_id");
        window.location.replace(`/track/${pedido.folio}`);
        return;
      }

      sessionStorage.setItem("pedido_id", pedido.id);
      window.location.replace("/comprador");
    } catch (e) {
      console.error(e);
      setMensaje("Error validando pedido");
      setEstadoVisual("idle");
    } finally {
      validandoRef.current = false;
      setValidando(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-slate-50 px-3 pt-5 pb-24 md:px-5 md:pt-12 md:pb-36">
      <section className="mx-auto w-full min-w-0 max-w-4xl">

        {/* Encabezado */}

        <div className="mb-5 md:mb-10 text-center">
          <div className="mx-auto mb-3 md:mb-6 flex h-16 w-16 md:h-24 md:w-24 items-center justify-center rounded-2xl md:rounded-3xl bg-blue-50 p-2.5 md:p-4 shadow-sm">
            <img
              src="/brand/logo-dropit.png"
              alt="Dropit"
              className="h-full w-full object-contain"
            />
          </div>

          <p className="text-[10px] md:text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
            Seguimiento Dropit
          </p>

          <h1 className="mt-2 md:mt-3 text-3xl md:text-5xl font-black leading-tight tracking-tight text-[#1e3a8a]">
            Rastrear pedido
          </h1>

          <p className="mx-auto mt-2 md:mt-3 max-w-xl text-sm md:text-base leading-relaxed text-slate-600">
            Consulta el estatus de tu envío o elige un establecimiento
            usando el folio que te compartió el vendedor.
          </p>
        </div>

        {/* Buscador de pedido */}

        <div className="min-w-0 rounded-2xl md:rounded-[2rem] border border-slate-200 bg-white p-4 md:p-7 shadow-sm">

          <label
            htmlFor="folio-pedido"
            className="mb-2 block text-xs md:text-sm font-semibold text-slate-700"
          >
            Folio del pedido
          </label>

          <div className="grid min-w-0 gap-3 md:gap-4 md:grid-cols-[1fr_auto] md:items-center">
            <div className="relative min-w-0">
              <div className="pointer-events-none absolute left-3 md:left-4 top-1/2 -translate-y-1/2 text-slate-400">

                {estadoVisual === "buscando" && (
                  <Loader2
                    className="animate-spin text-[#2563eb]"
                    size={20}
                  />
                )}

                {estadoVisual === "encontrado" && (
                  <CheckCircle2
                    className="text-emerald-500"
                    size={20}
                  />
                )}

                {estadoVisual === "idle" && (
                  <Search
                    className="text-slate-400"
                    size={20}
                  />
                )}

              </div>

              <input
                id="folio-pedido"
                type="text"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                className="h-12 md:h-16 w-full min-w-0 rounded-xl md:rounded-2xl border border-slate-300 bg-white pl-10 md:pl-12 pr-3 md:pr-5 text-base md:text-xl font-bold uppercase tracking-wider text-[#1e3a8a] transition placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2563eb] disabled:bg-slate-50"
                placeholder="EW-XXXXXXXX"
                value={folio}
                onChange={(e) => setFolio(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") validarPedido();
                }}
                disabled={validando}
              />
            </div>

            <button
              type="button"
              onClick={validarPedido}
              disabled={validando}
              className="flex h-12 md:h-16 w-full md:w-auto items-center justify-center gap-2 rounded-xl md:rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] px-4 md:px-8 text-sm md:text-base font-bold text-white shadow-sm transition-all hover:shadow-lg active:scale-[0.98] disabled:opacity-60"
            >
              {validando ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Validando...
                </>
              ) : (
                <>
                  <Search size={18} />
                  Rastrear pedido
                </>
              )}
            </button>
          </div>

          {/* Información del folio */}

          <div className="mt-3 md:mt-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="text-xs md:text-sm text-slate-500">
              Ejemplo:{" "}
              <span className="font-semibold">
                EW-AB12CD34
              </span>
            </p>

            <div className="flex items-center gap-1.5 text-[11px] md:text-xs text-slate-500">
              <ShieldCheck
                size={14}
                className="shrink-0 text-[#2563eb]"
              />
              Conexión segura y protegida por Dropit
            </div>
          </div>

          {/* Mensajes de error */}

          {mensaje && (
            <div
              role="alert"
              className="mt-3 md:mt-5 rounded-xl md:rounded-2xl border border-red-200 bg-red-50 px-3 md:px-4 py-3 break-words text-center text-sm text-red-600"
            >
              {mensaje}
            </div>
          )}
        </div>

        {/* Beneficios del seguimiento */}

        <div className="mt-4 md:mt-8 rounded-2xl md:rounded-[2rem] border border-slate-200 bg-white p-4 md:p-6 shadow-sm">

          <p className="text-[10px] md:text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Con tu folio podrás
          </p>

          <div className="mt-3 md:mt-5 grid gap-2 md:gap-4 md:grid-cols-3">
            <MiniFeature
              icon={<MapPin size={18} />}
              text="Elegir punto de entrega"
            />

            <MiniFeature
              icon={<Clock size={18} />}
              text="Consultar el estado"
            />

            <MiniFeature
              icon={<PackageCheck size={18} />}
              text="Ver historial"
            />
          </div>
        </div>
      </section>
    </main>
  );
}

function MiniFeature({ icon, text }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl md:rounded-2xl bg-slate-50 p-2.5 md:p-4 text-xs md:text-sm font-semibold text-[#1e3a8a]">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg md:rounded-xl bg-blue-50 text-[#2563eb]">
        {icon}
      </span>

      <span className="min-w-0 break-words">
        {text}
      </span>
    </div>
  );
}