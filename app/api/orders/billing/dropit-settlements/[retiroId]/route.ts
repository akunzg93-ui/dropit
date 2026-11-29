import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getBillingUser } from "@/lib/billing/auth";
import { generateEstablishmentSettlementStatement } from "@/lib/billing/generateEstablishmentSettlementStatement";

function getAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}

export async function GET(
  req: Request,
  context: {
    params: Promise<{
      retiroId: string;
    }>;
  }
) {
  try {
    const user = await getBillingUser(req);
    const { retiroId } = await context.params;

    if (!retiroId) {
      return NextResponse.json(
        { error: "Retiro requerido" },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    const { data: retiro, error: retiroError } = await supabase
      .from("retiros")
      .select("id")
      .eq("id", retiroId)
      .eq("user_id", user.id)
      .eq("status", "paid")
      .maybeSingle();

    if (retiroError) {
      console.error(
        "Error verificando retiro para liquidación:",
        retiroError
      );

      return NextResponse.json(
        { error: "No se pudo verificar el retiro" },
        { status: 500 }
      );
    }

    if (!retiro) {
      return NextResponse.json(
        { error: "Retiro no encontrado" },
        { status: 404 }
      );
    }

    const pdfPath =
      `retiros/${retiroId}/liquidacion/estado-liquidacion.pdf`;

    let { data: file, error: downloadError } =
      await supabase.storage
        .from("billing-documents")
        .download(pdfPath);

    if (downloadError || !file) {
      await generateEstablishmentSettlementStatement({
        retiroId,
      });

      const result = await supabase.storage
        .from("billing-documents")
        .download(pdfPath);

      file = result.data;
      downloadError = result.error;
    }

    if (downloadError || !file) {
      console.error(
        "Error descargando estado de liquidación:",
        downloadError
      );

      return NextResponse.json(
        { error: "No se pudo descargar el estado de liquidación" },
        { status: 500 }
      );
    }

    const buffer = await file.arrayBuffer();

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition":
          `attachment; filename="estado-liquidacion-${retiroId.slice(0, 8)}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "UNAUTHORIZED"
    ) {
      return NextResponse.json(
        { error: "No autorizado" },
        { status: 401 }
      );
    }

    console.error(
      "Error generando o descargando liquidación:",
      error
    );

    return NextResponse.json(
      { error: "No se pudo generar el estado de liquidación" },
      { status: 500 }
    );
  }
}