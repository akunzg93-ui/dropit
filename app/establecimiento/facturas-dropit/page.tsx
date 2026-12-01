"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  ReceiptText,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabaseClient";

type DropitInvoice = {
  id: string;
  retiro_id: string;
  estado: string;
  uuid_fiscal: string | null;
  folio: string | null;
  subtotal: number;
  impuestos: number;
  total: number;
  fecha_emision: string | null;
  pdf_disponible: boolean;
  retiro: {
    id: string;
    monto: number;
    created_at: string;
  } | null;
};

type Liquidacion = {
  retiro_id: string;
  monto: number;
  created_at: string;
  referencia_pago: string | null;
};

function formatoMoneda(value: number | string | null | undefined) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(value || 0));
}

function formatoFecha(value: string | null | undefined) {
  if (!value) return "Fecha pendiente";

  return new Date(value).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function FacturasDropitPage() {
  const router = useRouter();

  const [facturas, setFacturas] = useState<DropitInvoice[]>([]);
  const [liquidaciones, setLiquidaciones] = useState<Liquidacion[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [descargandoId, setDescargandoId] = useState<string | null>(null);
  const [descargandoLiquidacionId, setDescargandoLiquidacionId] =
    useState<string | null>(null);

  const cargarFacturas = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/establecimiento/login");
        return;
      }

      const response = await fetch(
        "/api/orders/billing/dropit-invoices",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
          "No se pudieron cargar las facturas y liquidaciones"
        );
      }

      setFacturas(data?.invoices || []);
      setLiquidaciones(data?.liquidaciones || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar las facturas y liquidaciones"
      );
    } finally {
      setCargando(false);
    }
  }, [router]);

  useEffect(() => {
    cargarFacturas();
  }, [cargarFacturas]);

  async function descargarPdf(factura: DropitInvoice) {
    setDescargandoId(factura.id);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/establecimiento/login");
        return;
      }

      const response = await fetch(
        `/api/orders/billing/invoices/${encodeURIComponent(
          factura.id
        )}/download?format=pdf`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          data?.error || "No se pudo descargar el PDF"
        );
      }

      const archivo = await response.blob();
      const objectUrl = URL.createObjectURL(archivo);
      const link = document.createElement("a");
      const nombreArchivo =
        factura.folio || factura.uuid_fiscal || factura.id;

      link.href = objectUrl;
      link.download = `factura-DRET-${nombreArchivo}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo descargar el PDF"
      );
    } finally {
      setDescargandoId(null);
    }
  }

  async function descargarLiquidacion(liquidacion: Liquidacion) {
    setDescargandoLiquidacionId(liquidacion.retiro_id);
    setError("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        router.replace("/establecimiento/login");
        return;
      }

      const response = await fetch(
        `/api/orders/billing/dropit-settlements/${encodeURIComponent(
          liquidacion.retiro_id
        )}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);

        throw new Error(
          data?.error ||
          "No se pudo descargar el estado de liquidación"
        );
      }

      const archivo = await response.blob();
      const objectUrl = URL.createObjectURL(archivo);
      const link = document.createElement("a");

      link.href = objectUrl;
      link.download = `estado-liquidacion-${liquidacion.retiro_id.slice(
        0,
        8
      )}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(objectUrl);
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo descargar el estado de liquidación"
      );
    } finally {
      setDescargandoLiquidacionId(null);
    }
  }

  if (cargando) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <Loader2
            size={32}
            className="mx-auto animate-spin text-[#2563eb]"
          />
          <p className="mt-4 text-sm font-medium text-slate-600">
            Cargando tus facturas y liquidaciones...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-3 pt-4 pb-24 md:px-5 md:pt-12 md:pb-32">
      <div className="mx-auto w-full max-w-5xl space-y-4 md:space-y-7">
        <section className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-9 shadow-sm">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-xl md:rounded-2xl border border-blue-100 bg-blue-50 text-[#2563eb]">
              <ReceiptText size={22} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.22em] text-blue-500">
                Finanzas
              </p>

              <h1 className="mt-1 text-xl md:text-4xl font-black leading-tight tracking-tight text-[#1e3a8a]">
                Facturas de Dropit
              </h1>
            </div>
          </div>

          <p className="mt-3 md:mt-4 max-w-2xl text-sm leading-relaxed text-slate-600">
            Consulta los CFDI de comisiones y descarga el desglose
            financiero de tus retiros pagados.
          </p>
        </section>

        {error && (
          <div className="min-w-0 break-words rounded-xl md:rounded-2xl border border-red-200 bg-red-50 p-3 md:p-4 text-xs md:text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <section className="min-w-0 space-y-3 md:space-y-4">
          <div>
            <h2 className="text-lg md:text-xl font-black text-[#1e3a8a]">
              CFDI de comisiones
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Facturas emitidas por Dropit por las comisiones de tus retiros.
            </p>
          </div>

          {facturas.length === 0 ? (
            <div className="rounded-2xl md:rounded-3xl border border-slate-200 bg-white px-4 py-6 md:p-8 text-center shadow-sm">
              <FileText
                size={36}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-3 md:mt-4 text-base md:text-lg font-bold text-[#1e3a8a]">
                Aún no tienes CFDI de Dropit
              </h3>

              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                Cuando se emita una factura por un retiro pagado,
                aparecerá aquí.
              </p>
            </div>
          ) : (
            facturas.map((factura) => {
              const emitida = factura.estado === "emitida";
              const estado = emitida
                ? "Emitida"
                : factura.estado === "error"
                  ? "En revisión"
                  : "Procesando";

              return (
                <article
                  key={factura.id}
                  className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-6 shadow-sm"
                >
                  <div className="flex flex-col gap-3 md:gap-5 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${emitida
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-amber-100 text-amber-800"
                            }`}
                        >
                          {emitida ? (
                            <CheckCircle2 size={14} />
                          ) : (
                            <AlertTriangle size={14} />
                          )}
                          {estado}
                        </span>

                        <span className="text-xs md:text-sm text-slate-500">
                          {formatoFecha(
                            factura.fecha_emision ||
                            factura.retiro?.created_at
                          )}
                        </span>
                      </div>

                      <h3 className="mt-2 md:mt-3 break-words text-base md:text-lg font-black leading-tight text-[#1e3a8a]">
                        Factura de retiro ·{" "}
                        {factura.folio || factura.id}
                      </h3>

                      {factura.uuid_fiscal && (
                        <p className="mt-1 break-all text-xs text-slate-500">
                          UUID fiscal: {factura.uuid_fiscal}
                        </p>
                      )}

                      <div className="mt-3 md:mt-4 grid grid-cols-2 gap-2 md:gap-3 md:grid-cols-3">
                        <Importe
                          label="Subtotal"
                          value={formatoMoneda(factura.subtotal)}
                        />
                        <Importe
                          label="IVA"
                          value={formatoMoneda(factura.impuestos)}
                        />
                        <div className="col-span-2 md:col-span-1 min-w-0">
                          <Importe
                            label="Total factura"
                            value={formatoMoneda(factura.total)}
                          />
                        </div>
                      </div>

                      {factura.retiro && (
                        <p className="mt-3 text-xs text-slate-500">
                          Retiro pagado:{" "}
                          {formatoMoneda(factura.retiro.monto)}
                        </p>
                      )}
                    </div>

                    <div className="w-full md:w-56 md:shrink-0 border-t border-slate-100 pt-3 md:border-0 md:pt-0">
                      {emitida && factura.pdf_disponible ? (
                        <Button
                          className="h-12 md:h-11 w-full rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-sm font-semibold text-white"
                          onClick={() => descargarPdf(factura)}
                          disabled={descargandoId === factura.id}
                        >
                          {descargandoId === factura.id ? (
                            <Loader2
                              size={17}
                              className="mr-2 animate-spin"
                            />
                          ) : (
                            <Download
                              size={17}
                              className="mr-2"
                            />
                          )}
                          Descargar PDF
                        </Button>
                      ) : (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm font-medium text-slate-500">
                          {emitida
                            ? "PDF pendiente"
                            : "Disponible al concluir la emisión"}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>

        <section className="min-w-0 space-y-3 md:space-y-4">
          <div>
            <h2 className="text-lg md:text-xl font-black text-[#1e3a8a]">
              Estados de liquidación
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Consulta el servicio, las retenciones, la comisión de Dropit
              y el neto pagado en cada retiro.
            </p>
          </div>

          {liquidaciones.length === 0 ? (
            <div className="rounded-2xl md:rounded-3xl border border-slate-200 bg-white px-4 py-6 md:p-8 text-center shadow-sm">
              <FileText
                size={36}
                className="mx-auto text-slate-400"
              />

              <h3 className="mt-3 md:mt-4 text-base md:text-lg font-bold text-[#1e3a8a]">
                Aún no tienes retiros pagados
              </h3>

              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                El desglose estará disponible aquí cuando se pague un retiro.
              </p>
            </div>
          ) : (
            liquidaciones.map((liquidacion) => (
              <article
                key={liquidacion.retiro_id}
                className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-6 shadow-sm"
              >
                <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 size={14} />
                        Pagado
                      </span>

                      <span className="text-xs md:text-sm text-slate-500">
                        Solicitud del {formatoFecha(liquidacion.created_at)}
                      </span>
                    </div>

                    <h3 className="mt-2 md:mt-3 break-words text-base md:text-lg font-black leading-tight text-[#1e3a8a]">
                      Estado de liquidación · #
                      {liquidacion.retiro_id.slice(0, 8).toUpperCase()}
                    </h3>

                    {liquidacion.referencia_pago && (
                      <p className="mt-1 break-all text-xs text-slate-500">
                        Referencia de pago: {liquidacion.referencia_pago}
                      </p>
                    )}

                    <div className="mt-3 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-3 md:inline-block md:px-4">
                      <p className="text-[10px] md:text-xs font-bold uppercase tracking-wide text-emerald-700">
                        Total transferido
                      </p>

                      <p className="mt-1 break-words text-xl md:text-2xl font-black tabular-nums text-emerald-800">
                        {formatoMoneda(liquidacion.monto)}
                      </p>
                    </div>
                  </div>

                  <div className="w-full md:w-56 md:shrink-0 border-t border-slate-100 pt-3 md:border-0 md:pt-0">
                    <Button
                      className="h-12 md:h-11 w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700"
                      onClick={() => descargarLiquidacion(liquidacion)}
                      disabled={
                        descargandoLiquidacionId ===
                        liquidacion.retiro_id
                      }
                    >
                      {descargandoLiquidacionId ===
                        liquidacion.retiro_id ? (
                        <Loader2
                          size={17}
                          className="mr-2 animate-spin"
                        />
                      ) : (
                        <Download
                          size={17}
                          className="mr-2"
                        />
                      )}
                      Descargar desglose
                    </Button>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

function Importe({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
      <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-base font-bold tabular-nums text-slate-800">
        {value}
      </p>
    </div>
  );
}