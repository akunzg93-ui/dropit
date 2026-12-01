"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { Lock, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function UpdatePasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    if (loading || mensaje) return;

    setMensaje("");
    setError("");

    if (!password || !confirmPassword) {
      setError("Escribe y confirma tu nueva contraseña.");
      return;
    }

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setLoading(true);

    try {
      const result = await supabase.auth.updateUser({ password });

      if (result.error) {
        console.error("Error actualizando contraseña:", result.error);

        const msg = result.error.message?.toLowerCase() || "";

        if (
          msg.includes("same") ||
          msg.includes("different") ||
          msg.includes("new password")
        ) {
          setError("La nueva contraseña no puede ser igual a la anterior.");
          return;
        }

        setError("No se pudo actualizar la contraseña. Intenta con una contraseña diferente.");
        return;
      }

      setMensaje("Contraseña actualizada correctamente.");

      setTimeout(async () => {
        await supabase.auth.signOut();
        router.push("/login");
      }, 1200);
    } catch (err: any) {
      console.error("Error inesperado:", err);

      setError("Ocurrió un error al actualizar la contraseña.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] flex items-center justify-center px-3 py-4 md:px-6 md:py-16 bg-slate-50">
      <div className="w-full min-w-0 max-w-md bg-white border border-slate-200 shadow-sm md:shadow-xl rounded-2xl md:rounded-3xl p-4 md:p-8">
        <div className="flex justify-center mb-3 md:mb-6">
          <img
            src="/brand/logo-dropit.png"
            alt="Dropit"
            className="w-16 md:w-24 h-auto object-contain drop-shadow-sm"
          />
        </div>

        <div className="text-center mb-5 md:mb-8">
          <div className="inline-flex items-center gap-1.5 text-[10px] md:text-xs font-semibold px-3 md:px-4 py-1.5 rounded-full bg-blue-50 text-[#2563eb] border border-blue-100 uppercase tracking-wide mb-3 md:mb-4">
            <ShieldCheck size={14} />
            Seguridad Dropit
          </div>

          <h1 className="text-2xl md:text-3xl font-black leading-tight tracking-tight text-[#1e3a8a]">
            Crear nueva contraseña
          </h1>

          <p className="mt-2 md:mt-3 text-sm leading-relaxed text-slate-600">
            Escribe una nueva contraseña para recuperar el acceso a tu cuenta.
          </p>
        </div>

        <form onSubmit={handleUpdatePassword} className="space-y-3 md:space-y-5">
          <div className="relative min-w-0 group">
            <Lock
              className="pointer-events-none absolute left-3 md:left-4 top-1/2 -translate-y-1/2 z-10 text-slate-400 group-focus-within:text-[#2563eb] transition"
              size={18}
            />

            <Input
              type={showPassword ? "text" : "password"}
              placeholder="Nueva contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              className="h-11 md:h-12 w-full min-w-0 rounded-xl bg-white border-slate-300 pl-10 md:pl-11 pr-12 text-base md:text-sm"
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
              className="absolute right-0 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:text-[#2563eb] transition disabled:opacity-50"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="relative min-w-0 group">
            <Lock
              className="pointer-events-none absolute left-3 md:left-4 top-1/2 -translate-y-1/2 z-10 text-slate-400 group-focus-within:text-[#2563eb] transition"
              size={18}
            />

            <Input
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Confirmar contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={loading}
              className="h-11 md:h-12 w-full min-w-0 rounded-xl bg-white border-slate-300 pl-10 md:pl-11 pr-12 text-base md:text-sm"
            />

            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              disabled={loading}
              className="absolute right-0 top-1/2 -translate-y-1/2 flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:text-[#2563eb] transition disabled:opacity-50"
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 md:px-4 py-3 break-words text-sm leading-relaxed text-red-700 text-center">
              {error}
            </div>
          )}

          {mensaje && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 md:px-4 py-3 break-words text-sm leading-relaxed text-emerald-700 text-center">
              {mensaje}
            </div>
          )}

          <Button
            type="submit"
            disabled={loading || Boolean(mensaje)}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-sm md:text-base text-white font-bold shadow-sm md:shadow-md hover:shadow-lg active:scale-[0.99] transition-all duration-200 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin mr-2" size={18} />
                Guardando...
              </>
            ) : (
              "Actualizar contraseña"
            )}
          </Button>
        </form>

        <button
          type="button"
          onClick={() => router.push("/login")}
          disabled={loading}
          className="w-full mt-3 md:mt-6 min-h-[44px] text-sm font-medium text-[#2563eb] hover:underline transition disabled:opacity-50"
        >
          Volver al inicio de sesión
        </button>
      </div>
    </main>
  );
}