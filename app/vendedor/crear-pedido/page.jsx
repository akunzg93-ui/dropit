"use client";

import Link from "next/link";
import { useState, useEffect, useRef, useMemo } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import SharePedidoCard from "@/components/ui/SharePedidoCard";
import StarsPromedio from "@/app/components/StarsPromedio";
import { loadStripe } from "@stripe/stripe-js";
import { Elements } from "@stripe/react-stripe-js";
import ProteccionCheckoutForm from "./proteccion-checkout-form";
import { useRouter } from "next/navigation";
import FlowGuideModal from "@/components/ui/FlowGuideModal";

import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import dynamic from "next/dynamic";

const stripeKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
const stripePromise = stripeKey ? loadStripe(stripeKey) : null;

const MapaEstablecimientos = dynamic(
  () => import("../../components/MapaEstablecimientos"),
  { ssr: false }
);

function generarFolio() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 8; i++)
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  return `EW-${result}`;
}

function toNumber(value) {
  return Number(String(value || "0").replace(",", "."));
}

const DIAS_SEMANA = [
  "",
  "Lun",
  "Mar",
  "Mié",
  "Jue",
  "Vie",
  "Sáb",
  "Dom",
];

function formatearHorarios(horarios = []) {
  if (!horarios.length) return [];

  const porDia = {};

  horarios.forEach((h) => {
    const dia = Number(h.dia_semana);

    if (dia < 1 || dia > 7) return;

    if (!porDia[dia]) porDia[dia] = [];

    porDia[dia].push(
      `${String(h.hora_apertura).slice(0, 5)}–${String(
        h.hora_cierre
      ).slice(0, 5)}`
    );
  });

  const resultado = [];

  for (let dia = 1; dia <= 7; dia++) {
    const intervalos = (porDia[dia] || []).sort();

    resultado.push({
      dia: DIAS_SEMANA[dia],
      horario: intervalos.length
        ? intervalos.join(" / ")
        : "Cerrado",
    });
  }

  // Agrupar días consecutivos con el mismo horario
  const grupos = [];

  resultado.forEach((actual) => {
    const ultimo = grupos[grupos.length - 1];

    if (ultimo && ultimo.horario === actual.horario) {
      ultimo.fin = actual.dia;
    } else {
      grupos.push({
        inicio: actual.dia,
        fin: actual.dia,
        horario: actual.horario,
      });
    }
  });

  return grupos.map((g) => ({
    dias:
      g.inicio === g.fin
        ? g.inicio
        : `${g.inicio}–${g.fin}`,
    horario: g.horario,
  }));
}

export default function CrearPedido() {
  const router = useRouter();

  const [mostrarCompraExitosa, setMostrarCompraExitosa] = useState(false);

  const [producto, setProducto] = useState("");
  const [tamano, setTamano] = useState("");
  const [correoComprador, setCorreoComprador] = useState("");
  const [pedidoCreado, setPedidoCreado] = useState(null);
  const topRef = useRef(null);

  const [establecimientos, setEstablecimientos] = useState([]);
  const [seleccionados, setSeleccionados] = useState([]);
  const [defaultsAplicados, setDefaultsAplicados] = useState(false);
  const [zonaFiltro, setZonaFiltro] = useState("todas");

  const [pestanaEstablecimientos, setPestanaEstablecimientos] = useState("explorar");
  const [establecimientosPredeterminados, setEstablecimientosPredeterminados] = useState([]);
  const [establecimientoExpandido, setEstablecimientoExpandido] = useState(null);
  const [busquedaEstablecimiento, setBusquedaEstablecimiento] = useState("");
  const [limiteEstablecimientos, setLimiteEstablecimientos] = useState(10);

  const [coinsDisponibles, setCoinsDisponibles] = useState({
    small: 0,
    medium: 0,
  });

  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(false);
  const [declaracionLegal, setDeclaracionLegal] = useState(false);

  const [proteccionEnabled, setProteccionEnabled] = useState(false);
  const [protegerPedido, setProtegerPedido] = useState(false);
  const [valorDeclarado, setValorDeclarado] = useState("");
  const [porcentajeProteccion, setPorcentajeProteccion] = useState(0);
  const [valorMaximoProteccion, setValorMaximoProteccion] = useState(0);

  const montoProteccion =
    protegerPedido && toNumber(valorDeclarado) > 0
      ? Number(
        ((toNumber(valorDeclarado) * porcentajeProteccion) / 100).toFixed(2)
      )
      : 0;

  async function cargarProteccionConfig() {
    const res = await fetch("/api/orders/proteccion/config");
    const data = await res.json();

    if (res.ok) {
      setProteccionEnabled(data.enabled);
      setPorcentajeProteccion(data.porcentaje);
      setValorMaximoProteccion(data.valorMaximo);
    }
  }

  async function debugCoinsDB(tag, userId) {
    const { data: lotes } = await supabase
      .from("coin_lotes")
      .select("id, tipo, cantidad_disponible, fecha_expiracion, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true });

    console.log(`🧾 [${tag}] LOTES (todos):`, lotes);

    const { data: movs } = await supabase
      .from("coin_movimientos")
      .select("id, tipo, coin_tipo, cantidad, lote_id, referencia, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    console.log(`📌 [${tag}] MOVIMIENTOS (últimos 10):`, movs);
  }

  async function cargarCoins() {
    const { data } = await supabase.auth.getUser();
    if (!data?.user) return;

    const { data: lotes } = await supabase
      .from("coin_lotes")
      .select("tipo, cantidad_disponible, fecha_expiracion")
      .eq("user_id", data.user.id);

    const resumen = { small: 0, medium: 0 };

    lotes?.forEach((l) => {
      const noExpirada = new Date(l.fecha_expiracion) > new Date();
      if (l.cantidad_disponible > 0 && noExpirada) {
        if (l.tipo === "small") resumen.small += l.cantidad_disponible;
        if (l.tipo === "medium") resumen.medium += l.cantidad_disponible;
      }
    });

    setCoinsDisponibles(resumen);
  }

  useEffect(() => {
    cargarCoins();
    cargarProteccionConfig();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);

    if (params.get("coins") === "ok") {
      setMostrarCompraExitosa(true);
    }
  }, []);

  function cerrarPopupCompra() {
    setMostrarCompraExitosa(false);

    const params = new URLSearchParams(window.location.search);
    params.delete("coins");

    const query = params.toString();

    router.replace(
      `${window.location.pathname}${query ? `?${query}` : ""}`,
      { scroll: false }
    );
  }

  useEffect(() => {
    if (tamano) cargarEstablecimientos();
  }, [tamano]);

  useEffect(() => {
    setLimiteEstablecimientos(10);
    setEstablecimientoExpandido(null);
  }, [busquedaEstablecimiento, zonaFiltro, pestanaEstablecimientos, tamano]);

  async function cargarEstablecimientos() {
    const columnaCap =
      tamano === "small" ? "capacidad_small" : "capacidad_medium";

    const { data: userData } = await supabase.auth.getUser();
    const vendedorId = userData?.user?.id;

    const { data, error } = await supabase
      .from("establecimientos")
      .select("*")
      .eq("activo", true);

    if (error) {
      setMensaje("Error cargando establecimientos");
      return;
    }

    // Consultar horarios semanales
    const { data: horarios, error: horariosError } = await supabase
      .from("establecimiento_horarios")
      .select(
        "establecimiento_uuid, dia_semana, hora_apertura, hora_cierre"
      );

    if (horariosError) {
      console.error("Error cargando horarios:", horariosError);
    }

    const establecimientosConHorarios = (data || []).map((est) => ({
      ...est,
      horarios_semanales: (horarios || []).filter(
        (h) => h.establecimiento_uuid === est.uuid
      ),
    }));

    if (error) {
      setMensaje("Error cargando establecimientos");
      return;
    }

    const disponibles = establecimientosConHorarios.filter(
      (e) => Number(e[columnaCap]) > 0
    );

    setEstablecimientos(disponibles);
    setSeleccionados([]);
    setDefaultsAplicados(false);
    setEstablecimientosPredeterminados([]);
    setPestanaEstablecimientos("explorar");

    if (!vendedorId) return;

    const { data: defaults, error: defaultsError } = await supabase
      .from("vendedor_establecimientos_default")
      .select("establecimiento_id")
      .eq("vendedor_id", vendedorId);

    if (defaultsError) {
      console.error("Error cargando establecimientos predeterminados:", defaultsError);
      return;
    }

    const defaultIds = defaults?.map((d) => d.establecimiento_id) || [];

    if (defaultIds.length > 0) {
      const preseleccionados = disponibles.filter((e) =>
        defaultIds.includes(e.id)
      );

      if (preseleccionados.length > 0) {
        setEstablecimientosPredeterminados(preseleccionados);
        setSeleccionados(preseleccionados);
        setDefaultsAplicados(true);
        setPestanaEstablecimientos("predeterminados");
      }
    }
  }

  async function guardarEstablecimientosDefault(vendedorId) {
    const { error: deleteError } = await supabase
      .from("vendedor_establecimientos_default")
      .delete()
      .eq("vendedor_id", vendedorId);

    if (deleteError) {
      console.error("Error borrando defaults anteriores:", deleteError);
      return;
    }

    if (seleccionados.length === 0) return;

    const nuevosDefaults = seleccionados.map((e) => ({
      vendedor_id: vendedorId,
      establecimiento_id: e.id,
    }));

    const { error: insertError } = await supabase
      .from("vendedor_establecimientos_default")
      .insert(nuevosDefaults);

    if (insertError) {
      console.error("Error guardando defaults nuevos:", insertError);
    }
  }

  function normalizarBusqueda(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  }

  const establecimientosFiltrados = useMemo(() => {
    const palabrasBusqueda = normalizarBusqueda(
      busquedaEstablecimiento
    )
      .split(/\s+/)
      .filter(Boolean);

    return establecimientos.filter((est) => {
      const coincideZona =
        zonaFiltro === "todas" || est.zona === zonaFiltro;

      if (!coincideZona) return false;

      if (palabrasBusqueda.length === 0) return true;

      const informacion = normalizarBusqueda(
        `${est.nombre ?? ""} ${est.direccion ?? ""} ${est.cp ?? ""}`
      );

      return palabrasBusqueda.every((palabra) =>
        informacion.includes(palabra)
      );
    });
  }, [establecimientos, zonaFiltro, busquedaEstablecimiento]);

  const establecimientosVisibles =
    pestanaEstablecimientos === "predeterminados"
      ? establecimientosPredeterminados
      : pestanaEstablecimientos === "seleccionados"
        ? seleccionados
        : establecimientosFiltrados;

  const establecimientosPaginados =
    pestanaEstablecimientos === "explorar"
      ? establecimientosVisibles.slice(0, limiteEstablecimientos)
      : establecimientosVisibles;

  function toggleEstablecimiento(est) {
    setSeleccionados((prev) =>
      prev.some((e) => e.id === est.id)
        ? prev.filter((e) => e.id !== est.id)
        : [...prev, est]
    );
  }

  function validarFormulario() {
    if (!producto || !tamano || !correoComprador || seleccionados.length === 0) {
      setMensaje(
        "Completa todos los campos y selecciona al menos un establecimiento."
      );
      return false;
    }

    if (!declaracionLegal) {
      setMensaje("Debes aceptar la declaración sobre el contenido del paquete.");
      return false;
    }

    if (protegerPedido) {
      const valor = toNumber(valorDeclarado);

      if (!valor || valor <= 0) {
        setMensaje("Ingresa un valor declarado válido.");
        return false;
      }

      if (valor > valorMaximoProteccion) {
        setMensaje(`El valor máximo asegurable es $${valorMaximoProteccion} MXN.`);
        return false;
      }
    }

    return true;
  }

  async function crearPedido(stripePaymentIntentId) {
    if (loading) return;
    setMensaje("");

    if (!validarFormulario()) return;

    if (protegerPedido && !stripePaymentIntentId) {
      setMensaje("Primero paga la protección para crear el pedido.");
      return;
    }

    setLoading(true);

    try {
      const { data: userData } = await supabase.auth.getUser();
      const vendedorId = userData?.user?.id;
      const vendedorEmail = userData?.user?.email;

      if (!vendedorId || !vendedorEmail) {
        setMensaje("No se pudo obtener el usuario vendedor.");
        return;
      }

      await debugCoinsDB("ANTES RPC", vendedorId);

      const folio = generarFolio();
      const idempotencyKey = crypto.randomUUID();

      const { data: pedido, error: pedidoError } = await supabase.rpc(
        "crear_pedido_con_coin",
        {
          p_producto: producto,
          p_tipo_paquete: tamano,
          p_email_comprador: correoComprador,
          p_folio: folio,
          p_declaracion_legal: declaracionLegal,
          p_establecimiento_ids: seleccionados.map((e) => e.id),
          p_idempotency_key: idempotencyKey,
        }
      );

      if (pedidoError || !pedido?.id) {
        console.error(
          "Error creando pedido:",
          JSON.stringify(pedidoError, null, 2)
        );

        if (stripePaymentIntentId) {
          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData.session?.access_token;

          if (!accessToken) {
            setMensaje(
              "❌ El pedido no se creó y no fue posible iniciar el reembolso automáticamente. Contacta a soporte."
            );
            return;
          }

          const refundRes = await fetch("/api/orders/proteccion/refund", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              paymentIntentId: stripePaymentIntentId,
            }),
          });

          if (!refundRes.ok) {
            console.error(
              "El pedido falló y también falló el reembolso automático"
            );

            setMensaje(
              "❌ El pedido no se creó y hubo un problema con el reembolso automático. Contacta a soporte."
            );
            return;
          }

          setMensaje(
            "❌ No se pudo crear el pedido. El pago de protección fue reembolsado automáticamente."
          );
          return;
        }

        setMensaje(
          pedidoError?.message
            ? `❌ ${pedidoError.message}`
            : "❌ Error al crear el pedido."
        );

        return;
      }

      await debugCoinsDB("DESPUÉS RPC", vendedorId);


      if (protegerPedido) {
        const { error: proteccionError } = await supabase
          .from("pedido_protecciones")
          .insert({
            pedido_id: pedido.id,
            vendedor_id: vendedorId,
            valor_declarado: toNumber(valorDeclarado),
            porcentaje: porcentajeProteccion,
            monto_proteccion: montoProteccion,
            protegido: true,
            payment_status: "succeeded",
            stripe_payment_intent_id: stripePaymentIntentId,
          });

        if (proteccionError) {
          console.error(
            "Error guardando protección:",
            JSON.stringify(proteccionError, null, 2)
          );

          const { data: sessionData } = await supabase.auth.getSession();
          const accessToken = sessionData.session?.access_token;

          if (!accessToken) {
            setMensaje(
              "❌ El pedido se creó, pero falló la protección y no fue posible compensarlo automáticamente. Contacta a soporte."
            );
            return;
          }

          const cancelRes = await fetch("/api/orders/cancelar", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              pedido_id: pedido.id,
            }),
          });

          if (!cancelRes.ok) {
            console.error(
              "Falló guardar protección y también falló cancelar el pedido"
            );

            setMensaje(
              "❌ Falló registrar la protección y no fue posible cancelar el pedido automáticamente. Contacta a soporte."
            );
            return;
          }

          const refundRes = await fetch("/api/orders/proteccion/refund", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              paymentIntentId: stripePaymentIntentId,
            }),
          });

          if (!refundRes.ok) {
            console.error(
              "El pedido fue cancelado, pero falló el reembolso automático"
            );

            setMensaje(
              "❌ El pedido fue cancelado y el Coin reintegrado, pero hubo un problema con el reembolso de la protección. Contacta a soporte."
            );
            return;
          }

          setMensaje(
            "❌ No se pudo registrar la protección. El pedido fue cancelado, el Coin reintegrado y el pago reembolsado automáticamente."
          );

          return;
        }
      }

      await guardarEstablecimientosDefault(vendedorId);

      setMensaje(`✅ Pedido creado correctamente. Folio: ${folio}`);

      setPedidoCreado({
        folio,
        codigo: pedido.codigo_vendedor || "N/A",
        correo: correoComprador,
      });

      topRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      await fetch("/api/orders/email/pedido-creado", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          correo: correoComprador,
          folio,
        }),
      });

      setProducto("");
      setTamano("");
      setCorreoComprador("");
      setEstablecimientos([]);
      setSeleccionados([]);
      setDefaultsAplicados(false);
      setDeclaracionLegal(false);
      setProtegerPedido(false);
      setValorDeclarado("");

      await cargarCoins();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div ref={topRef} className="min-h-screen bg-slate-50 px-3 py-4 md:px-5 md:py-12">

      {mostrarCompraExitosa && (
        <FlowGuideModal
          title="¡Felicidades! Compra exitosa"
          subtitle="Tus Coins están listas para utilizarse. 🎉"
          steps={[
            {
              emoji: "📦",
              title: "Crea tu pedido",
              text: "Ingresa la información del paquete y el correo de tu cliente.",
            },
            {
              emoji: "🏪",
              title: "Elige establecimientos",
              text: "Selecciona las ubicaciones donde podrás entregar tu paquete.",
            },
            {
              emoji: "🚀",
              title: "¡Listo!",
              text: "Comparte el folio para que tu cliente continúe el proceso.",
            },
          ]}
          tip="Puedes consultar tus Coins disponibles en la parte superior de esta pantalla."
          actions={[
            {
              label: "Crear mi pedido",
              onClick: cerrarPopupCompra,
              variant: "primary",
            },
          ]}
          onClose={cerrarPopupCompra}
        />
      )}

      <div className="max-w-6xl mx-auto space-y-4 md:space-y-8">
        <section className="bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-10 shadow-sm">
          <div className="grid md:grid-cols-[1.4fr_.8fr] gap-4 md:gap-8 items-start">
            <div>
              <p className="text-[10px] md:text-xs uppercase tracking-[0.22em] text-slate-400 font-semibold">
                Logística Fácil y sin dramas
              </p>

              <h1 className="text-2xl md:text-5xl font-bold text-[#1e3a8a] mt-2 md:mt-3 leading-tight">
                Crea un nuevo envío <span className="inline-block">📦</span>
              </h1>

              <p className="text-slate-600 mt-2 md:mt-4 max-w-xl text-sm md:text-lg">
                Usa tus coins para elegir los establecimientos donde podrán
                recoger tu paquete.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <CoinBalanceCard
                label="Paquetes pequeños"
                value={coinsDisponibles.small}
              />

              <CoinBalanceCard
                label="Paquetes medianos"
                value={coinsDisponibles.medium}
              />
            </div>
          </div>
        </section>

        <section className="min-w-0 bg-white border border-slate-200 rounded-2xl md:rounded-3xl p-4 md:p-8 shadow-sm space-y-4 md:space-y-8">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
              Paso 1
            </p>
            <h2 className="text-xl md:text-3xl font-bold text-[#1e3a8a] mt-2">
              Información del paquete
            </h2>
            <p className="text-slate-500 mt-2 text-sm md:text-base">
              Agrega la siguiente información.
            </p>
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] gap-3 md:gap-5">
            <Input
              placeholder="Nombre del producto"
              value={producto}
              onChange={(e) => setProducto(e.target.value)}
              className="h-12 rounded-xl border-slate-300 bg-white focus:ring-2 focus:ring-blue-100"
            />

            <Input
              placeholder="Correo del cliente"
              value={correoComprador}
              onChange={(e) => setCorreoComprador(e.target.value)}
              className="h-12 rounded-xl border-slate-300 bg-white focus:ring-2 focus:ring-blue-100"
            />

            <Select onValueChange={setTamano} value={tamano}>
              <SelectTrigger className="min-h-[48px] h-auto w-full min-w-0 rounded-xl border-slate-300 bg-white py-3 text-left focus:ring-2 focus:ring-blue-100 [&>span]:whitespace-normal [&>span]:line-clamp-none [&>svg]:shrink-0">
                <SelectValue placeholder="Selecciona tamaño" />
              </SelectTrigger>

              <SelectContent className="z-[9999] w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)] md:w-auto md:max-w-none">
                <SelectItem value="small" className="whitespace-normal">
                  Paquete pequeño · hasta 3 kg · máx 40 cm por lado
                </SelectItem>

                <SelectItem value="medium" className="whitespace-normal">
                  Paquete mediano · hasta 10 kg · máx 70 cm por lado
                </SelectItem>
              </SelectContent>
            </Select>

            <p className="text-xs text-amber-600">
              ⚠️ El paquete no debe exceder el peso o tamaño indicado. El
              establecimiento puede rechazarlo.
            </p>

            {tamano && coinsDisponibles[tamano] === 0 && (
              <div className="border border-amber-300 bg-amber-50 rounded-2xl p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <p className="text-sm text-amber-800">
                  No tienes coins disponibles para este tipo de paquete.
                </p>

                <Button
                  variant="outline"
                  className="border-amber-400 text-amber-800 hover:bg-amber-100 rounded-xl"
                  onClick={() => (window.location.href = "/vendedor/coins")}
                >
                  Comprar coins
                </Button>
              </div>
            )}
          </div>

          {proteccionEnabled && (
            <div className="rounded-3xl border border-blue-100 bg-slate-50 p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
                    🛡️
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
                      Paso 2
                    </p>
                    <h3 className="text-lg font-bold text-[#1e3a8a] mt-1">
                      Protección Dropit
                    </h3>
                    <p className="text-sm text-slate-600">
                      Cubre robo, extravío o daño mientras el pedido esté bajo
                      custodia.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setProtegerPedido(!protegerPedido)}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition ${protegerPedido ? "bg-[#2563eb]" : "bg-slate-300"
                    }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white transition ${protegerPedido ? "translate-x-7" : "translate-x-1"
                      }`}
                  />
                </button>
              </div>

              {protegerPedido && (
                <div className="mt-5 space-y-3">
                  <div>
                    <label className="text-sm font-semibold text-slate-700">
                      Valor declarado
                    </label>

                    <div className="mt-2 flex items-center rounded-2xl border border-slate-200 bg-white px-4">
                      <span className="text-slate-500">$</span>
                      <input
                        type="number"
                        min="500"
                        placeholder="500"
                        value={valorDeclarado}
                        onChange={(e) => setValorDeclarado(e.target.value)}
                        className="h-12 w-full bg-transparent px-2 text-lg font-semibold outline-none"
                      />
                      <span className="text-sm text-slate-500">MXN</span>
                    </div>

                    {toNumber(valorDeclarado) > 0 &&
                      toNumber(valorDeclarado) < 500 && (
                        <p className="mt-2 text-sm font-medium text-amber-600">
                          El valor mínimo asegurable es $500 MXN.
                        </p>
                      )}
                  </div>

                  <div className="rounded-2xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] p-5 text-white">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs uppercase tracking-wide opacity-80">
                          Costo de protección
                        </p>
                        <p className="mt-1 text-3xl font-bold">
                          ${montoProteccion} MXN
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs uppercase tracking-wide opacity-80">
                          Cobertura hasta
                        </p>
                        <p className="mt-1 text-xl font-bold">
                          ${toNumber(valorDeclarado) || 0} MXN
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-700">
                        Protección aplicada
                      </span>
                      <span className="font-bold text-[#2563eb]">
                        {porcentajeProteccion}%
                      </span>
                    </div>

                    <div className="mt-3 grid gap-2 text-xs text-slate-600 md:grid-cols-2">
                      <p>✓ Robo dentro del establecimiento</p>
                      <p>✓ Extravío bajo custodia</p>
                      <p>✓ Daño bajo custodia</p>
                      <p>✕ No cubre robo fuera del establecimiento</p>
                      <p className="md:col-span-2">
                        ✕ No cubre falta de pago entre comprador y vendedor
                      </p>
                    </div>

                    <p className="mt-3 border-t pt-3 text-xs text-slate-500">
                      Mínimo asegurable: $500 MXN · Máximo asegurable: $
                      {valorMaximoProteccion} MXN
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {establecimientos.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400 font-semibold">
                  Paso 3
                </p>
                <h2 className="text-2xl md:text-3xl font-bold text-[#1e3a8a] mt-2">
                  Selecciona establecimientos
                </h2>

                {defaultsAplicados && (
                  <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2">
                    <p className="text-sm text-blue-700">
                      ✓ Seleccionamos automáticamente tus establecimientos
                      predeterminados. Puedes agregar o quitar los que quieras.
                    </p>
                  </div>
                )}

                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                  <span className="text-base">⚠️</span>

                  <p className="text-sm text-amber-700">
                    El cliente elegirá uno de los establecimientos que
                    selecciones para recoger su pedido.
                  </p>
                </div>

                <p className="mt-3 text-sm text-slate-500">
                  Selecciona todas las ubicaciones donde estarías dispuesto a
                  entregar este pedido. El cliente elegirá la que le resulte más
                  conveniente.
                </p>
              </div>

              {pestanaEstablecimientos === "explorar" && (
                <div className="w-full md:w-64">
                  <Select value={zonaFiltro} onValueChange={setZonaFiltro}>
                    <SelectTrigger className="h-11 rounded-xl bg-white border-slate-300">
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
              )}
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
              {[
                {
                  id: "predeterminados",
                  label: "Predeterminados",
                },
                {
                  id: "explorar",
                  label: "Explorar",
                },
                {
                  id: "seleccionados",
                  label: `Seleccionados (${seleccionados.length})`,
                },
              ].map((pestana) => (
                <button
                  key={pestana.id}
                  type="button"
                  aria-pressed={pestanaEstablecimientos === pestana.id}
                  onClick={() => setPestanaEstablecimientos(pestana.id)}
                  className={`min-w-0 rounded-xl px-1 py-3 text-[11px] md:text-sm font-semibold transition-all ${pestanaEstablecimientos === pestana.id
                      ? "bg-white text-[#2563eb] shadow-sm"
                      : "text-slate-500 hover:text-[#2563eb]"
                    }`}
                >
                  {pestana.label}
                </button>
              ))}
            </div>

            {pestanaEstablecimientos === "explorar" && (
              <div className="space-y-3">

                <div className="relative">
                  <Input
                    placeholder="Buscar nombre, colonia o CP..."
                    value={busquedaEstablecimiento}
                    onChange={(e) => setBusquedaEstablecimiento(e.target.value)}
                    className="h-11 w-full rounded-xl border-slate-300 bg-white pr-10 text-base"
                  />

                  {busquedaEstablecimiento && (
                    <button
                      type="button"
                      aria-label="Limpiar búsqueda"
                      onClick={() => setBusquedaEstablecimiento("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-lg text-slate-400 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="relative z-0 h-[300px] md:h-[420px] w-full rounded-2xl md:rounded-3xl overflow-hidden border border-blue-100 shadow-sm ring-1 ring-blue-50">
                  <MapaEstablecimientos
                    establecimientos={establecimientosFiltrados}
                    seleccionados={seleccionados}
                    onMarkerClick={toggleEstablecimiento}
                    agruparMarcadores={true}
                  />
                </div>

              </div>
            )}
            <div className="space-y-3 md:space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base md:text-xl font-bold text-[#1e3a8a]">
                  {pestanaEstablecimientos === "predeterminados"
                    ? "Tus establecimientos habituales"
                    : pestanaEstablecimientos === "seleccionados"
                      ? "Establecimientos seleccionados"
                      : "Establecimientos disponibles"}
                </h3>

                <span className="shrink-0 text-xs font-semibold text-slate-500">
                  {establecimientosVisibles.length} resultados
                </span>
              </div>

              {establecimientosVisibles.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                  <p className="text-2xl mb-2">📍</p>

                  <p className="text-sm font-semibold text-[#1e3a8a]">
                    {pestanaEstablecimientos === "predeterminados"
                      ? "No tienes establecimientos habituales disponibles"
                      : pestanaEstablecimientos === "seleccionados"
                        ? "Aún no has seleccionado establecimientos"
                        : "No encontramos establecimientos con estos filtros"}
                  </p>

                  {pestanaEstablecimientos !== "explorar" && (
                    <button
                      type="button"
                      onClick={() => setPestanaEstablecimientos("explorar")}
                      className="mt-3 text-sm font-semibold text-[#2563eb]"
                    >
                      Explorar establecimientos →
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
                {establecimientosPaginados.map((est) => {
                  const activo = seleccionados.some((e) => e.id === est.id);
                  const expandido = establecimientoExpandido === est.id;

                  return (
                    <div
                      key={est.id}
                      onClick={() => toggleEstablecimiento(est)}
                      className={`relative border rounded-xl md:rounded-2xl p-3 md:p-4 cursor-pointer transition-all duration-200 ${activo
                          ? "border-[#2563eb] bg-blue-50 shadow-sm"
                          : "bg-white hover:bg-slate-50 hover:border-blue-200 border-slate-200"
                        }`}
                    >
                      <div className="flex items-start gap-2 md:gap-3">
                        <div
                          className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${activo
                              ? "bg-[#2563eb] border-[#2563eb] text-white"
                              : "bg-white border-slate-300 text-transparent"
                            }`}
                        >
                          ✓
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="font-semibold text-base text-slate-900 leading-tight">
                              {est.nombre}
                            </h4>

                            {activo && (
                              <span className="shrink-0 rounded-full bg-[#2563eb] px-3 py-1 text-[11px] font-semibold text-white">
                                Seleccionado
                              </span>
                            )}
                          </div>

                          <div className="mt-1">
                            <StarsPromedio
                              evaluado_id={est.uuid}
                              tipo="establecimiento"
                            />
                          </div>

                          <p className={`text-xs md:text-sm mt-1.5 text-slate-600 ${expandido ? "" : "line-clamp-2"
                            }`}>
                            {est.direccion}
                          </p>

                          <button
                            type="button"
                            aria-expanded={expandido}
                            onClick={(e) => {
                              e.stopPropagation();
                              setEstablecimientoExpandido(expandido ? null : est.id);
                            }}
                            className="mt-2 min-h-[36px] text-xs md:text-sm font-semibold text-[#2563eb]"
                          >
                            {expandido ? "Ocultar detalles ↑" : "Ver detalles ↓"}
                          </button>

                          {expandido && (
                            <div
                              className="mt-2 border-t border-slate-200 pt-3 space-y-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {est.horarios_semanales?.length > 0 ? (
                                <div className="text-sm text-slate-600">
                                  <p className="font-semibold mb-1">
                                    🕒 Horarios de atención
                                  </p>

                                  {formatearHorarios(est.horarios_semanales).map((grupo) => (
                                    <p key={grupo.dias} className="text-xs leading-5">
                                      <span className="font-medium">{grupo.dias}:</span>{" "}
                                      {grupo.horario}
                                    </p>
                                  ))}
                                </div>
                              ) : est.horario ? (
                                <p className="text-sm text-slate-600">
                                  🕒 <span className="font-semibold">Horario:</span>{" "}
                                  {est.horario}
                                </p>
                              ) : null}

                              <div className="text-xs text-slate-600">
                                <p className="font-semibold mb-1">
                                  📦 Capacidad disponible
                                </p>

                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500">
                                  <span>Pequeño: {est.capacidad_small}</span>
                                  <span>Mediano: {est.capacidad_medium}</span>
                                </div>
                              </div>
                            </div>
                          )}

                          {defaultsAplicados && activo && (
                            <span className="mt-3 inline-flex rounded-full bg-blue-100 px-3 py-1 text-[11px] font-semibold text-[#2563eb]">
                              ★ Predeterminado
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {pestanaEstablecimientos === "explorar" &&
                establecimientosVisibles.length > 0 && (
                  <div className="space-y-2 text-center pt-2">
                    <p className="text-xs text-slate-500">
                      Mostrando {establecimientosPaginados.length} de{" "}
                      {establecimientosVisibles.length} establecimientos
                    </p>

                    {establecimientosPaginados.length <
                      establecimientosVisibles.length && (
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

              {seleccionados.length > 0 && (
                <div className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-[#1e3a8a]">
                  <strong>{seleccionados.length}</strong> establecimientos seleccionados.
                  El cliente podrá elegir uno de estos establecimientos para recoger su
                  pedido.
                </div>
              )}
            </div>
          </section>
        )}

        <section className="bg-white border border-slate-200 rounded-3xl p-5 md:p-6 shadow-sm space-y-5">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={declaracionLegal}
              onChange={(e) => setDeclaracionLegal(e.target.checked)}
              className="mt-1"
            />

            <span className="text-sm text-slate-600">
              Confirmo que el paquete no contiene artículos ilegales,
              sustancias prohibidas, armas, dinero en efectivo u otros bienes
              restringidos.{" "}
              <Link href="/terminos" className="text-[#2563eb] underline">
                Ver Términos y Condiciones
              </Link>
              .
            </span>
          </label>

          {!protegerPedido && (
            <Button
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-white font-semibold shadow hover:shadow-lg transition-all"
              onClick={() => crearPedido()}
              disabled={loading}
            >
              {loading ? "Creando pedido..." : "Crear Pedido"}
            </Button>
          )}

          {protegerPedido && stripePromise && (
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <Elements stripe={stripePromise}>
                <ProteccionCheckoutForm
                  valorDeclarado={toNumber(valorDeclarado)}
                  montoProteccion={montoProteccion}
                  onPaymentSuccess={(paymentIntentId) =>
                    crearPedido(paymentIntentId)
                  }
                />
              </Elements>
            </div>
          )}
        </section>

        {mensaje && (
          <p
            className={`text-center font-medium ${mensaje.startsWith("✅") ? "text-emerald-600" : "text-red-600"
              }`}
          >
            {mensaje}
          </p>
        )}

        {pedidoCreado && (
          <SharePedidoCard
            folio={pedidoCreado.folio}
            codigo={pedidoCreado.codigo}
            correo={pedidoCreado.correo}
          />
        )}
      </div>
    </div>
  );
}

function CoinBalanceCard({ label, value }) {
  return (
    <div className="border border-blue-100 rounded-xl md:rounded-2xl p-3 md:p-5 bg-blue-50 text-[#1e3a8a]">
      <p className="text-[11px] md:text-xs font-semibold uppercase tracking-wide opacity-70">
        {label}
      </p>
      <p className="text-2xl md:text-3xl font-bold mt-1 md:mt-2">
        {value}
      </p>
    </div>
  );
}