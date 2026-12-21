import { NextResponse } from "next/server";

const DEFAULT_ALLOWED_ORIGINS = [
  "https://dropitt.net",
  "https://www.dropitt.net",
  "https://app.dropitt.net",
  "http://localhost:3000",
];

function allowedOrigin(request: Request) {
  const origin = request.headers.get("origin") || "";
  const configured = (process.env.CHAT_ALLOWED_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  return DEFAULT_ALLOWED_ORIGINS.concat(configured).includes(origin) ? origin : null;
}

function corsHeaders(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(data: unknown, status: number, origin: string) {
  return NextResponse.json(data, { status, headers: corsHeaders(origin) });
}

function splitName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return {
    first: parts.shift() || "",
    last: parts.join(" "),
  };
}

function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, "").slice(0, 30);
}

export async function OPTIONS(request: Request) {
  const origin = allowedOrigin(request);
  if (!origin) return new NextResponse(null, { status: 403 });
  return new NextResponse(null, { status: 204, headers: corsHeaders(origin) });
}

export async function POST(request: Request) {
  const origin = allowedOrigin(request);
  if (!origin) {
    return NextResponse.json({ ok: false, error: "Origen no permitido." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
    const phone = typeof body.phone === "string" ? normalizePhone(body.phone) : "";
    const businessName = typeof body.businessName === "string" ? body.businessName.trim().slice(0, 120) : "";
    const profile = body.profile === "establishment" ? "establishment" : body.profile === "vendor" ? "vendor" : "general";
    const source = body.source === "app" ? "app" : "landing";
    const consent = body.consent === true;
    const honeypot = typeof body.website === "string" ? body.website.trim() : "";

    if (honeypot) return NextResponse.json({ ok: true });
    if (!name || !/^[^\s@]+@[^\s@]+\\.[^\s@]+$/.test(email) || phone.length < 8 || !consent) {
      return json({ ok: false, error: "Revisa tu nombre, correo, WhatsApp y autorización de contacto." }, 400, origin);
    }
    if (profile === "establishment" && !businessName) {
      return json({ ok: false, error: "Escribe el nombre de tu negocio." }, 400, origin);
    }

    const apiKey = process.env.WIX_API_KEY;
    const siteId = process.env.WIX_SITE_ID;
    if (!apiKey || !siteId) {
      return json({ ok: false, error: "La conexión del CRM aún no está configurada." }, 503, origin);
    }

    const wixHeaders = {
      Authorization: apiKey,
      "wix-site-id": siteId,
      "Content-Type": "application/json",
    };
    const { first, last } = splitName(name);
    const profileLabelKey =
      profile === "establishment"
        ? process.env.WIX_CHAT_ESTABLISHMENT_LABEL_KEY
        : profile === "vendor"
          ? process.env.WIX_CHAT_VENDOR_LABEL_KEY
          : process.env.WIX_CHAT_GENERAL_LABEL_KEY;
    const sourceLabelKey =
      source === "app"
        ? process.env.WIX_CHAT_APP_LABEL_KEY
        : process.env.WIX_CHAT_LANDING_LABEL_KEY;
    const labelKeys = [profileLabelKey, sourceLabelKey].filter(
      (value): value is string => Boolean(value)
    );

    const contactInfo: Record<string, unknown> = {
      name: { first, last },
      emails: { items: [{ tag: "MAIN", email, primary: true }] },
      phones: { items: [{ tag: "MOBILE", countryCode: "MX", phone, primary: true }] },
    };
    if (profile === "establishment") contactInfo.company = businessName;
    if (labelKeys.length) contactInfo.labelKeys = { items: labelKeys };

    const wixResponse = await fetch("https://www.wixapis.com/contacts/v4/contacts", {
      method: "POST",
      headers: wixHeaders,
      body: JSON.stringify({ info: contactInfo, allowDuplicates: false }),
      cache: "no-store",
    });

    if (wixResponse.status === 409) {
      let existingContactId = "";
      for (const filter of [
        { "primaryInfo.email": email },
        { "primaryInfo.phone": phone },
      ]) {
        const lookupResponse = await fetch("https://www.wixapis.com/contacts/v4/contacts/query", {
          method: "POST",
          headers: wixHeaders,
          body: JSON.stringify({ query: { filter, fieldsets: ["BASIC"] } }),
          cache: "no-store",
        });
        if (!lookupResponse.ok) continue;
        const lookupResult = await lookupResponse.json();
        existingContactId = lookupResult.contacts?.[0]?.id || "";
        if (existingContactId) break;
      }

      if (existingContactId && labelKeys.length) {
        const labelResponse = await fetch(
          `https://www.wixapis.com/contacts/v4/contacts/${existingContactId}/labels`,
          {
            method: "POST",
            headers: wixHeaders,
            body: JSON.stringify({ labelKeys }),
            cache: "no-store",
          }
        );
        if (!labelResponse.ok) {
          console.error("Wix CRM lead label failed", { status: labelResponse.status });
        }
      }

      return json({
        ok: true,
        alreadyExists: true,
        bookingUrl: profile === "establishment" ? process.env.WIX_BOOKINGS_URL || "" : "",
      }, 200, origin);
    }

    if (!wixResponse.ok) {
      console.error("Wix CRM lead create failed", { status: wixResponse.status });
      return json({ ok: false, error: "No pudimos guardar tus datos en este momento. Intenta de nuevo." }, 502, origin);
    }

    return json({
      ok: true,
      alreadyExists: false,
      bookingUrl: profile === "establishment" ? process.env.WIX_BOOKINGS_URL || "" : "",
    }, 200, origin);
  } catch {
    return json({ ok: false, error: "No pudimos procesar tu solicitud." }, 500, origin);
  }
}