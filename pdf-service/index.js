const express = require("express");
const PDFDocument = require("pdfkit");
const QRCode = require("qrcode");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());

app.use(
  express.json({
    limit: "2mb",
  })
);

// ======================================================
// Helpers
// ======================================================

function money(value) {
  const number = Number(value || 0);

  return number.toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function text(value) {
  return String(value || "").trim();
}

function buildPdfResponse(doc, res) {
  const chunks = [];

  doc.on("data", (chunk) => {
    chunks.push(chunk);
  });

  doc.on("end", () => {
    const pdfBuffer =
      Buffer.concat(chunks);

    res.setHeader(
      "Content-Type",
      "application/pdf"
    );

    res.send(pdfBuffer);
  });
}

// ======================================================
// ETIQUETA EXISTENTE
// ======================================================

app.post(
  "/generar-etiqueta",
  async (req, res) => {
    try {
      const {
        folio,
        codigo_vendedor,
      } = req.body;

      if (
        !folio ||
        !codigo_vendedor
      ) {
        return res
          .status(400)
          .json({
            error:
              "Datos incompletos",
          });
      }

      const qrPayload =
        `${folio}|${codigo_vendedor}`;

      const qrBuffer =
        await QRCode.toBuffer(
          qrPayload
        );

      const doc =
        new PDFDocument({
          size: [300, 420],
          margin: 0,
        });

      buildPdfResponse(
        doc,
        res
      );

      // BORDE
      doc
        .rect(
          12,
          12,
          276,
          396
        )
        .lineWidth(1.5)
        .stroke("#e5e7eb");

      // LOGO
      const logoPath =
        path.join(
          __dirname,
          "..",
          "public",
          "brand",
          "logo-dropit.png"
        );

      doc.image(
        logoPath,
        110,
        25,
        {
          width: 80,
        }
      );

      doc
        .moveTo(40, 85)
        .lineTo(260, 85)
        .stroke("#e5e7eb");

      doc
        .fontSize(9)
        .fillColor("#6b7280")
        .text(
          "FOLIO",
          0,
          100,
          {
            align: "center",
          }
        );

      doc
        .fontSize(24)
        .fillColor("#000")
        .text(
          folio,
          0,
          115,
          {
            align: "center",
          }
        );

      doc
        .fontSize(10)
        .fillColor("#6b7280")
        .text(
          "Código",
          0,
          150,
          {
            align: "center",
          }
        );

      doc
        .fontSize(16)
        .fillColor("#1e40af")
        .text(
          codigo_vendedor,
          0,
          165,
          {
            align: "center",
          }
        );

      doc.image(
        qrBuffer,
        65,
        180,
        {
          width: 170,
        }
      );

      doc
        .moveTo(40, 350)
        .lineTo(260, 350)
        .stroke("#e5e7eb");

      doc
        .fontSize(9)
        .fillColor("#6b7280")
        .text(
          "Escanea al recibir el paquete",
          0,
          365,
          {
            align: "center",
          }
        );

      doc.end();
    } catch (err) {
      console.error(
        "Error generando etiqueta:",
        err
      );

      if (
        !res.headersSent
      ) {
        res
          .status(500)
          .json({
            error:
              "Error generando PDF",
          });
      }
    }
  }
);

// ======================================================
// FACTURA DROPIT
// ======================================================

app.post(
  "/generar-factura",
  async (req, res) => {
    try {
      const {
  uuid,
  serie,
  folio,
  fecha,

  fechaTimbrado,
  noCertificadoCfdi,
  noCertificadoSat,
  selloCfdi,
  selloSat,
  rfcProvCertif,

  formaPago,
  metodoPago,

        emisor,
        receptor,

        conceptos,

        subtotal,
        impuestos,
        total,
      } = req.body;

      if (
        !uuid ||
        !folio ||
        !emisor?.rfc ||
        !receptor?.rfc ||
        !Array.isArray(
          conceptos
        ) ||
        conceptos.length === 0
      ) {
        return res
          .status(400)
          .json({
            error:
              "Datos de factura incompletos",
          });
      }

      // ----------------------------------------------
      // QR Dropit / fiscal
      //
      // Por ahora contiene UUID.
      // Después podemos construir el QR SAT oficial.
      // ----------------------------------------------

      const qrBuffer =
        await QRCode.toBuffer(
          text(uuid),
          {
            width: 180,
          }
        );

      const doc =
        new PDFDocument({
          size: "LETTER",
          margin: 42,
          info: {
            Title:
              `Factura ${serie || ""}-${folio}`,
            Author:
              "Dropit",
          },
        });

      buildPdfResponse(
        doc,
        res
      );

      const logoPath =
        path.join(
          __dirname,
          "..",
          "public",
          "brand",
          "logo-dropit.png"
        );

            // ==================================================
      // HEADER
      // ==================================================

      doc.image(
        logoPath,
        42,
        40,
        {
          width: 95,
        }
      );

      const headerRightX = 300;
      const headerRightWidth = 270;

      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor("#64748b")
        .text(
          "COMPROBANTE FISCAL DIGITAL",
          headerRightX,
          42,
          {
            width: headerRightWidth,
            align: "right",
          }
        );

      doc
        .font("Helvetica-Bold")
        .fontSize(13)
        .fillColor("#1e3a8a")
        .text(
          `Serie: ${text(serie) || "CFDI"}`,
          headerRightX,
          58,
          {
            width: headerRightWidth,
            align: "right",
          }
        );

      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor("#475569")
        .text(
          `Folio: ${text(folio)}`,
          headerRightX,
          78,
          {
            width: headerRightWidth,
            align: "right",
          }
        );

      doc
        .fontSize(8.5)
        .fillColor("#64748b")
        .text(
          `Fecha: ${text(fecha)}`,
          headerRightX,
          95,
          {
            width: headerRightWidth,
            align: "right",
          }
        );

      doc
        .moveTo(42, 120)
        .lineTo(570, 120)
        .strokeColor("#e2e8f0")
        .stroke();

      // ==================================================
      // EMISOR / RECEPTOR
      // ==================================================

      const partyTop = 138;

      doc
        .fontSize(9)
        .fillColor("#2563eb")
        .text(
          "EMISOR",
          42,
          partyTop
        );

      doc
        .fontSize(11)
        .fillColor("#0f172a")
        .text(
          text(
            emisor.nombre
          ),
          42,
          partyTop + 17,
          {
            width: 235,
          }
        );

      doc
        .fontSize(9)
        .fillColor("#475569")
        .text(
          `RFC: ${text(
            emisor.rfc
          )}`,
          42,
          partyTop + 38
        );

      doc.text(
        `Régimen fiscal: ${text(
          emisor.regimenFiscal
        )}`,
        42,
        partyTop + 52
      );

      doc.text(
        `CP: ${text(
          emisor.codigoPostal
        )}`,
        42,
        partyTop + 66
      );

      doc
        .fontSize(9)
        .fillColor("#2563eb")
        .text(
          "RECEPTOR",
          310,
          partyTop
        );

      doc
        .fontSize(11)
        .fillColor("#0f172a")
        .text(
          text(
            receptor.nombre
          ),
          310,
          partyTop + 17,
          {
            width: 260,
          }
        );

      doc
        .fontSize(9)
        .fillColor("#475569")
        .text(
          `RFC: ${text(
            receptor.rfc
          )}`,
          310,
          partyTop + 38
        );

      doc.text(
        `Régimen fiscal: ${text(
          receptor.regimenFiscal
        )}`,
        310,
        partyTop + 52
      );

      doc.text(
        `CP: ${text(
          receptor.codigoPostal
        )}`,
        310,
        partyTop + 66
      );

      doc.text(
        `Uso CFDI: ${text(
          receptor.usoCFDI
        )}`,
        310,
        partyTop + 80
      );

      // ==================================================
      // CONCEPTOS
      // ==================================================

      let y = 250;

      doc
        .roundedRect(
          42,
          y,
          528,
          26,
          4
        )
        .fill(
          "#eff6ff"
        );

      doc
        .fillColor(
          "#1e3a8a"
        )
        .fontSize(8)
        .text(
          "DESCRIPCIÓN",
          52,
          y + 9
        );

      doc.text(
        "CANT.",
        355,
        y + 9,
        {
          width: 45,
          align: "right",
        }
      );

      doc.text(
        "PRECIO",
        410,
        y + 9,
        {
          width: 65,
          align: "right",
        }
      );

      doc.text(
        "IMPORTE",
        485,
        y + 9,
        {
          width: 75,
          align: "right",
        }
      );

      y += 36;

      for (
        const concepto of conceptos
      ) {
        doc
          .fontSize(9)
          .fillColor(
            "#0f172a"
          )
          .text(
            text(
              concepto.descripcion
            ),
            52,
            y,
            {
              width: 285,
            }
          );

        doc.text(
          text(
            concepto.cantidad
          ),
          355,
          y,
          {
            width: 45,
            align: "right",
          }
        );

        doc.text(
          `$${money(
            concepto.valorUnitario
          )}`,
          410,
          y,
          {
            width: 65,
            align: "right",
          }
        );

        doc.text(
          `$${money(
            concepto.importe
          )}`,
          485,
          y,
          {
            width: 75,
            align: "right",
          }
        );

        y += 32;
      }

      doc
        .moveTo(
          42,
          y
        )
        .lineTo(
          570,
          y
        )
        .strokeColor(
          "#e2e8f0"
        )
        .stroke();

      y += 20;

      // ==================================================
      // TOTALES
      // ==================================================

      doc
        .fontSize(9)
        .fillColor(
          "#475569"
        )
        .text(
          "Subtotal",
          385,
          y,
          {
            width: 90,
            align: "right",
          }
        );

      doc
        .fillColor(
          "#0f172a"
        )
        .text(
          `$${money(
            subtotal
          )}`,
          485,
          y,
          {
            width: 75,
            align: "right",
          }
        );

      y += 18;

      doc
        .fillColor(
          "#475569"
        )
        .text(
          "IVA",
          385,
          y,
          {
            width: 90,
            align: "right",
          }
        );

      doc
        .fillColor(
          "#0f172a"
        )
        .text(
          `$${money(
            impuestos
          )}`,
          485,
          y,
          {
            width: 75,
            align: "right",
          }
        );

      y += 22;

      doc
        .fontSize(13)
        .fillColor(
          "#1e3a8a"
        )
        .text(
          "Total",
          385,
          y,
          {
            width: 90,
            align: "right",
          }
        );

      doc.text(
        `$${money(
          total
        )} MXN`,
        475,
        y,
        {
          width: 85,
          align: "right",
        }
      );

      y += 42;

     // ==================================================
// DATOS FISCALES
// ==================================================

doc
  .roundedRect(
    42,
    y,
    528,
    190,
    8
  )
  .fill("#f8fafc");

// UUID

doc
  .fontSize(8)
  .fillColor("#64748b")
  .text(
    "UUID FISCAL",
    58,
    y + 16
  );

doc
  .fontSize(10)
  .fillColor("#0f172a")
  .text(
    text(uuid),
    58,
    y + 30,
    {
      width: 320,
    }
  );

// Datos de timbrado

doc
  .fontSize(7.5)
  .fillColor("#64748b")
  .text(
    `Fecha de timbrado: ${text(fechaTimbrado)}`,
    58,
    y + 52
  );

doc.text(
  `RFC proveedor certificación: ${text(rfcProvCertif)}`,
  58,
  y + 66
);

doc.text(
  `No. certificado CFDI: ${text(noCertificadoCfdi)}`,
  58,
  y + 80
);

doc.text(
  `No. certificado SAT: ${text(noCertificadoSat)}`,
  58,
  y + 94
);

// Pago

doc.text(
  `Forma de pago: ${text(formaPago)}`,
  58,
  y + 108
);

doc.text(
  `Método de pago: ${text(metodoPago)}`,
  58,
  y + 122
);

// Sellos

doc
  .fontSize(7)
  .fillColor("#64748b")
  .text(
    `Sello CFDI: ${text(selloCfdi)}`,
    58,
    y + 140,
    {
      width: 370,
      height: 16,
      ellipsis: true,
    }
  );

doc.text(
  `Sello SAT: ${text(selloSat)}`,
  58,
  y + 158,
  {
    width: 370,
    height: 16,
    ellipsis: true,
  }
);

// QR

doc.image(
  qrBuffer,
  455,
  y + 20,
  {
    width: 96,
  }
);

doc
  .fontSize(7.5)
  .fillColor("#64748b")
  .text(
    "Este documento es una representación impresa de un CFDI.",
    58,
    y + 176
  );
      // ==================================================
      // FOOTER
      // ==================================================

      doc
        .fontSize(8)
        .fillColor(
          "#94a3b8"
        )
        .text(
          "Dropit · Documento generado a partir del XML fiscal timbrado.",
          42,
          738,
          {
            width: 528,
            align: "center",
          }
        );

      doc.end();
    } catch (err) {
      console.error(
        "Error generando factura:",
        err
      );

      if (
        !res.headersSent
      ) {
        res
          .status(500)
          .json({
            error:
              "Error generando factura PDF",
          });
      }
    }
  }
);

// ======================================================
// ESTADO INFORMATIVO DE LIQUIDACIÓN
// ======================================================

app.post(
  "/generar-liquidacion",
  (req, res) => {
    try {
      const { retiro, movimientos } =
        req.body || {};

      if (
        !retiro?.id ||
        !Array.isArray(movimientos) ||
        movimientos.length === 0
      ) {
        return res.status(400).json({
          error: "Datos de liquidación incompletos",
        });
      }

      const camposImporte = [
        "servicio_subtotal",
        "servicio_iva",
        "servicio_total",
        "retencion_isr",
        "retencion_iva",
        "comision_monto",
        "iva_monto",
        "neto_establecimiento",
        "monto_aplicado",
      ];

      const lineas = movimientos.map((movimiento) => {
        if (
          Number(movimiento.modelo_financiero_version) !== 2 ||
          !movimiento.folio ||
          !movimiento.establecimiento
        ) {
          throw new Error("MOVIMIENTO_V2_INVALIDO");
        }

        const importes = {};

        for (const campo of camposImporte) {
          const importe = Number(movimiento[campo]);

          if (!Number.isFinite(importe) || importe < 0) {
            throw new Error("IMPORTE_INVALIDO");
          }

          importes[campo] = importe;
        }

        if (
          Math.abs(
            importes.neto_establecimiento -
              importes.monto_aplicado
          ) > 0.01
        ) {
          throw new Error("NETO_NO_COINCIDE");
        }

        return {
          folio: text(movimiento.folio),
          establecimiento: text(movimiento.establecimiento),
          ...importes,
        };
      });

      const totalRetiro = Number(retiro.monto);

      if (!Number.isFinite(totalRetiro) || totalRetiro <= 0) {
        return res.status(400).json({
          error: "Monto del retiro inválido",
        });
      }

      const sumar = (campo) =>
        lineas.reduce(
          (total, linea) => total + linea[campo],
          0
        );

      const totalAplicado = sumar("monto_aplicado");

      if (Math.abs(totalAplicado - totalRetiro) > 0.01) {
        return res.status(409).json({
          error: "El detalle no coincide con el total del retiro",
        });
      }

      const logoPath = path.join(
        __dirname,
        "..",
        "public",
        "brand",
        "logo-dropit.png"
      );

      const doc = new PDFDocument({
        size: "LETTER",
        margin: 42,
        info: {
          Title: `Estado de liquidación ${retiro.id}`,
          Author: "Dropit",
        },
      });

      buildPdfResponse(doc, res);

      doc.image(logoPath, 42, 34, { width: 72 });

      doc
        .font("Helvetica-Bold")
        .fontSize(17)
        .fillColor("#1e3a8a")
        .text("Estado de liquidación", 130, 42);

      doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#64748b")
        .text("DOCUMENTO INFORMATIVO · NO ES CFDI", 130, 66);

      doc
        .moveTo(42, 96)
        .lineTo(570, 96)
        .strokeColor("#e2e8f0")
        .stroke();

      doc
        .fontSize(9)
        .fillColor("#475569")
        .text(`Retiro: ${text(retiro.id)}`, 42, 110);

      const fechaPago = retiro.fecha_pago
        ? new Date(retiro.fecha_pago).toLocaleString(
            "es-MX",
            { timeZone: "America/Mexico_City" }
          )
        : "No disponible";

      doc.text(`Fecha de pago: ${fechaPago}`, 42, 126);
      doc.text(
        `Referencia de pago: ${text(retiro.referencia_pago) || "No disponible"}`,
        42,
        142
      );

      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .fillColor("#059669")
        .text(
          `Total transferido: $${money(totalRetiro)} MXN`,
          42,
          164
        );

      let y = 198;

      const iniciarPaginaContinua = () => {
        doc.addPage();
        doc
          .font("Helvetica-Bold")
          .fontSize(12)
          .fillColor("#1e3a8a")
          .text("Estado de liquidación · continuación", 42, 42);
        doc
          .moveTo(42, 66)
          .lineTo(570, 66)
          .strokeColor("#e2e8f0")
          .stroke();
        y = 86;
      };

      for (const linea of lineas) {
        if (y + 166 > 700) {
          iniciarPaginaContinua();
        }

        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .fillColor("#0f172a")
          .text(linea.establecimiento, 42, y, {
            width: 340,
          });

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor("#64748b")
          .text(`Pedido ${linea.folio}`, 42, y + 15);

        y += 34;

        const renglones = [
          ["Servicio antes de IVA", linea.servicio_subtotal],
          ["IVA del servicio", linea.servicio_iva],
          ["Retención ISR", -linea.retencion_isr],
          ["Retención IVA", -linea.retencion_iva],
          ["Comisión Dropit", -linea.comision_monto],
          ["IVA de la comisión", -linea.iva_monto],
        ];

        for (const [etiqueta, importe] of renglones) {
          doc
            .font("Helvetica")
            .fontSize(8.5)
            .fillColor("#475569")
            .text(etiqueta, 52, y, { width: 350 });

          const signo = importe < 0 ? "-" : "";
          doc
            .text(
              `${signo}$${money(Math.abs(importe))}`,
              470,
              y,
              { width: 90, align: "right" }
            );

          y += 15;
        }

        doc
          .moveTo(42, y + 1)
          .lineTo(570, y + 1)
          .strokeColor("#e2e8f0")
          .stroke();

        y += 8;

        doc
          .font("Helvetica-Bold")
          .fontSize(9)
          .fillColor("#0f172a")
          .text("Neto aplicado al retiro", 52, y, {
            width: 350,
          });

        doc.text(
          `$${money(linea.monto_aplicado)} MXN`,
          450,
          y,
          { width: 110, align: "right" }
        );

        y += 28;
      }

      if (y + 150 > 700) {
        iniciarPaginaContinua();
      }

      doc
        .roundedRect(42, y, 528, 126, 8)
        .fill("#f8fafc");

      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#1e3a8a")
        .text("Resumen del retiro", 56, y + 12);

      const resumen = [
        ["Servicios antes de IVA", sumar("servicio_subtotal")],
        ["IVA de los servicios", sumar("servicio_iva")],
        [
          "Retenciones ISR e IVA",
          sumar("retencion_isr") + sumar("retencion_iva"),
        ],
        ["Comisión Dropit", sumar("comision_monto")],
        ["IVA de la comisión", sumar("iva_monto")],
      ];

      let resumenY = y + 32;

      for (const [etiqueta, importe] of resumen) {
        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor("#475569")
          .text(etiqueta, 56, resumenY, { width: 350 });

        doc
          .text(`$${money(importe)}`, 470, resumenY, {
            width: 85,
            align: "right",
          });

        resumenY += 14;
      }

      doc
        .font("Helvetica")
        .fontSize(7.5)
        .fillColor("#64748b")
        .text(
          "Las retenciones reflejan los importes registrados en cada movimiento financiero. Este documento es informativo y no sustituye un CFDI.",
          42,
          y + 138,
          { width: 528 }
        );

      doc.end();
    } catch (err) {
      console.error("Error generando estado de liquidación:", err);

      if (!res.headersSent) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : "Error generando estado de liquidación",
        });
      }
    }
  }
);

// ======================================================
// SERVER
// ======================================================

app.listen(
  4000,
  () => {
    console.log(
      "🔥 PDF Service corriendo en http://localhost:4000"
    );
  }
);