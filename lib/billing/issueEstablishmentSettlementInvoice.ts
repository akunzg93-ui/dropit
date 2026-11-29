import { createClient } from "@supabase/supabase-js";
import { buildEstablishmentSettlementInvoice } from "./buildEstablishmentSettlementInvoice";
import { parseCfdiXml } from "./cfdi";
import type { PacProvider } from "./pac/provider";

type Params = { retiroId: string; pac: PacProvider };

type FiscalProfile = {
  id: string;
  user_id: string;
  activo: boolean;
  rfc: string;
  razon_social: string;
  codigo_postal: string;
  regimen_fiscal: string;
  uso_cfdi: string;
  email?: string;
};

type Result = {
  invoiceId: string;
  retiroId: string;
  uuid: string;
  subtotal: number;
  impuestos: number;
  total: number;
  xmlPath: string;
  pdfPath: string | null;
};

const money = (n: number) =>
  Math.round((n + Number.EPSILON) * 100) / 100;

const equal = (a: number, b: number) =>
  Math.abs(a - b) <= 0.01;

const normalize = (s: string) =>
  s.trim().toUpperCase();

/**
 * Emite el CFDI de comisión por un retiro ya pagado.
 * No modifica el pago ni recalcula retenciones.
 *
 * IMPORTANTE:
 * Un error del PAC tras enviar la solicitud exige conciliación
 * manual antes de reintentar.
 */
export async function issueEstablishmentSettlementInvoice({
  retiroId,
  pac,
}: Params): Promise<Result> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      retiroId
    )
  ) {
    throw new Error("RETIRO_ID_INVALID");
  }

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 1. Validar retiro pagado

  const { data: retiro, error: retiroError } = await db
    .from("retiros")
    .select("id,user_id,monto,status,referencia_pago")
    .eq("id", retiroId)
    .single();

  if (retiroError || !retiro) {
    throw new Error("RETIRO_NOT_FOUND");
  }

  if (retiro.status !== "paid") {
    throw new Error("RETIRO_NOT_PAID");
  }

  if (!retiro.user_id) {
    throw new Error("RETIRO_USER_REQUIRED");
  }

  if (!retiro.referencia_pago) {
    throw new Error("RETIRO_PAYMENT_REFERENCE_REQUIRED");
  }

  // 2. Obtener aplicaciones del retiro

  const { data: applications, error: appsError } = await db
    .from("retiro_aplicaciones")
    .select("balance_movimiento_id,monto_aplicado")
    .eq("retiro_id", retiroId);

  if (appsError || !applications?.length) {
    throw new Error("RETIRO_APPLICATIONS_MISSING");
  }

  const ids = applications.map((a) =>
    Number(a.balance_movimiento_id)
  );

  if (new Set(ids).size !== ids.length) {
    throw new Error("RETIRO_APPLICATIONS_DUPLICATED");
  }

  // 3. Obtener movimientos financieros

  const { data: movements, error: movementsError } = await db
    .from("balance_movimientos")
    .select(
      "id,establecimiento_id,modelo_financiero_version,status,moneda,neto_establecimiento,comision_monto,iva_monto,estado_determinacion_fiscal"
    )
    .in("id", ids);

  if (
    movementsError ||
    !movements ||
    movements.length !== ids.length
  ) {
    throw new Error("RETIRO_MOVEMENTS_INCOMPLETE");
  }

  const byId = new Map(
    movements.map((m) => [Number(m.id), m])
  );

  let withdrawalTotal = 0;
  let subtotal = 0;
  let iva = 0;

  const establishmentIds = new Set<string>();

  for (const application of applications) {
    const m = byId.get(
      Number(application.balance_movimiento_id)
    );

    if (!m) {
      throw new Error("RETIRO_MOVEMENT_NOT_FOUND");
    }

    if (m.status !== "paid") {
      throw new Error("RETIRO_MOVEMENT_NOT_PAID");
    }

    // V1 conserva su propio esquema de facturación.
    if (m.modelo_financiero_version !== 2) {
      throw new Error("RETIRO_REQUIRES_V2_ONLY");
    }

    if (
      !["determinado", "no_sujeto"].includes(
        m.estado_determinacion_fiscal
      )
    ) {
      throw new Error("RETIRO_FISCAL_NOT_DETERMINED");
    }

    if (normalize(String(m.moneda ?? "")) !== "MXN") {
      throw new Error("UNSUPPORTED_CURRENCY");
    }

    const applied = Number(application.monto_aplicado);
    const net = Number(m.neto_establecimiento);
    const commission = Number(m.comision_monto);
    const tax = Number(m.iva_monto);

    if (
      ![applied, net, commission, tax].every(Number.isFinite) ||
      net <= 0 ||
      commission < 0 ||
      tax < 0 ||
      !equal(applied, net)
    ) {
      throw new Error("RETIRO_MOVEMENT_AMOUNTS_INVALID");
    }

    withdrawalTotal = money(withdrawalTotal + applied);
    subtotal = money(subtotal + commission);
    iva = money(iva + tax);

    establishmentIds.add(String(m.establecimiento_id));
  }

  if (!equal(withdrawalTotal, Number(retiro.monto))) {
    throw new Error("RETIRO_TOTAL_MISMATCH");
  }

  if (subtotal <= 0) {
    throw new Error("RETIRO_COMMISSION_INVALID");
  }

  // 4. Validar titularidad de los establecimientos

  const { data: establishments, error: estError } = await db
    .from("establecimientos")
    .select("uuid,usuario_id,fiscal_profile_id")
    .in("uuid", [...establishmentIds]);

  if (
    estError ||
    !establishments ||
    establishments.length !== establishmentIds.size
  ) {
    throw new Error("RETIRO_ESTABLISHMENTS_INCOMPLETE");
  }

  const profileIds = new Set<string>();

  for (const e of establishments) {
    if (e.usuario_id !== retiro.user_id) {
      throw new Error("RETIRO_OWNER_MISMATCH");
    }

    if (!e.fiscal_profile_id) {
      throw new Error("RETIRO_FISCAL_PROFILE_REQUIRED");
    }

    profileIds.add(String(e.fiscal_profile_id));
  }

   // 5. Validar perfiles fiscales del titular

  const { data: profiles, error: profileError } = await db
    .from("fiscal_profiles")
    .select(
      "id,user_id,activo,rfc,razon_social,codigo_postal,regimen_fiscal,uso_cfdi,email"
    )
    .in("id", [...profileIds]);

  if (
    profileError ||
    !profiles ||
    profiles.length !== profileIds.size
  ) {
    throw new Error("RETIRO_FISCAL_PROFILES_INCOMPLETE");
  }

  const normalizeFiscal = (value: unknown) =>
    String(value ?? "").trim().toUpperCase();

  const fiscalProfiles = profiles as FiscalProfile[];

  for (const profile of fiscalProfiles) {
    if (
      profile.user_id !== retiro.user_id ||
      !profile.activo
    ) {
      throw new Error("RETIRO_FISCAL_PROFILE_INVALID");
    }

    if (
      ![
        profile.rfc,
        profile.razon_social,
        profile.codigo_postal,
        profile.regimen_fiscal,
        profile.uso_cfdi,
      ].every(Boolean)
    ) {
      throw new Error("RETIRO_FISCAL_DATA_INCOMPLETE");
    }
  }

  // Consolidamos únicamente perfiles con los mismos
  // datos fiscales del receptor del CFDI.

  const fiscal = fiscalProfiles[0];

  for (const profile of fiscalProfiles.slice(1)) {
    if (
      normalizeFiscal(profile.rfc) !==
        normalizeFiscal(fiscal.rfc) ||
      normalizeFiscal(profile.razon_social) !==
        normalizeFiscal(fiscal.razon_social) ||
      normalizeFiscal(profile.codigo_postal) !==
        normalizeFiscal(fiscal.codigo_postal) ||
      normalizeFiscal(profile.regimen_fiscal) !==
        normalizeFiscal(fiscal.regimen_fiscal) ||
      normalizeFiscal(profile.uso_cfdi) !==
        normalizeFiscal(fiscal.uso_cfdi)
    ) {
      throw new Error("RETIRO_FISCAL_RECIPIENT_MISMATCH");
    }
  }

  // 6. Construir CFDI consolidado

  const cfdi = buildEstablishmentSettlementInvoice({
    retiroId,
    fiscalProfile: fiscal,
    settlement: {
      comision_monto: subtotal,
      iva_monto: iva,
      moneda: "MXN",
    },
  });

  if (
    !equal(cfdi.subtotal, subtotal) ||
    !equal(cfdi.impuestos.totalTrasladados, iva)
  ) {
    throw new Error("RETIRO_CFDI_TOTAL_MISMATCH");
  }

  // 7. Verificar si ya existe factura

  const { data: existing, error: existingError } = await db
    .from("invoices")
    .select("id,estado,uuid_fiscal")
    .eq("retiro_id", retiroId)
    .maybeSingle();

  if (existingError) {
    throw new Error("RETIRO_INVOICE_LOOKUP_ERROR");
  }

  if (existing) {
    throw new Error(
      existing.uuid_fiscal
        ? "RETIRO_INVOICE_ALREADY_STAMPED"
        : "RETIRO_INVOICE_ALREADY_EXISTS_REVIEW_REQUIRED"
    );
  }

  // 8. Crear registro de factura
  // UNIQUE(invoices.retiro_id) protege contra duplicados.

  const { data: invoice, error: insertError } = await db
    .from("invoices")
    .insert({
      retiro_id: retiroId,
      invoice_request_id: null,
      tipo_emisor: "dropit",
      estado: "procesando",
      subtotal: cfdi.subtotal,
      impuestos: cfdi.impuestos.totalTrasladados,
      total: cfdi.total,
      serie: cfdi.serie,
      folio: cfdi.folio,
    })
    .select("id")
    .single();

  if (insertError || !invoice) {
    throw new Error("RETIRO_INVOICE_CREATE_ERROR");
  }

  let pacAttempted = false;
  let stampedUuid: string | null = null;

  try {
    // 9. Timbrar CFDI
    // Criterio operativo pendiente de validación fiscal.

    const formaPago = "17"; // Compensación
    const metodoPago = "PUE";

    pacAttempted = true;

    const issued = await pac.issueInvoice(cfdi, {
      formaPago,
      metodoPago,
    });

    if (!issued.uuid || !issued.xml) {
      throw new Error("PAC_RESPONSE_INCOMPLETE");
    }

    stampedUuid = normalize(issued.uuid);

    // 10. Validar XML timbrado

    const parsed = parseCfdiXml(issued.xml);

    if (!parsed.valid || !parsed.data) {
      throw new Error("PAC_XML_INVALID");
    }

    if (normalize(parsed.data.uuid) !== stampedUuid) {
      throw new Error("PAC_UUID_MISMATCH");
    }

    if (
      normalize(parsed.data.rfcEmisor) !==
      normalize(cfdi.emisor.rfc)
    ) {
      throw new Error("PAC_ISSUER_RFC_MISMATCH");
    }

    if (
      normalize(parsed.data.rfcReceptor) !==
      normalize(cfdi.receptor.rfc)
    ) {
      throw new Error("PAC_RECEIVER_RFC_MISMATCH");
    }

    if (
      !equal(parsed.data.subtotal, cfdi.subtotal) ||
      !equal(parsed.data.total, cfdi.total)
    ) {
      throw new Error("PAC_AMOUNT_MISMATCH");
    }

    // 11. Guardar UUID antes de almacenar documentos

    const { error: uuidError } = await db
      .from("invoices")
      .update({
        uuid_fiscal: stampedUuid,
        fecha_emision: parsed.data.fecha,
        error_mensaje: null,
      })
      .eq("id", invoice.id);

    if (uuidError) {
      throw new Error(
        `STAMP_PERSISTENCE_ERROR:${stampedUuid}`
      );
    }

    // 12. Guardar XML

    const basePath =
      `retiros/${retiroId}/dropit/${invoice.id}`;

    const xmlPath = `${basePath}/factura.xml`;

    const { error: xmlError } = await db.storage
      .from("billing-documents")
      .upload(
        xmlPath,
        Buffer.from(issued.xml, "utf8"),
        {
          contentType: "application/xml",
          upsert: true,
        }
      );

    if (xmlError) {
      throw new Error(
        `XML_STORAGE_ERROR_AFTER_STAMP:${stampedUuid}`
      );
    }

    // 13. Generar PDF
    // El PDF no determina la validez fiscal del XML.

    let pdfPath: string | null = null;

    if (process.env.PDF_SERVICE_URL) {
      try {
        const response = await fetch(
          `${process.env.PDF_SERVICE_URL}/generar-factura`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            cache: "no-store",
            body: JSON.stringify({
              uuid: stampedUuid,
              serie: cfdi.serie,
              folio: cfdi.folio,
              fecha: parsed.data.fecha,
              fechaTimbrado: parsed.data.fechaTimbrado,
              noCertificadoCfdi:
                parsed.data.noCertificadoCfdi,
              noCertificadoSat:
                parsed.data.noCertificadoSat,
              selloCfdi: parsed.data.selloCfdi,
              selloSat: parsed.data.selloSat,
              rfcProvCertif:
                parsed.data.rfcProvCertif,
              formaPago,
              metodoPago,
              emisor: cfdi.emisor,
              receptor: cfdi.receptor,
              conceptos: cfdi.conceptos.map(
                ({
                  descripcion,
                  cantidad,
                  valorUnitario,
                  importe,
                }) => ({
                  descripcion,
                  cantidad,
                  valorUnitario,
                  importe,
                })
              ),
              subtotal: cfdi.subtotal,
              impuestos:
                cfdi.impuestos.totalTrasladados,
              total: cfdi.total,
            }),
          }
        );

        if (!response.ok) {
          throw new Error("PDF_SERVICE_ERROR");
        }

        const buffer = Buffer.from(
          await response.arrayBuffer()
        );

        const path = `${basePath}/factura.pdf`;

        const { error: pdfError } = await db.storage
          .from("billing-documents")
          .upload(path, buffer, {
            contentType: "application/pdf",
            upsert: true,
          });

        if (pdfError) {
          throw pdfError;
        }

        pdfPath = path;
      } catch (pdfError) {
        console.error(
          "PDF del retiro pendiente:",
          pdfError
        );
      }
    }

    // 14. Marcar factura emitida

    const { error: finishError } = await db
      .from("invoices")
      .update({
        estado: "emitida",
        xml_path: xmlPath,
        pdf_path: pdfPath,
        error_mensaje: null,
      })
      .eq("id", invoice.id);

    if (finishError) {
      throw new Error(
        `RETIRO_INVOICE_FINALIZE_ERROR:${stampedUuid}`
      );
    }

    return {
      invoiceId: invoice.id,
      retiroId,
      uuid: stampedUuid,
      subtotal: cfdi.subtotal,
      impuestos: cfdi.impuestos.totalTrasladados,
      total: cfdi.total,
      xmlPath,
      pdfPath,
    };
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "RETIRO_INVOICE_UNKNOWN_ERROR";

    // Nunca reintentar automáticamente después de contactar al PAC.

    await db
      .from("invoices")
      .update({
        estado: "error",
        error_mensaje: `${
          pacAttempted
            ? "REQUIRES_PAC_RECONCILIATION:"
            : "PRE_PAC_ERROR:"
        }${message}`.slice(0, 1000),
      })
      .eq("id", invoice.id);

    throw error;
  }
}