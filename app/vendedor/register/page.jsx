"use client";

import { useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabaseClient";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BriefcaseBusiness,
  Globe,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

export default function RegisterVendedor() {
  const router = useRouter();

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [socialUrl, setSocialUrl] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [loading, setLoading] = useState(false);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  function completarDominioCorreo(dominio) {
    const correoLimpio = email.trim();

    if (!correoLimpio) {
      setEmail(dominio.replace("@", ""));
      return;
    }

    const usuario = correoLimpio.includes("@")
      ? correoLimpio.split("@")[0]
      : correoLimpio;

    setEmail(`${usuario}${dominio}`);
  }

  async function handleRegister() {
    setMensaje("");

    if (!nombre.trim() || !email.trim() || !password || !confirm) {
      setMensaje("Completa todos los campos obligatorios.");
      return;
    }

    if (password !== confirm) {
      setMensaje("Las contraseñas no coinciden.");
      return;
    }

    if (!aceptaTerminos) {
      setMensaje("Debes aceptar los Términos y el Aviso de Privacidad.");
      return;
    }

    setLoading(true);

    await supabase.auth.signOut();

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          role: "vendor",
          nombre_responsable: nombre.trim(),
          social_url: socialUrl.trim() || null,
          acepta_terminos: true,
          terminos_version: "2026-09",
          privacidad_version: "2026-09",
        },
      },
    });

    if (error) {
      setMensaje("Hubo un error al registrarte: " + error.message);
      setLoading(false);
      return;
    }

    await supabase.auth.signOut();

    try {
      await fetch("/api/orders/auth/send-verification", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.trim() }),
      });
    } catch (err) {
      console.error("Error enviando correo:", err);
    }

    setLoading(false);
    router.push("/verificar");
  }

  return (
    <main className="min-h-[100dvh] bg-slate-50 px-3 py-4 md:px-6 md:py-12 overflow-y-auto">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-4 md:mb-10 text-center">
          <div className="mx-auto mb-3 md:mb-5 flex h-12 w-12 md:h-16 md:w-16 items-center justify-center rounded-2xl md:rounded-3xl bg-white shadow-sm ring-1 ring-slate-200">
            <img
              src="/brand/logo-dropit.png"
              alt="Dropit"
              className="h-9 w-9 md:h-12 md:w-12 object-contain"
            />
          </div>

          <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.35em] text-slate-400">
            Registro Dropit
          </p>

          <h1 className="mt-2 md:mt-3 text-2xl md:text-4xl font-black tracking-tight text-[#1e3a8a]">
            Crea tu cuenta
          </h1>

          <p className="mx-auto mt-2 md:mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
            Comienza a enviar paquetes, gestionar pedidos y hacer crecer tu
            negocio.
          </p>
        </div>

        <div className="min-w-0 rounded-2xl md:rounded-[1.75rem] border border-slate-200 bg-white p-4 md:p-8 shadow-sm">
          <div className="mb-4 md:mb-5 flex items-center gap-2 text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-slate-400">
            <BriefcaseBusiness size={16} className="text-[#2563eb]" />
            Modo emprendedor
          </div>

          <div className="grid gap-3 md:gap-4">
            <Field icon={<UserRound size={18} />} label="Nombre completo">
              <Input
                id="vendor-name"
                name="name"
                type="text"
                autoComplete="name"
                className="h-11 md:h-12 w-full min-w-0 rounded-xl border-slate-200 bg-slate-50 pl-10 md:pl-11 text-base md:text-sm text-slate-800 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-0"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. María López"
              />
            </Field>

            <Field icon={<Mail size={18} />} label="Correo electrónico">
              <Input
                id="vendor-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                className="h-12 rounded-xl border-slate-200 bg-slate-50 pl-11 text-slate-800 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-0"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
              />

              <div className="mt-2 md:mt-3 flex flex-wrap gap-1.5 md:gap-2">
                {["@Gmail.com", "@hotmail.com", "@outlook.com"].map(
                  (dominio) => (
                    <button
                      key={dominio}
                      type="button"
                      onClick={() => completarDominioCorreo(dominio)}
                      className="inline-flex min-h-[36px] items-center justify-center rounded-full border border-blue-100 bg-blue-50 px-2.5 md:px-3 py-1.5 text-xs font-semibold text-[#2563eb] transition hover:bg-blue-100"
                    >
                      {dominio}
                    </button>
                  )
                )}
              </div>
            </Field>

            <Field
              icon={<Globe size={18} />}
              label={
                <>
                  Red social / sitio web{" "}
                  <span className="font-normal text-slate-400">
                    (opcional)
                  </span>
                </>
              }
            >
              <Input
                id="vendor-social-url"
                name="url"
                type="url"
                inputMode="url"
                autoComplete="url"
                className="h-12 rounded-xl border-slate-200 bg-slate-50 pl-11 text-slate-800 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-0"
                value={socialUrl}
                onChange={(e) => setSocialUrl(e.target.value)}
                placeholder="https://instagram.com/tu_tienda"
              />
            </Field>

            <div className="min-w-0 grid gap-3 md:gap-4 lg:grid-cols-2">
              <Field icon={<Lock size={18} />} label="Contraseña">
                <Input
                  id="vendor-password"
                  name="new-password"
                  type="password"
                  autoComplete="new-password"
                  className="h-12 rounded-xl border-slate-200 bg-slate-50 pl-11 text-slate-800 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-0"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </Field>

              <Field icon={<Lock size={18} />} label="Confirmar contraseña">
                <Input
                  id="vendor-confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  className="h-12 rounded-xl border-slate-200 bg-slate-50 pl-11 text-slate-800 placeholder:text-slate-400 focus-visible:ring-2 focus-visible:ring-[#2563eb] focus-visible:ring-offset-0"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Repite tu contraseña"
                />
              </Field>
            </div>

            {mensaje && (
              <div className="min-w-0 break-words rounded-xl border border-red-200 bg-red-50 p-3 text-xs md:text-sm text-red-600">
                {mensaje}
              </div>
            )}

            <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs md:text-sm text-slate-600">
              <input
                id="vendor-terms"
                name="terms"
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => setAceptaTerminos(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer accent-blue-600"
              />

              <label htmlFor="vendor-terms" className="leading-relaxed">
                Acepto los{" "}
                <Link
                  href="/terminos"
                  className="font-semibold text-[#2563eb] hover:underline"
                  target="_blank"
                >
                  Términos
                </Link>{" "}
                y el{" "}
                <Link
                  href="/privacidad"
                  className="font-semibold text-[#2563eb] hover:underline"
                  target="_blank"
                >
                  Aviso de Privacidad
                </Link>
              </label>
            </div>

            <Button
              disabled={loading}
              onClick={handleRegister}
              className="h-12 w-full rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-base font-bold text-white shadow-lg transition-all duration-200 hover:shadow-xl active:scale-[0.99] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 animate-spin" size={18} />
                  Creando cuenta...
                </>
              ) : (
                <>
                  Crear cuenta
                  <ArrowRight className="ml-2" size={18} />
                </>
              )}
            </Button>

            <p className="text-center text-xs md:text-sm text-slate-600">
              ¿Ya tienes cuenta?{" "}
              <button
                type="button"
                onClick={() => router.push("/vendedor/login")}
                className="inline-flex min-h-[44px] items-center font-bold text-[#2563eb] hover:underline"
              >
                Inicia sesión
              </button>
            </p>

          </div>
        </div>

        <div className="mt-4 md:mt-5 flex items-center justify-center gap-2 text-[10px] md:text-xs text-slate-500">
          <ShieldCheck size={14} className="text-[#2563eb]" />
          Registro seguro y protegido por Dropit
        </div>
      </div>
    </main>
  );
}

function Field({ icon, label, children }) {
  return (
    <div className="min-w-0">
      <label className="mb-1.5 md:mb-2 block text-xs md:text-sm font-semibold text-slate-700">
        {label}
      </label>

      <div className="relative group min-w-0">
        <div className="pointer-events-none absolute left-3 md:left-4 top-[13px] md:top-3.5 z-10 text-slate-400 transition group-focus-within:text-[#2563eb]">
          {icon}
        </div>

        {children}
      </div>
    </div>
  );
}