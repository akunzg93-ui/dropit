"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import { Mail, ArrowRight, Loader2 } from "lucide-react";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setMensaje("");

    if (!email) {
      setMensaje("Escribe tu correo.");
      return;
    }

    setCargando(true);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/confirm`,
    });

    setCargando(false);

    if (error) {
      console.error(error);
      setMensaje("No se pudo enviar el correo: " + error.message);
      return;
    }

    setMensaje("Te enviamos un correo para restablecer tu contraseña.");
  };

  return (
    <main className="min-h-[100dvh] flex items-center justify-center bg-slate-50 px-3 py-4 md:px-6 md:py-12">
      <div className="w-full min-w-0 max-w-md">

        <div className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-8 shadow-sm">

          {/* Encabezado */}

          <div className="mb-5 md:mb-7 text-center">
            <div className="mx-auto mb-3 md:mb-5 flex h-14 w-14 md:h-16 md:w-16 items-center justify-center rounded-2xl md:rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
              <img
                src="/brand/logo-dropit.png"
                alt="Dropit"
                className="h-10 w-10 md:h-12 md:w-12 object-contain"
              />
            </div>

            <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.3em] text-slate-400">
              Seguridad de tu cuenta
            </p>

            <h1 className="mt-2 md:mt-3 text-2xl md:text-3xl font-black leading-tight tracking-tight text-[#1e3a8a]">
              Recuperar contraseña
            </h1>

            <p className="mt-2 md:mt-3 text-sm leading-relaxed text-slate-600">
              Ingresa el correo asociado a tu cuenta Dropit y te enviaremos
              un enlace para restablecer tu contraseña.
            </p>
          </div>

          {/* Formulario */}

          <form
            className="space-y-3 md:space-y-4"
            onSubmit={handleReset}
          >
            <div className="min-w-0">
              <label
                htmlFor="reset-email"
                className="mb-1.5 md:mb-2 block text-xs md:text-sm font-semibold text-slate-700"
              >
                Correo electrónico
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  placeholder="correo@ejemplo.com"
                  className="h-11 md:h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white pl-10 pr-3 text-base md:text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={cargando}
              className="h-12 w-full rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-sm md:text-base font-bold text-white shadow-sm md:shadow-lg transition-all hover:shadow-xl disabled:opacity-60"
            >
              {cargando ? (
                <>
                  <Loader2 size={18} className="mr-2 animate-spin" />
                  Enviando...
                </>
              ) : (
                <>
                  Enviar enlace
                  <ArrowRight size={18} className="ml-2" />
                </>
              )}
            </Button>
          </form>

          {/* Mensaje de respuesta */}

          {mensaje && (
            <div
              role="status"
              className={`mt-4 rounded-xl border p-3 break-words text-sm leading-relaxed ${mensaje.startsWith("Te enviamos")
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-600"
                }`}
            >
              {mensaje}
            </div>
          )}

          {/* Información adicional */}

          <p className="mt-4 md:mt-5 text-center text-xs leading-relaxed text-slate-500">
            Si no encuentras el correo, revisa tu bandeja de correo no deseado.
          </p>

        </div>
      </div>
    </main>
  );
}