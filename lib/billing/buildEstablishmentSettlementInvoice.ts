import type { CfdiIssuePayload } from "./invoice";

type FiscalProfile = {
  rfc: string;
  razon_social: string;
  codigo_postal: string;
  regimen_fiscal: string;
  uso_cfdi: string;
  email?: string;
};

type BuildEstablishmentSettlementInvoiceParams = {
  retiroId: string;

  fiscalProfile: FiscalProfile;

  settlement: {
    comision_monto: number;
    iva_monto: number;
    moneda: string;
  };
};

export function buildEstablishmentSettlementInvoice({
  retiroId,
  fiscalProfile,
  settlement,
}: BuildEstablishmentSettlementInvoiceParams): CfdiIssuePayload {
  if (settlement.moneda !== "MXN") {
    throw new Error("UNSUPPORTED_CURRENCY");
  }

  const subtotal = Number(
    Number(settlement.comision_monto).toFixed(2)
  );

  const iva = Number(
    Number(settlement.iva_monto).toFixed(2)
  );

  const total = Number(
    (subtotal + iva).toFixed(2)
  );

  if (
    !Number.isFinite(subtotal) ||
    !Number.isFinite(iva) ||
    subtotal <= 0 ||
    iva < 0
  ) {
    throw new Error("INVALID_SETTLEMENT_AMOUNTS");
  }

  return {
    version: "4.0",

    // Serie exclusiva para facturas por retiro.
    serie: "DRET",

    // Identificador único y estable del retiro.
    folio: retiroId.replace(/-/g, "").toUpperCase(),

    fecha: new Date().toISOString(),

    moneda: "MXN",

    tipoComprobante: "I",

    exportacion: "01",

    lugarExpedicion: process.env.SW_CP_EMISOR!,

    emisor: {
      rfc: process.env.SW_RFC_EMISOR!,
      nombre: process.env.SW_NOMBRE_EMISOR!,
      regimenFiscal: process.env.SW_REGIMEN_EMISOR!,
      codigoPostal: process.env.SW_CP_EMISOR!,
    },

    receptor: {
      rfc: fiscalProfile.rfc,
      nombre: fiscalProfile.razon_social,
      regimenFiscal: fiscalProfile.regimen_fiscal,
      codigoPostal: fiscalProfile.codigo_postal,
      usoCFDI: fiscalProfile.uso_cfdi.toUpperCase(),
      email: fiscalProfile.email,
    },

    conceptos: [
      {
        claveProductoServicio: "78102203",
        claveUnidad: "E48",
        unidad: "Servicio",

        descripcion:
          "Comisión por servicios de intermediación logística Dropit",

        cantidad: 1,

        valorUnitario: subtotal,
        importe: subtotal,

        objetoImp: "02",
        tasaIVA: 0.16,
      },
    ],

    subtotal,

    impuestos: {
      totalTrasladados: iva,
    },

    total,
  };
}