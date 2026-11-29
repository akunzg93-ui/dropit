import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getBillingUser } from "@/lib/billing/auth";

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(req: Request) {
  try {
    const user = await getBillingUser(req);
    const supabase = getAdminClient();

    const { data: retiros, error: retirosError } = await supabase
      .from("retiros")
      .select("id, monto, created_at, referencia_pago")
      .eq("user_id", user.id)
      .eq("status", "paid")
      .order("created_at", { ascending: false });

    if (retirosError) {
      console.error("Error obteniendo retiros facturados:", retirosError);

      return NextResponse.json(
        { error: "No se pudieron obtener tus facturas y liquidaciones" },
        { status: 500 }
      );
    }

    if (!retiros?.length) {
      return NextResponse.json(
        {
          ok: true,
          invoices: [],
          liquidaciones: [],
        },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const retiroIds = retiros.map((retiro) => retiro.id);
    const retiroMap = new Map(
      retiros.map((retiro) => [retiro.id, retiro])
    );

    const { data: applications, error: applicationsError } = await supabase
      .from("retiro_aplicaciones")
      .select("retiro_id, balance_movimiento_id")
      .in("retiro_id", retiroIds);

    if (applicationsError) {
      console.error(
        "Error obteniendo aplicaciones de retiros:",
        applicationsError
      );

      return NextResponse.json(
        { error: "No se pudo validar el desglose de tus retiros" },
        { status: 500 }
      );
    }

    const movementIds = [
      ...new Set(
        (applications || []).map((application) =>
          Number(application.balance_movimiento_id)
        )
      ),
    ];

    let movements: Array<{
      id: number;
      modelo_financiero_version: number | null;
      status: string | null;
    }> = [];

    if (movementIds.length > 0) {
      const { data, error: movementsError } = await supabase
        .from("balance_movimientos")
        .select("id, modelo_financiero_version, status")
        .in("id", movementIds);

      if (movementsError) {
        console.error(
          "Error obteniendo versiones de movimientos:",
          movementsError
        );

        return NextResponse.json(
          { error: "No se pudo validar el desglose de tus retiros" },
          { status: 500 }
        );
      }

      movements = (data || []) as typeof movements;
    }

    const movementMap = new Map(
      movements.map((movement) => [
        Number(movement.id),
        movement,
      ])
    );

    const applicationsByRetiro = new Map<string, number[]>();

    for (const application of applications || []) {
      const retiroId = String(application.retiro_id);
      const ids = applicationsByRetiro.get(retiroId) || [];

      ids.push(Number(application.balance_movimiento_id));
      applicationsByRetiro.set(retiroId, ids);
    }

    const liquidaciones = retiros
      .filter((retiro) => {
        const ids = applicationsByRetiro.get(retiro.id);

        if (!ids?.length || new Set(ids).size !== ids.length) {
          return false;
        }

        return ids.every((id) => {
          const movement = movementMap.get(id);

          return (
            Number(movement?.modelo_financiero_version) === 2 &&
            movement?.status === "paid"
          );
        });
      })
      .map((retiro) => ({
        retiro_id: retiro.id,
        monto: Number(retiro.monto),
        created_at: retiro.created_at,
        referencia_pago: retiro.referencia_pago,
      }));

    const { data: invoices, error: invoicesError } = await supabase
      .from("invoices")
      .select(
        "id, retiro_id, estado, uuid_fiscal, folio, subtotal, impuestos, total, fecha_emision, pdf_path"
      )
      .eq("tipo_emisor", "dropit")
      .in("retiro_id", retiroIds)
      .order("fecha_emision", {
        ascending: false,
        nullsFirst: false,
      });

    if (invoicesError) {
      console.error("Error obteniendo facturas Dropit:", invoicesError);

      return NextResponse.json(
        { error: "No se pudieron obtener tus facturas y liquidaciones" },
        { status: 500 }
      );
    }

    const result = (invoices || []).map((invoice) => ({
      ...invoice,
      retiro: retiroMap.get(invoice.retiro_id) || null,
      pdf_disponible: Boolean(invoice.pdf_path),
    }));

    return NextResponse.json(
      {
        ok: true,
        invoices: result,
        liquidaciones,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    console.error("Error GET facturas Dropit:", error);

    return NextResponse.json(
      { error: "Error interno" },
      { status: 500 }
    );
  }
}