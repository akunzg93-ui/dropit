import { createClient } from "@supabase/supabase-js";

type Params = {
  retiroId: string;
};

const money = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const equal = (a: number, b: number) =>
  Math.abs(a - b) <= 0.01;

export async function generateEstablishmentSettlementStatement({
  retiroId,
}: Params) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      retiroId
    )
  ) {
    throw new Error("RETIRO_ID_INVALID");
  }

  const pdfServiceUrl =
    process.env.PDF_SERVICE_URL?.replace(/\/+$/, "");

  if (!pdfServiceUrl) {
    throw new Error("PDF_SERVICE_URL_REQUIRED");
  }

  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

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

  const { data: applications, error: applicationsError } =
    await db
      .from("retiro_aplicaciones")
      .select("balance_movimiento_id,monto_aplicado")
      .eq("retiro_id", retiroId);

  if (applicationsError || !applications?.length) {
    throw new Error("RETIRO_APPLICATIONS_MISSING");
  }

  const movementIds = applications.map((application) =>
    Number(application.balance_movimiento_id)
  );

  if (new Set(movementIds).size !== movementIds.length) {
    throw new Error("RETIRO_APPLICATIONS_DUPLICATED");
  }

  const { data: movements, error: movementsError } = await db
    .from("balance_movimientos")
    .select(`
      id,
      pedido_id,
      establecimiento_id,
      modelo_financiero_version,
      status,
      moneda,
      fecha_pago,
      servicio_subtotal,
      servicio_iva,
      servicio_total,
      retencion_isr,
      retencion_iva,
      comision_monto,
      iva_monto,
      neto_establecimiento
    `)
    .in("id", movementIds);

  if (
    movementsError ||
    !movements ||
    movements.length !== movementIds.length
  ) {
    throw new Error("RETIRO_MOVEMENTS_INCOMPLETE");
  }

  const movementById = new Map(
    movements.map((movement) => [
      Number(movement.id),
      movement,
    ])
  );

  const establishmentIds = new Set<string>();
  const pedidoIds = new Set<number>();
  const statementMovements = [];

  let totalApplied = 0;

  for (const application of applications) {
    const movement = movementById.get(
      Number(application.balance_movimiento_id)
    );

    if (!movement) {
      throw new Error("RETIRO_MOVEMENT_NOT_FOUND");
    }

    if (movement.status !== "paid") {
      throw new Error("RETIRO_MOVEMENT_NOT_PAID");
    }

    if (Number(movement.modelo_financiero_version) !== 2) {
      throw new Error("RETIRO_REQUIRES_V2_ONLY");
    }

    if (String(movement.moneda).toUpperCase() !== "MXN") {
      throw new Error("UNSUPPORTED_CURRENCY");
    }

    const applied = Number(application.monto_aplicado);
    const net = Number(movement.neto_establecimiento);

    const amounts = {
      servicio_subtotal: Number(movement.servicio_subtotal),
      servicio_iva: Number(movement.servicio_iva),
      servicio_total: Number(movement.servicio_total),
      retencion_isr: Number(movement.retencion_isr),
      retencion_iva: Number(movement.retencion_iva),
      comision_monto: Number(movement.comision_monto),
      iva_monto: Number(movement.iva_monto),
    };

    if (
      !Number.isFinite(applied) ||
      !Number.isFinite(net) ||
      !Object.values(amounts).every(Number.isFinite) ||
      !equal(applied, net)
    ) {
      throw new Error("RETIRO_MOVEMENT_AMOUNTS_INVALID");
    }

    totalApplied = money(totalApplied + applied);
    establishmentIds.add(String(movement.establecimiento_id));
    pedidoIds.add(Number(movement.pedido_id));

    statementMovements.push({
      modelo_financiero_version: 2,
      folio: null as string | null,
      establecimiento: null as string | null,
      servicio_subtotal: amounts.servicio_subtotal,
      servicio_iva: amounts.servicio_iva,
      servicio_total: amounts.servicio_total,
      retencion_isr: amounts.retencion_isr,
      retencion_iva: amounts.retencion_iva,
      comision_monto: amounts.comision_monto,
      iva_monto: amounts.iva_monto,
      neto_establecimiento: net,
      monto_aplicado: applied,
      fecha_pago: movement.fecha_pago,
      establecimiento_id: String(movement.establecimiento_id),
      pedido_id: Number(movement.pedido_id),
    });
  }

  if (!equal(totalApplied, Number(retiro.monto))) {
    throw new Error("RETIRO_TOTAL_MISMATCH");
  }

  const { data: establishments, error: establishmentsError } =
    await db
      .from("establecimientos")
      .select("uuid,usuario_id,nombre")
      .in("uuid", [...establishmentIds]);

  if (
    establishmentsError ||
    !establishments ||
    establishments.length !== establishmentIds.size
  ) {
    throw new Error("RETIRO_ESTABLISHMENTS_INCOMPLETE");
  }

  const establishmentById = new Map(
    establishments.map((establishment) => [
      String(establishment.uuid),
      establishment,
    ])
  );

  for (const establishment of establishments) {
    if (establishment.usuario_id !== retiro.user_id) {
      throw new Error("RETIRO_OWNER_MISMATCH");
    }
  }

  const { data: pedidos, error: pedidosError } = await db
    .from("pedidos")
    .select("id,folio")
    .in("id", [...pedidoIds]);

  if (pedidosError || !pedidos || pedidos.length !== pedidoIds.size) {
    throw new Error("RETIRO_PEDIDOS_INCOMPLETE");
  }

  const pedidoById = new Map(
    pedidos.map((pedido) => [
      Number(pedido.id),
      pedido,
    ])
  );

  const pdfMovements = statementMovements.map((movement) => {
    const establishment = establishmentById.get(
      movement.establecimiento_id
    );
    const pedido = pedidoById.get(movement.pedido_id);

    if (!establishment?.nombre || !pedido?.folio) {
      throw new Error("RETIRO_STATEMENT_DATA_INCOMPLETE");
    }

    return {
      ...movement,
      establecimiento: establishment.nombre,
      folio: pedido.folio,
    };
  });

  const fechaPago =
    statementMovements.find((movement) => movement.fecha_pago)
      ?.fecha_pago || null;

  const response = await fetch(
    `${pdfServiceUrl}/generar-liquidacion`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({
        retiro: {
          id: retiro.id,
          monto: Number(retiro.monto),
          referencia_pago: retiro.referencia_pago,
          fecha_pago: fechaPago,
        },
        movimientos: pdfMovements,
      }),
    }
  );


     if (!response.ok) {
    const responseBody = await response.text().catch(() => "");

    console.error("El servicio PDF rechazó la liquidación:", {
      status: response.status,
      body: responseBody.slice(0, 500),
    });

    throw new Error(
      `SETTLEMENT_PDF_SERVICE_ERROR_${response.status}`
    );
  }

  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/pdf")) {
    throw new Error("SETTLEMENT_PDF_INVALID_RESPONSE");
  }

  const pdfBuffer = Buffer.from(
    await response.arrayBuffer()
  );

  if (pdfBuffer.length === 0) {
    throw new Error("SETTLEMENT_PDF_EMPTY");
  }

  const pdfPath =
    `retiros/${retiroId}/liquidacion/estado-liquidacion.pdf`;

  const { error: uploadError } = await db.storage
    .from("billing-documents")
    .upload(pdfPath, pdfBuffer, {
      contentType: "application/pdf",
      upsert: true,
    });

  if (uploadError) {
    console.error(
      "Error guardando estado de liquidación:",
      uploadError
    );

    throw new Error("SETTLEMENT_PDF_STORAGE_ERROR");
  }

  return {
    retiroId,
    pdfPath,
    total: Number(retiro.monto),
    movimientos: pdfMovements.length,
  };
}