"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock3,
  Wallet,
  Building2,
  PackageCheck,
  X,
} from "lucide-react";

type Establecimiento = {
  uuid: string;
  nombre: string;
};

type Movimiento = {
  id: number;
  pedido_id: number;
  establecimiento_id: string;
  neto_establecimiento: number | null;
  monto_bruto: number;
  comision_monto: number;
  iva_monto: number;
  status: string;
  created_at: string;

  // Elegibilidad fiscal V2
  modelo_financiero_version: number | null;
  estado_determinacion_fiscal: string | null;

  pedidos?: {
    folio?: string;
  } | null;
};

type Aplicacion = {
  balance_movimiento_id: number;
  monto_aplicado: number;
  retiro_id: string;
  retiros?: {
    id: string;
    status: string;
  } | null;
};

function formatMoney(value: number) {
  return Number(value || 0).toLocaleString("es-MX", {
    style: "currency",
    currency: "MXN",
  });
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-MX", {
    timeZone: "America/Mexico_City",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function inicioSemanaMexico(value: string | Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date(value));

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  const fecha = Date.UTC(year, month - 1, day);
  const diaSemana = new Date(fecha).getUTCDay();

  return fecha - ((diaSemana + 6) % 7) * 86400000;
}

function esSemanaActualMexico(value: string) {
  return inicioSemanaMexico(value) === inicioSemanaMexico(new Date());
}

function pasoCorteSemanalMexico(value: string) {
  return inicioSemanaMexico(value) < inicioSemanaMexico(new Date());
}

export default function BalanceEstablecimiento() {
  const router = useRouter();
  const [establecimientos, setEstablecimientos] = useState<
    Establecimiento[]
  >([]);

  const [movimientos, setMovimientos] = useState<Movimiento[]>([]);
  const [aplicaciones, setAplicaciones] = useState<Aplicacion[]>([]);

  const [seleccionados, setSeleccionados] = useState<number[]>([]);
  const [filtroEstablecimiento, setFiltroEstablecimiento] =
    useState("all");

  const [loading, setLoading] = useState(true);
  const [loadingRetiro, setLoadingRetiro] = useState(false);
  const [datosBancariosRequired, setDatosBancariosRequired] =
  useState(false);
  const [tieneDatosBancarios, setTieneDatosBancarios] =
  useState<boolean | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [modalExitoOpen, setModalExitoOpen] = useState(false);
const [montoRetiroSolicitado, setMontoRetiroSolicitado] =
  useState(0);
  const mensajeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    cargarBalance();
  }, []);

  async function cargarBalance() {
    setLoading(true);
    setMensaje("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      return;
    }

    const {
  data: { session },
} = await supabase.auth.getSession();

if (session?.access_token) {
  try {
    const res = await fetch("/api/orders/retiros/datos-bancarios", {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const json = await res.json();

setTieneDatosBancarios(
  res.ok && Boolean(json?.datos_bancarios)
);
  } catch (error) {
    console.error("Error al consultar datos bancarios:", error);
    setTieneDatosBancarios(null);
  }
}

    // ─────────────────────────────────────
    // ESTABLECIMIENTOS DEL USUARIO
    // ─────────────────────────────────────

    const { data: establecimientosData, error: establecimientosError } =
      await supabase
        .from("establecimientos")
        .select("uuid, nombre")
        .eq("usuario_id", user.id)
        .order("nombre");

    if (establecimientosError) {
      setMensaje("No fue posible cargar tus establecimientos");
      setLoading(false);
      return;
    }

    const misEstablecimientos = establecimientosData || [];

    setEstablecimientos(misEstablecimientos);

    if (misEstablecimientos.length === 0) {
      setMovimientos([]);
      setAplicaciones([]);
      setLoading(false);
      return;
    }

    const establecimientoIds = misEstablecimientos.map((e) => e.uuid);

    // ─────────────────────────────────────
    // LEDGER FINANCIERO
    // ─────────────────────────────────────

    const { data: movimientosData, error: movimientosError } =
      await supabase
        .from("balance_movimientos")
        .select(`
          id,
          pedido_id,
          establecimiento_id,
          neto_establecimiento,
          monto_bruto,
          comision_monto,
          iva_monto,
        status,
        created_at,
        modelo_financiero_version,
        estado_determinacion_fiscal,
          pedidos (
            folio
          )
        `)
        .in("establecimiento_id", establecimientoIds)
        .order("created_at", { ascending: false });

    if (movimientosError) {
      console.error(movimientosError);
      setMensaje("No fue posible cargar los movimientos");
      setLoading(false);
      return;
    }

    const movs = (movimientosData || []) as unknown as Movimiento[];

    setMovimientos(movs);

    if (movs.length === 0) {
      setAplicaciones([]);
      setSeleccionados([]);
      setLoading(false);
      return;
    }

    // ─────────────────────────────────────
    // SOLICITUDES QUE UTILIZAN MOVIMIENTOS
    // ─────────────────────────────────────

    const movimientoIds = movs.map((m) => m.id);

    const { data: aplicacionesData, error: aplicacionesError } =
      await supabase
        .from("retiro_aplicaciones")
        .select(`
          balance_movimiento_id,
          monto_aplicado,
          retiro_id,
          retiros (
            id,
            status
          )
        `)
        .in("balance_movimiento_id", movimientoIds);

    if (aplicacionesError) {
      console.error(aplicacionesError);
      setMensaje("No fue posible cargar las solicitudes de retiro");
      setLoading(false);
      return;
    }

    setAplicaciones(
      (aplicacionesData || []) as unknown as Aplicacion[]
    );

    setSeleccionados([]);
    setLoading(false);
  }

  // ─────────────────────────────────────
  // CLASIFICACIÓN
  // ─────────────────────────────────────

  function tieneRetiroActivo(movimientoId: number) {
    return aplicaciones.some(
      (app) =>
        app.balance_movimiento_id === movimientoId &&
        (app.retiros?.status === "pending" ||
          app.retiros?.status === "approved")
    );
  }

  function tieneRetiroPagado(movimientoId: number) {
    return aplicaciones.some(
      (app) =>
        app.balance_movimiento_id === movimientoId &&
        app.retiros?.status === "paid"
    );
  }

  const elegibles = useMemo(() => {
  return movimientos.filter((mov) => {
    // Debe pertenecer a una semana ya cerrada.
    if (!pasoCorteSemanalMexico(mov.created_at)) return false;

    // Solo movimientos disponibles.
    if (mov.status !== "available") return false;

    // No puede estar comprometido ni pagado.
    if (tieneRetiroActivo(mov.id)) return false;
    if (tieneRetiroPagado(mov.id)) return false;

    // Modelo financiero V2:
    // debe tener determinación fiscal resuelta
    // y un importe neto válido.
    if (mov.modelo_financiero_version === 2) {
      if (
        !["determinado", "no_sujeto"].includes(
          mov.estado_determinacion_fiscal ?? ""
        )
      ) {
        return false;
      }

      if (
        mov.neto_establecimiento === null ||
        Number(mov.neto_establecimiento) <= 0
      ) {
        return false;
      }
    }

    return true;
  });
}, [movimientos, aplicaciones]);

  const semanaActual = useMemo(() => {
  return movimientos.filter(
    (mov) =>
      esSemanaActualMexico(mov.created_at) &&
      mov.status !== "reversed"
  );
}, [movimientos]);

  const enProceso = useMemo(() => {
    return movimientos.filter((mov) =>
      tieneRetiroActivo(mov.id)
    );
  }, [movimientos, aplicaciones]);

  const pagados = useMemo(() => {
    return movimientos.filter(
      (mov) =>
        mov.status === "paid" ||
        tieneRetiroPagado(mov.id)
    );
  }, [movimientos, aplicaciones]);

  // ─────────────────────────────────────
  // MÉTRICAS
  // ─────────────────────────────────────

  const generado = movimientos
    .filter((m) => m.status !== "reversed")
    .reduce(
      (acc, mov) => acc + Number(mov.neto_establecimiento),
      0
    );

  const disponible = elegibles.reduce(
    (acc, mov) => acc + Number(mov.neto_establecimiento),
    0
  );

  const proceso = enProceso.reduce(
    (acc, mov) => acc + Number(mov.neto_establecimiento),
    0
  );

  const pagado = pagados.reduce(
    (acc, mov) => acc + Number(mov.neto_establecimiento),
    0
  );

  const generadoSemanaActual = semanaActual.reduce(
    (acc, mov) => acc + Number(mov.neto_establecimiento),
    0
  );

  // ─────────────────────────────────────
  // FILTRO VISUAL
  // ─────────────────────────────────────

  const elegiblesFiltrados =
    filtroEstablecimiento === "all"
      ? elegibles
      : elegibles.filter(
          (m) => m.establecimiento_id === filtroEstablecimiento
        );

  const establecimientosConElegibles = establecimientos.filter((est) =>
    elegiblesFiltrados.some(
      (mov) => mov.establecimiento_id === est.uuid
    )
  );

  // ─────────────────────────────────────
  // SELECCIÓN
  // ─────────────────────────────────────

  function toggleMovimiento(id: number) {
    setSeleccionados((actual) =>
      actual.includes(id)
        ? actual.filter((x) => x !== id)
        : [...actual, id]
    );
  }

  function seleccionarEstablecimiento(uuid: string) {
    const ids = elegiblesFiltrados
      .filter((m) => m.establecimiento_id === uuid)
      .map((m) => m.id);

    const todosSeleccionados = ids.every((id) =>
      seleccionados.includes(id)
    );

    if (todosSeleccionados) {
      setSeleccionados((actual) =>
        actual.filter((id) => !ids.includes(id))
      );
    } else {
      setSeleccionados((actual) => [
        ...new Set([...actual, ...ids]),
      ]);
    }
  }

  function seleccionarTodosVisibles() {
    const ids = elegiblesFiltrados.map((m) => m.id);

    const todosSeleccionados =
      ids.length > 0 &&
      ids.every((id) => seleccionados.includes(id));

    if (todosSeleccionados) {
      setSeleccionados((actual) =>
        actual.filter((id) => !ids.includes(id))
      );
    } else {
      setSeleccionados((actual) => [
        ...new Set([...actual, ...ids]),
      ]);
    }
  }

  const movimientosSeleccionados = elegibles.filter((m) =>
    seleccionados.includes(m.id)
  );

  const totalSeleccionado = movimientosSeleccionados.reduce(
    (acc, mov) => acc + Number(mov.neto_establecimiento),
    0
  );

  const establecimientosSeleccionados = new Set(
    movimientosSeleccionados.map((m) => m.establecimiento_id)
  ).size;

  // ─────────────────────────────────────
  // SOLICITAR
  // ─────────────────────────────────────

  async function solicitarRetiro() {
    if (loadingRetiro || seleccionados.length === 0) return;

    setMensaje("");
    setDatosBancariosRequired(false);
    setLoadingRetiro(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setMensaje("Tu sesión no es válida");
        return;
      }

      const res = await fetch("/api/orders/retiros/solicitar", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          balance_movimiento_ids: seleccionados,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
  if (json.code === "DATOS_BANCARIOS_REQUIRED") {
  setMensaje(
    "Registra tu cuenta bancaria antes de solicitar un retiro."
  );
  setDatosBancariosRequired(true);

  setTimeout(() => {
    mensajeRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, 100);

  return;
}

  setMensaje(
    json.error || "No fue posible solicitar el retiro"
  );
  return;
}

     setMontoRetiroSolicitado(Number(json.monto || 0));
setSeleccionados([]);

await cargarBalance();

setModalExitoOpen(true);
    } catch (error) {
      console.error(error);
      setMensaje("No fue posible solicitar el retiro");
    } finally {
      setLoadingRetiro(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">
        Cargando balance...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-3 py-4 md:px-5 md:py-12">
      <div className="max-w-7xl mx-auto space-y-4 md:space-y-8">

        {/* HEADER */}

        <section className="min-w-0 bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-10 shadow-sm">
  <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 md:gap-8">
    <div className="min-w-0">
      <p className="text-[10px] md:text-xs uppercase tracking-[0.22em] text-slate-400 font-semibold">
        Logística fácil y sin dramas
      </p>

      <h1 className="text-2xl md:text-5xl font-bold text-[#1e3a8a] mt-2 md:mt-3">
        Balance 💰
      </h1>

      <p className="text-slate-600 mt-2 md:mt-4 max-w-2xl text-sm md:text-lg">
        Consulta lo que tus establecimientos han generado y
        selecciona los servicios que quieres retirar.
      </p>
    </div>

            <div className="w-full min-w-0 lg:w-72">
         <label className="block text-xs md:text-sm font-semibold text-slate-700 mb-1.5 md:mb-2">
          Filtrar establecimiento
            </label>

              <select
                value={filtroEstablecimiento}
                onChange={(e) =>
                  setFiltroEstablecimiento(e.target.value)
                }
                className="w-full min-w-0 h-11 md:h-12 rounded-xl border border-slate-300 bg-white px-3 md:px-4 text-base md:text-sm"
              >
                <option value="all">
                  Todos los establecimientos
                </option>

                {establecimientos.map((est) => (
                  <option key={est.uuid} value={est.uuid}>
                    {est.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* MÉTRICAS */}

        <section className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          <BalanceCard
            label="Generado"
            value={generado}
            description="Ingresos generados con Dropit"
            icon={<Wallet size={22} />}
          />

          <BalanceCard
            label="Disponible"
            value={disponible}
            description="Ya puedes solicitarlo"
            icon={<CheckCircle2 size={22} />}
          />

          <BalanceCard
            label="En proceso"
            value={proceso}
            description="Solicitudes pendientes de pago"
            icon={<Clock3 size={22} />}
          />

          <BalanceCard
            label="Pagado"
            value={pagado}
            description="Total depositado"
            icon={<PackageCheck size={22} />}
          />
        </section>

        {/* PRÓXIMO CIERRE */}

       <section className="min-w-0 rounded-2xl md:rounded-3xl border border-blue-100 bg-blue-50 p-4 md:p-8">
  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-5">
    <div className="min-w-0">
      <p className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-blue-500 font-semibold">
        Próximo cierre semanal
      </p>

      <h2 className="text-lg md:text-2xl font-bold text-[#1e3a8a] mt-1 md:mt-2">
        {semanaActual.length} servicios generados esta semana
      </h2>

      <p className="text-xs md:text-base text-slate-600 mt-2">
        Estos servicios podrán solicitarse para retiro a partir del
        próximo lunes, siempre que estén financieramente liberados.
      </p>
    </div>

    <div className="border-t border-blue-100 pt-3 md:border-0 md:pt-0 md:text-right">
      <p className="text-xs md:text-sm text-slate-500">
        Generado esta semana
      </p>

      <p className="text-2xl md:text-3xl font-bold text-[#1e3a8a] mt-1 tabular-nums">
        {formatMoney(generadoSemanaActual)}
      </p>
    </div>
  </div>
</section>

        {tieneDatosBancarios === false && (
  <section className="min-w-0 rounded-2xl md:rounded-3xl border border-amber-200 bg-amber-50 p-4 md:p-8">
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-5">
      <div>
        <p className="font-bold text-slate-800">
          Registra tu cuenta bancaria
        </p>

        <p className="mt-1 text-sm text-slate-600">
          Necesitas una cuenta bancaria registrada para solicitar
          retiros de tu balance.
        </p>
      </div>

      <Button
        type="button"
        onClick={() =>
          router.push("/establecimiento/datos-bancarios")
        }
        className="w-full md:w-auto h-11 rounded-xl bg-[#1e3a8a] px-3 md:px-5 text-sm font-semibold text-white hover:bg-[#172554]"
      >
        Registrar cuenta bancaria
      </Button>
    </div>
  </section>
)}

        {/* DISPONIBLES */}

        <section className="min-w-0 bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-8 shadow-sm space-y-4 md:space-y-6">
  <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 md:gap-4">
    <div className="min-w-0">
      <p className="text-[10px] md:text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
        Servicios disponibles
      </p>

      <h2 className="text-xl md:text-3xl font-bold text-[#1e3a8a] mt-1 md:mt-2">
        Selecciona qué quieres retirar
      </h2>

      <p className="text-sm md:text-base text-slate-500 mt-2">
        Puedes combinar pedidos de distintos establecimientos
        en una misma solicitud.
      </p>
    </div>

            {elegiblesFiltrados.length > 0 && (
              <button
  onClick={seleccionarTodosVisibles}
  className="inline-flex min-h-[44px] w-full md:w-auto items-center justify-center rounded-xl border border-blue-100 bg-blue-50 px-3 md:px-4 text-xs md:text-sm font-semibold text-blue-600 transition hover:bg-blue-100"
>
  Seleccionar todos
</button>
            )}
          </div>

          {elegiblesFiltrados.length === 0 ? (
            <div className="rounded-xl md:rounded-2xl bg-slate-50 px-4 py-6 md:py-12 text-center text-sm md:text-base text-slate-500">
              No tienes servicios disponibles para retiro.
            </div>
          ) : (
            <div className="space-y-5">
              {establecimientosConElegibles.map((est) => {
                const movimientosEst = elegiblesFiltrados.filter(
                  (m) => m.establecimiento_id === est.uuid
                );

                const subtotal = movimientosEst.reduce(
                  (acc, m) =>
                    acc + Number(m.neto_establecimiento),
                  0
                );

                const todosSeleccionados = movimientosEst.every((m) =>
                  seleccionados.includes(m.id)
                );

                return (
                  <div
  key={est.uuid}
  className="min-w-0 border border-slate-200 rounded-xl md:rounded-2xl overflow-hidden"
>
  <div className="bg-slate-50 px-3 py-3 md:px-5 md:py-4 flex items-center justify-between gap-2 md:gap-4">
    <div className="flex min-w-0 items-center gap-2 md:gap-3">
                        <input
                          type="checkbox"
                          checked={todosSeleccionados}
                          onChange={() =>
                            seleccionarEstablecimiento(est.uuid)
                          }
                          className="h-5 w-5 md:h-4 md:w-4 shrink-0 accent-blue-600"
                        />

                        <Building2
  size={18}
  className="hidden md:block shrink-0 text-blue-600"
/>

<div className="min-w-0">
  <p className="break-words text-sm md:text-base font-semibold text-slate-800">
    {est.nombre}
  </p>

  <p className="text-[11px] md:text-xs text-slate-500">
    {movimientosEst.length} servicios disponibles
  </p>
</div>
                      </div>

                      <p className="shrink-0 text-sm md:text-base font-bold text-[#1e3a8a] tabular-nums">
  {formatMoney(subtotal)}
</p>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {movimientosEst.map((mov) => (
                        <label
  key={mov.id}
  className="min-h-[56px] px-3 py-3 md:px-5 md:py-4 flex items-center gap-3 md:gap-4 hover:bg-slate-50 cursor-pointer"
>
  <input
    type="checkbox"
    checked={seleccionados.includes(mov.id)}
    onChange={() =>
      toggleMovimiento(mov.id)
    }
    className="h-5 w-5 md:h-4 md:w-4 shrink-0 accent-blue-600"
  />

  <div className="min-w-0 flex-1 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-3 gap-x-2 gap-y-1 md:gap-2 items-center">
    <div className="min-w-0">
      <p className="break-words text-sm md:text-base font-semibold text-slate-800">
        {mov.pedidos?.folio ||
          `Pedido #${mov.pedido_id}`}
      </p>
    </div>

    <p className="row-start-2 md:row-auto text-xs md:text-sm text-slate-500">
      {formatDate(mov.created_at)}
    </p>

    <p className="col-start-2 row-start-1 row-span-2 md:col-auto md:row-auto text-right text-sm md:text-base font-bold text-emerald-600 tabular-nums">
      {formatMoney(
        mov.neto_establecimiento
      )}
    </p>
  </div>
</label>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* RESUMEN SOLICITUD */}

        <section className="relative md:sticky md:bottom-4 md:z-20">
          <div className="bg-[#172554] text-white rounded-2xl md:rounded-3xl px-4 py-4 md:px-6 md:py-5 shadow-sm md:shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 md:gap-5">
            <div>
              <p className="text-blue-200 text-sm">
                Solicitud de retiro
              </p>

              <p className="text-sm mt-1">
                {seleccionados.length} servicios ·{" "}
                {establecimientosSeleccionados} establecimientos
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3 md:gap-5">
              <div className="sm:text-right">
                <p className="text-xs text-blue-200">
                  Total a depositar
                </p>

                <p className="text-2xl md:text-3xl font-bold tabular-nums">
                  {formatMoney(totalSeleccionado)}
                </p>
              </div>

              <Button
                onClick={solicitarRetiro}
                disabled={
                  seleccionados.length === 0 || loadingRetiro
                }
                className="h-12 px-7 rounded-xl bg-white text-[#1e3a8a] hover:bg-blue-50 font-bold disabled:opacity-50"
              >
                {loadingRetiro
                  ? "Procesando..."
                  : "Solicitar retiro"}
              </Button>
            </div>
          </div>
        </section>

        {mensaje && (
  <div
    ref={mensajeRef}
    className="min-w-0 rounded-xl md:rounded-2xl border border-red-200 bg-red-50 p-3 md:p-4"
  >
    <p className="text-sm font-medium text-red-700">
      {mensaje}
    </p>

    {datosBancariosRequired && (
      <Button
        type="button"
        onClick={() =>
          router.push("/establecimiento/datos-bancarios")
        }
        className="mt-3 md:mt-4 w-full md:w-auto h-11 rounded-xl bg-[#1e3a8a] px-3 md:px-5 text-sm font-semibold text-white hover:bg-[#172554]"
      >
        Registrar cuenta bancaria
      </Button>
    )}
  </div>
)}

{modalExitoOpen && (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-[2px]">
    <div className="relative w-full max-w-md max-h-[85dvh] overflow-y-auto rounded-2xl md:rounded-3xl bg-white p-5 md:p-8 shadow-2xl">
      <button
        type="button"
        onClick={() => setModalExitoOpen(false)}
        className="absolute right-3 top-3 md:right-4 md:top-4 flex h-11 w-11 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        aria-label="Cerrar"
      >
        <X size={19} />
      </button>

      <div className="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center rounded-xl md:rounded-2xl bg-emerald-50 text-emerald-600">
        <CheckCircle2 size={28} />
      </div>

      <h2 className="mt-4 md:mt-6 text-xl md:text-2xl font-bold text-[#1e3a8a]">
        Retiro solicitado
      </h2>

      <p className="mt-2 md:mt-3 text-sm leading-relaxed text-slate-600">
        Tu solicitud fue enviada a revisión. Una vez aprobada,
        realizaremos el pago en los próximos días.
      </p>

      <div className="mt-4 md:mt-6 rounded-xl md:rounded-2xl bg-slate-50 p-4 md:p-5">
        <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-400">
          Total solicitado
        </p>

        <p className="mt-1 text-2xl md:text-3xl font-bold text-[#1e3a8a] tabular-nums">
          {formatMoney(montoRetiroSolicitado)}
        </p>
      </div>

      <Button
        type="button"
        onClick={() => setModalExitoOpen(false)}
        className="mt-4 md:mt-6 h-12 w-full rounded-xl bg-[#1e3a8a] font-bold text-white hover:bg-[#172554]"
      >
        Entendido
      </Button>
    </div>
  </div>
)}
      </div>
    </div>
  );
}

function BalanceCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="min-w-0 bg-white border border-slate-200 rounded-xl md:rounded-3xl p-3 md:p-6 shadow-sm">
      <div className="flex flex-col-reverse md:flex-row md:items-start md:justify-between gap-2 md:gap-4">
        <div className="min-w-0">
          <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-400">
            {label}
          </p>

          <p className="break-words text-xl md:text-3xl font-bold text-[#1e3a8a] mt-1 md:mt-2 tabular-nums">
            {formatMoney(value)}
          </p>

          <p className="text-[11px] md:text-sm text-slate-500 mt-1">
            {description}
          </p>
        </div>

        <div className="flex shrink-0 h-8 w-8 md:h-11 md:w-11 items-center justify-center rounded-lg md:rounded-2xl bg-blue-50 text-blue-700">
          {icon}
        </div>
      </div>
    </div>
  );
}