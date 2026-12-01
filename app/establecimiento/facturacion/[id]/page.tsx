"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  ReceiptText,
  Upload,
  FileText,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabaseClient";

type InvoiceDetail = {
  invoice_request_id: string;
  pedido_id: number;
  folio: string | null;

  establecimiento_id: number | null;
  establecimiento_nombre: string | null;
  fiscal_profile_id: string | null;

  request_estado: string;

  receptor: {
    rfc?: string;
    razon_social?: string;
    email?: string;
  } | null;

  monto_esperado: number | null;

  invoice: {
    id: string;
    estado: string;
    xml_path?: string | null;
    pdf_path?: string | null;
    uuid_fiscal?: string | null;
    error_mensaje?: string | null;
  } | null;
};

type ValidationResult = {
  ok?: boolean;
  stage?: string;
  errors?: string[];
  error?: string;
  invoice_id?: string;
  cfdi?: {
    uuid?: string;
    rfcEmisor?: string;
    rfcReceptor?: string;
    subtotal?: number;
    total?: number;
    fecha?: string;
  };
};

export default function FacturaEstablecimientoDetallePage() {
  const router = useRouter();
  const params = useParams();

  const invoiceRequestId = String(params?.id || "");

  const [factura, setFactura] =
    useState<InvoiceDetail | null>(null);

  const [xml, setXml] =
    useState<File | null>(null);

  const [pdf, setPdf] =
    useState<File | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [subiendo, setSubiendo] =
    useState(false);

  const [error, setError] =
    useState("");

  const [mensaje, setMensaje] =
    useState("");

  // =====================================================
  // 1. Sesión
  // =====================================================

  async function getSessionToken() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error("UNAUTHORIZED");
    }

    return session.access_token;
  }

  // =====================================================
  // 2. Cargar información de la factura
  // =====================================================

  async function cargarFactura() {
    try {
      setLoading(true);

      const token = await getSessionToken();

      const response = await fetch(
        "/api/orders/billing/establishment-invoices",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
          "No se pudo cargar la factura"
        );
      }

      const encontrada = (
        data?.invoices || []
      ).find(
        (item: InvoiceDetail) =>
          item.invoice_request_id ===
          invoiceRequestId
      );

      if (!encontrada) {
        throw new Error(
          "Factura no encontrada"
        );
      }

      setFactura(encontrada);

      return encontrada as InvoiceDetail;
    } catch (err) {
      console.error(
        "Error cargando factura:",
        err
      );

      if (
        err instanceof Error &&
        err.message === "UNAUTHORIZED"
      ) {
        router.replace(
          "/establecimiento/login"
        );

        return null;
      }

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar la factura"
      );

      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!invoiceRequestId) return;

    cargarFactura();
  }, [invoiceRequestId]);

  // =====================================================
  // 3. Validación fiscal
  // =====================================================

  async function validarFactura(
    token: string
  ): Promise<ValidationResult> {
    const response = await fetch(
      `/api/orders/billing/establishment-invoices/${invoiceRequestId}/validate`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data: ValidationResult =
      await response.json();

    if (!response.ok) {
      const mensajeError =
        data?.errors?.join(" | ") ||
        data?.error ||
        "No fue posible validar el CFDI";

      throw new Error(mensajeError);
    }

    if (!data.ok) {
      throw new Error(
        "La validación no pudo completarse"
      );
    }

    return data;
  }

  // =====================================================
  // 4. Subir XML y PDF + validar automáticamente
  // =====================================================

  async function subirFactura() {
    if (!factura) return;

    if (!xml || !pdf) {
      setError(
        "Selecciona el XML y el PDF de la factura."
      );
      return;
    }

    if (!factura.fiscal_profile_id) {
      setError(
        "Configura primero los datos fiscales del establecimiento."
      );
      return;
    }

    try {
      setSubiendo(true);
      setError("");
      setMensaje("");

      const token =
        await getSessionToken();

      // ================================================
      // 4.1 Subir documentos
      // ================================================

      const formData = new FormData();

      formData.append(
        "invoice_request_id",
        factura.invoice_request_id
      );

      formData.append("xml", xml);
      formData.append("pdf", pdf);

      const uploadResponse = await fetch(
        "/api/orders/billing/establishment-invoices/upload",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const uploadData =
        await uploadResponse.json();

      if (!uploadResponse.ok) {
        throw new Error(
          uploadData?.error ||
          "No se pudieron subir los documentos"
        );
      }

      // Los documentos ya están registrados.
      // No deben volver a subirse si falla la validación.

      setXml(null);
      setPdf(null);

      // ================================================
      // 4.2 Validar automáticamente
      // ================================================

      try {
        const resultado =
          await validarFactura(token);

        await cargarFactura();

        setMensaje(
          resultado.cfdi?.uuid
            ? `CFDI validado correctamente. UUID: ${resultado.cfdi.uuid}`
            : "CFDI validado correctamente."
        );
      } catch (validationError) {
        console.error(
          "Error validando CFDI:",
          validationError
        );

        await cargarFactura();

        setError(
          validationError instanceof Error
            ? validationError.message
            : "No fue posible validar el CFDI"
        );
      }
    } catch (err) {
      console.error(
        "Error subiendo factura:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo procesar la factura"
      );
    } finally {
      setSubiendo(false);
    }
  }

  // =====================================================
  // 5. Reintentar validación sin volver a subir archivos
  // =====================================================

  async function reintentarValidacion() {
    if (!factura) return;

    try {
      setSubiendo(true);
      setError("");
      setMensaje("");

      const token =
        await getSessionToken();

      const resultado =
        await validarFactura(token);

      await cargarFactura();

      setMensaje(
        resultado.cfdi?.uuid
          ? `CFDI validado correctamente. UUID: ${resultado.cfdi.uuid}`
          : "CFDI validado correctamente."
      );
    } catch (err) {
      console.error(
        "Error reintentando validación:",
        err
      );

      await cargarFactura();

      setError(
        err instanceof Error
          ? err.message
          : "No fue posible validar el CFDI"
      );
    } finally {
      setSubiendo(false);
    }
  }

  // =====================================================
  // 6. Pantalla de carga
  // =====================================================

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <Loader2
            size={32}
            className="mx-auto animate-spin text-[#2563eb]"
          />

          <p className="mt-4 text-sm font-medium text-slate-600">
            Cargando factura...
          </p>
        </div>
      </main>
    );
  }

  // =====================================================
  // 7. Factura no encontrada
  // =====================================================

  if (!factura) {
    return (
      <main className="min-h-screen bg-slate-50 px-5 py-10">
        <div className="mx-auto max-w-2xl rounded-3xl border border-red-200 bg-white p-7 shadow-sm">
          <AlertTriangle
            className="text-red-500"
            size={30}
          />

          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            No se pudo cargar la factura
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            {error ||
              "La factura solicitada no está disponible."}
          </p>

          <Button
            className="mt-6"
            onClick={() =>
              router.push(
                "/establecimiento/facturacion"
              )
            }
          >
            Volver
          </Button>
        </div>
      </main>
    );
  }

  // =====================================================
  // 8. Estados y permisos de la interfaz
  // =====================================================

  const estadoFactura =
    factura.invoice?.estado || "pendiente";

  const permiteCarga =
    estadoFactura === "pendiente" ||
    estadoFactura === "error";

  const tieneDocumentos =
    Boolean(factura.invoice?.xml_path) &&
    Boolean(factura.invoice?.pdf_path);

  const puedeReintentar =
    permiteCarga && tieneDocumentos;

  const facturaEmitida =
    estadoFactura === "emitida";

  const facturaProcesando =
    estadoFactura === "procesando";

  // =====================================================
  // 9. Interfaz principal
  // =====================================================

  return (
    <main className="min-h-screen bg-slate-50 px-3 pt-4 pb-24 md:px-5 md:pt-12 md:pb-32">
      <div className="mx-auto w-full max-w-3xl space-y-4 md:space-y-6">

        {/* Volver */}

        <button
          type="button"
          onClick={() =>
            router.push(
              "/establecimiento/facturacion"
            )
          }
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-[#2563eb]"
        >
          <ArrowLeft size={16} />
          Volver a facturación
        </button>

        {/* =============================================
            Información de la factura
        ============================================= */}

        <section className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-8 shadow-sm">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-xl md:rounded-2xl border border-blue-100 bg-blue-50 text-[#2563eb]">
              <ReceiptText size={22} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.22em] text-blue-500">
                Factura solicitada
              </p>

              <h1 className="mt-1 break-words text-xl md:text-3xl font-black leading-tight tracking-tight text-[#1e3a8a]">
                {factura.folio ||
                  `Pedido ${factura.pedido_id}`}
              </h1>
            </div>
          </div>

          <p className="mt-3 md:mt-4 break-words text-sm text-slate-500">
            {factura.establecimiento_nombre ||
              "Establecimiento"}
          </p>

          <div className="mt-4 md:mt-7 grid grid-cols-2 gap-2 md:gap-3">
            <InfoItem
              label="Importe esperado"
              value={
                factura.monto_esperado != null
                  ? `$${factura.monto_esperado.toFixed(2)} MXN`
                  : "No disponible"
              }
            />

            <InfoItem
              label="Estado"
              value={estadoFactura}
            />

            <InfoItem
              label="RFC receptor"
              value={
                factura.receptor?.rfc ||
                "No disponible"
              }
            />

            <div className="col-span-2 md:col-span-1 min-w-0">
              <InfoItem
                label="RFC receptor"
                value={
                  factura.receptor?.rfc ||
                  "No disponible"
                }
              />
            </div>
          </div>
        </section>

        {/* =============================================
            Perfil fiscal faltante
        ============================================= */}

        {!factura.fiscal_profile_id ? (
          <section className="min-w-0 rounded-2xl md:rounded-3xl border border-amber-200 bg-amber-50 p-4 md:p-6">
            <div className="flex items-start gap-3">
              <AlertTriangle
                size={22}
                className="mt-0.5 shrink-0 text-amber-600"
              />

              <div>
                <h2 className="font-bold text-amber-900">
                  Configura tus datos fiscales
                </h2>

                <p className="mt-2 text-sm leading-6 text-amber-800">
                  Antes de subir una factura debes asociar
                  un perfil fiscal a este establecimiento.
                </p>
              </div>
            </div>

            <Button
              className="mt-4 md:mt-5 h-11 w-full md:w-auto rounded-xl bg-amber-600 text-sm font-semibold text-white hover:bg-amber-700"
              onClick={() => {
                if (factura.establecimiento_id) {
                  router.push(
                    `/establecimiento/onboarding-fiscal?establecimiento_id=${factura.establecimiento_id}`
                  );
                }
              }}
            >
              Configurar datos fiscales
            </Button>
          </section>
        ) : (
          <section className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-8 shadow-sm">

            {/* Encabezado */}

            <div className="mb-4 md:mb-6">
              <h2 className="text-lg md:text-xl font-bold text-[#1e3a8a]">
                Facturación del establecimiento
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Carga el XML y PDF correspondientes a esta
                operación. Dropit verificará los datos
                fiscales antes de aceptar la factura.
              </p>
            </div>

            {/* =========================================
                Mensajes
            ========================================= */}

            {error && (
              <div className="mb-3 md:mb-5 min-w-0 break-words rounded-xl md:rounded-2xl border border-red-200 bg-red-50 p-3 md:p-4 text-xs md:text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            {mensaje && (
              <div className="mb-3 md:mb-5 flex min-w-0 items-start gap-2 md:gap-3 rounded-xl md:rounded-2xl border border-emerald-200 bg-emerald-50 p-3 md:p-4 text-xs md:text-sm font-medium text-emerald-800">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span className="min-w-0 break-words">{mensaje}</span>
              </div>
            )}

            {/* =========================================
                Factura emitida
            ========================================= */}

            {facturaEmitida && (
              <div className="min-w-0 rounded-xl md:rounded-2xl border border-emerald-200 bg-emerald-50 p-3 md:p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    size={24}
                    className="shrink-0 text-emerald-600"
                  />

                  <div>
                    <h3 className="font-bold text-emerald-900">
                      Factura validada correctamente
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-emerald-800">
                      El CFDI fue validado y registrado
                      correctamente en Dropit.
                    </p>

                    {factura.invoice?.uuid_fiscal && (
                      <p className="mt-3 break-all text-xs font-medium text-emerald-800">
                        UUID: {factura.invoice.uuid_fiscal}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* =========================================
                Factura en procesamiento
            ========================================= */}

            {facturaProcesando && (
              <div className="min-w-0 rounded-xl md:rounded-2xl border border-blue-200 bg-blue-50 p-3 md:p-5">
                <div className="flex items-start gap-3">
                  <Loader2
                    size={22}
                    className="shrink-0 animate-spin text-blue-600"
                  />

                  <div>
                    <h3 className="font-bold text-blue-900">
                      Validación en proceso
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-blue-800">
                      La factura está siendo validada.
                      Actualiza la página posteriormente
                      para consultar su estado.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* =========================================
                Carga de documentos
            ========================================= */}

            {permiteCarga && (
              <>
                {tieneDocumentos && (
                  <div className="mb-3 md:mb-5 min-w-0 rounded-xl md:rounded-2xl border border-blue-200 bg-blue-50 p-3 md:p-4">
                    <div className="flex items-start gap-3">
                      <FileText
                        size={20}
                        className="mt-0.5 shrink-0 text-blue-600"
                      />

                      <div>
                        <p className="text-sm font-bold text-blue-900">
                          Documentos registrados
                        </p>

                        <p className="mt-1 text-sm leading-6 text-blue-800">
                          Ya existen archivos XML y PDF
                          asociados a esta factura.
                          Puedes reintentar su validación
                          sin volver a cargarlos.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {estadoFactura === "error" &&
                  factura.invoice?.error_mensaje && (
                    <div className="mb-3 md:mb-5 min-w-0 break-words rounded-xl md:rounded-2xl border border-amber-200 bg-amber-50 p-3 md:p-4">
                      <div className="flex items-start gap-3">
                        <AlertTriangle
                          size={20}
                          className="mt-0.5 shrink-0 text-amber-600"
                        />

                        <div>
                          <p className="text-sm font-bold text-amber-900">
                            La factura requiere atención
                          </p>

                          <p className="mt-1 text-sm leading-6 text-amber-800">
                            {factura.invoice.error_mensaje}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                {/* Selectores */}

                <div className="grid gap-3 md:gap-4 sm:grid-cols-2">
                  <FileSelector
                    label="XML del CFDI"
                    accept=".xml,text/xml,application/xml"
                    file={xml}
                    onChange={setXml}
                  />

                  <FileSelector
                    label="PDF de la factura"
                    accept=".pdf,application/pdf"
                    file={pdf}
                    onChange={setPdf}
                  />
                </div>

                {/* Botón principal */}

                <Button
                  disabled={
                    subiendo ||
                    !xml ||
                    !pdf
                  }
                  className="mt-4 md:mt-6 h-12 w-full rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-sm md:text-base font-bold text-white"
                  onClick={subirFactura}
                >
                  {subiendo ? (
                    <>
                      <Loader2
                        size={18}
                        className="mr-2 animate-spin"
                      />
                      Procesando...
                    </>
                  ) : (
                    <>
                      <Upload
                        size={18}
                        className="mr-2"
                      />
                      Subir y validar factura
                    </>
                  )}
                </Button>

                {/* =====================================
                    Reintento de validación
                ===================================== */}

                {puedeReintentar && (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-3 h-12 w-full rounded-xl border-blue-300 font-semibold text-blue-700 hover:bg-blue-50"
                    disabled={subiendo}
                    onClick={reintentarValidacion}
                  >
                    {subiendo ? (
                      <>
                        <Loader2
                          size={18}
                          className="mr-2 animate-spin"
                        />
                        Validando...
                      </>
                    ) : (
                      <>
                        <RefreshCw
                          size={18}
                          className="mr-2"
                        />
                        Reintentar validación
                      </>
                    )}
                  </Button>
                )}
              </>
            )}

          </section>
        )}
      </div>
    </main>
  );
}

// =====================================================
// Selector de archivos
// =====================================================

function FileSelector({
  label,
  accept,
  file,
  onChange,
}: {
  label: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  return (
    <label
      className={`flex min-w-0 cursor-pointer items-center gap-3 rounded-xl md:rounded-2xl border border-dashed p-3 md:p-5 transition md:flex-col md:items-start ${file
        ? "border-emerald-300 bg-emerald-50"
        : "border-slate-300 bg-slate-50 hover:border-blue-300 hover:bg-blue-50/40"
        }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${file
          ? "bg-emerald-100 text-emerald-600"
          : "bg-blue-50 text-[#2563eb]"
          }`}
      >
        {file ? (
          <CheckCircle2 size={22} />
        ) : (
          <FileText size={22} />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm md:text-base font-semibold text-slate-800">
          {label}
        </p>

        <p className="mt-1 break-all text-xs text-slate-500">
          {file ? file.name : "Selecciona un archivo"}
        </p>
      </div>

      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) =>
          onChange(event.target.files?.[0] || null)
        }
      />
    </label>
  );
}

// =====================================================
// Elemento de información
// =====================================================

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3">
      <p className="text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-1 break-words text-sm md:text-base font-semibold text-slate-800">
        {value}
      </p>
    </div>
  );
}