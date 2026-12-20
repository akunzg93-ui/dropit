import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");

  // Validar tipos de token permitidos
  if (type !== "email" && type !== "recovery") {
    return NextResponse.redirect(
      `${url.origin}/login?error=invalid_type`
    );
  }

  // Determinar pantalla de error según el flujo
  const errorPath =
    type === "recovery" ? "/reset-password" : "/verificar";

  // Validar existencia del token
  if (!tokenHash) {
    return NextResponse.redirect(
      `${url.origin}${errorPath}?error=missing_token`
    );
  }

  const cookieStore = await cookies();

  const redirectTo =
    type === "recovery"
      ? `${url.origin}/update-password`
      : `${url.origin}/post-login`;

  const response = NextResponse.redirect(redirectTo);

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set(name: string, value: string, options: any) {
          response.cookies.set(name, value, options);
        },
        remove(name: string, options: any) {
          response.cookies.set(name, "", options);
        },
      },
    }
  );

  const { error } = await supabase.auth.verifyOtp({
    token_hash: tokenHash,
    type,
  });

  if (error) {
    console.error("[Auth Confirm] Error:", error.code ?? "unknown");

    return NextResponse.redirect(
      `${url.origin}${errorPath}?error=invalid_token`
    );
  }

  return response;
}