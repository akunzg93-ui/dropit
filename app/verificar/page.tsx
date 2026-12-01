"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { MailCheck, ShieldCheck, Clock3 } from "lucide-react";

export default function VerificarCorreo() {
  const router = useRouter();

  return (
    <div className="min-h-[100dvh] bg-slate-50 flex items-center justify-center px-3 py-4 md:px-6 md:py-12">
      <div className="w-full min-w-0 max-w-lg">

        <div className="min-w-0 bg-white rounded-2xl md:rounded-3xl shadow-sm md:shadow-xl border border-slate-200 p-4 md:p-10 text-center">

          {/* Icono */}

          <div className="flex justify-center mb-3 md:mb-6">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center">
              <MailCheck className="w-8 h-8 md:w-10 md:h-10 text-[#2563eb]" />
            </div>
          </div>

          {/* Título */}

          <p className="mb-2 text-[10px] md:text-xs font-bold uppercase tracking-[0.24em] text-slate-400">
            Activación de cuenta
          </p>

          <h1 className="text-2xl md:text-3xl font-black leading-tight tracking-tight text-[#1e3a8a]">
            ¡Revisa tu correo!
          </h1>

          {/* Descripción */}

          <p className="mt-3 mb-4 md:mb-8 text-sm md:text-base text-slate-600 leading-relaxed">
            Te enviamos un enlace para activar tu cuenta de{" "}
            <span className="font-semibold text-[#2563eb]">
              Dropit
            </span>.
            <br />
            Una vez confirmado podrás comenzar a crear pedidos y gestionar tus entregas.
          </p>

          {/* Caja informativa */}

          <div className="bg-slate-50 border border-slate-200 rounded-xl md:rounded-2xl p-3 md:p-5 text-left mb-4 md:mb-8">

            <h3 className="font-bold text-sm md:text-base text-[#1e3a8a] mb-3 md:mb-4">
              ¿No encuentras el correo?
            </h3>

            <div className="space-y-3 text-xs md:text-sm leading-relaxed text-slate-600">

              <div className="flex items-center gap-2.5 md:gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563eb]">
                  <ShieldCheck size={16} />
                </span>

                <span className="min-w-0">
                  Revisa tu carpeta de Spam o Correo no deseado.
                </span>
              </div>

              <div className="flex items-center gap-2.5 md:gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563eb]">
                  <MailCheck size={16} />
                </span>

                <span className="min-w-0">
                  Revisa la pestaña de Promociones.
                </span>
              </div>

              <div className="flex items-center gap-2.5 md:gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-[#2563eb]">
                  <Clock3 size={16} />
                </span>

                <span className="min-w-0">
                  Espera unos minutos y actualiza tu bandeja.
                </span>
              </div>

            </div>
          </div>

          {/* Acción principal */}

          <Button
            onClick={() => router.push("/login")}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-sm md:text-base text-white font-bold shadow-sm md:shadow-md transition hover:shadow-lg active:scale-[0.99]"
          >
            Ya confirmé mi correo
          </Button>

          <button
            type="button"
            onClick={() => router.push("/")}
            className="mt-2 md:mt-4 w-full min-h-[44px] text-sm font-medium text-slate-500 hover:text-[#2563eb] transition"
          >
            Volver al inicio
          </button>

        </div>
      </div>
    </div>
  );
}