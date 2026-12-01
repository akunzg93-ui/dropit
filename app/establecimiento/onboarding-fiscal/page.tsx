"use client";

import {
  Suspense,
  useEffect,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ReceiptText,
  ShieldCheck,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import FlowGuideModal from "@/components/ui/FlowGuideModal";
import { supabase } from "@/lib/supabaseClient";

import FiscalProfileForm from "@/app/components/billing/FiscalProfileForm";
import FiscalProfileCard from "@/app/components/billing/FiscalProfileCard";

const PERFIL_INICIAL = {
  nombre_perfil: "",
  rfc: "",
  razon_social: "",
  codigo_postal: "",
  regimen_fiscal: "",
  uso_cfdi: "G03",
  email: "",
};

function OnboardingFiscalContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const establecimientoIdUrl =
    searchParams.get("establecimiento_id");

  const [establecimientos, setEstablecimientos] = useState([]);
  const [establecimientoId, setEstablecimientoId] = useState(
    establecimientoIdUrl || ""
  );
  const [cargandoEstablecimientos, setCargandoEstablecimientos] =
    useState(true);

  const establecimientoActual = establecimientos.find(
    (est) => String(est.id) === String(establecimientoId)
  );

  const [perfiles, setPerfiles] = useState([]);
  const [perfilSeleccionado, setPerfilSeleccionado] =
    useState(null);

  const [nuevoPerfilFiscal, setNuevoPerfilFiscal] =
    useState(PERFIL_INICIAL);

  const [modo, setModo] = useState("cargando");

  const [guardandoPerfil, setGuardandoPerfil] =
    useState(false);

  const [activando, setActivando] =
    useState(false);

  const [error, setError] = useState("");
  const [mostrarRegistroExitoso, setMostrarRegistroExitoso] =
    useState(false);

  // =====================================================
  // Auth headers
  // =====================================================

  async function getAuthHeaders() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      throw new Error("UNAUTHORIZED");
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.access_token}`,
    };
  }

  async function cargarEstablecimientos() {
    try {
      setCargandoEstablecimientos(true);
      setError("");

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        throw new Error("UNAUTHORIZED");
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError || profile?.role !== "establishment") {
        throw new Error("INVALID_ROLE");
      }

      const { data, error: establecimientosError } = await supabase
        .from("establecimientos")
        .select("id, nombre, fiscal_profile_id")
        .eq("usuario_id", user.id)
        .order("id", { ascending: true });

      if (establecimientosError) {
        throw establecimientosError;
      }

      const lista = data || [];
      setEstablecimientos(lista);

      if (lista.length === 0) {
        setEstablecimientoId("");
        setError("No tienes establecimientos registrados.");
        setModo("error");
        return;
      }

      if (establecimientoIdUrl) {
        const solicitado = lista.find(
          (est) => String(est.id) === String(establecimientoIdUrl)
        );

        if (!solicitado) {
          setEstablecimientoId("");
          setError("No tienes acceso a este establecimiento.");
          setModo("error");
          return;
        }

        setEstablecimientoId(String(solicitado.id));
        return;
      }

      if (lista.length === 1) {
        setEstablecimientoId(String(lista[0].id));
        return;
      }

      setEstablecimientoId("");
      setModo("seleccionar");
    } catch (err) {
      console.error("Error cargando establecimientos:", err);

      if (err instanceof Error && err.message === "UNAUTHORIZED") {
        router.replace("/establecimiento/login");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los establecimientos."
      );
      setModo("error");
    } finally {
      setCargandoEstablecimientos(false);
    }
  }

  // =====================================================
  // Validar establecimiento
  // =====================================================

  async function validarEstablecimiento() {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("UNAUTHORIZED");
    }

    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      throw new Error(
        "No se pudo validar el rol del usuario"
      );
    }

    if (profile?.role !== "establishment") {
      throw new Error(
        "INVALID_ROLE"
      );
    }

    const { data, error } = await supabase
      .from("establecimientos")
      .select("id")
      .eq("id", Number(establecimientoId))
      .eq("usuario_id", user.id)
      .maybeSingle();

    if (error) {
      console.error(
        "Error validando establecimiento:",
        error
      );

      throw new Error(
        "No se pudo validar el establecimiento"
      );
    }

    if (!data) {
      throw new Error(
        "ESTABLISHMENT_NOT_FOUND"
      );
    }

    return data;
  }

  // =====================================================
  // Cargar perfiles fiscales
  // =====================================================

  async function cargarPerfiles() {
    try {
      setError("");

      if (!establecimientoId) {
        setError(
          "No se encontró el establecimiento que deseas configurar."
        );
        setModo("error");
        return;
      }

      const headers =
        await getAuthHeaders();

      await validarEstablecimiento();

      const response = await fetch(
        "/api/orders/billing/fiscal-profiles",
        {
          method: "GET",
          headers,
          cache: "no-store",
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
          "No se pudieron cargar los perfiles fiscales"
        );
      }

      const profiles =
        data?.profiles || [];

      setPerfiles(profiles);

      if (profiles.length === 0) {
        setModo("crear");
        return;
      }

      // Identificar el establecimiento seleccionado
      const establecimiento = establecimientos.find(
        (est) => String(est.id) === String(establecimientoId)
      );

      // Buscar primero el perfil fiscal vinculado
      const perfilVinculado = profiles.find(
        (perfil) =>
          perfil.id === establecimiento?.fiscal_profile_id
      );

      // Si no tiene perfil vinculado, sugerir el predeterminado
      const perfilPredeterminado =
        profiles.find((perfil) => perfil.es_predeterminado) ||
        profiles[0];

      // Priorizar siempre el perfil realmente vinculado
      const perfilInicial =
        perfilVinculado || perfilPredeterminado;

      setPerfilSeleccionado(perfilInicial.id);

      setModo("lista");
    } catch (err) {
      console.error(
        "Error cargando perfiles fiscales:",
        err
      );

      if (
        err instanceof Error &&
        err.message === "UNAUTHORIZED"
      ) {
        router.replace(
          "/establecimiento/login"
        );
        return;
      }

      if (
        err instanceof Error &&
        err.message ===
        "ESTABLISHMENT_NOT_FOUND"
      ) {
        setError(
          "No tienes acceso a este establecimiento."
        );
        setModo("error");
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "No se pudieron cargar los datos fiscales"
      );

      setModo("error");
    }
  }

  useEffect(() => {
    cargarEstablecimientos();
  }, [establecimientoIdUrl]);

  useEffect(() => {
    if (cargandoEstablecimientos || !establecimientoId) return;

    setModo("cargando");
    cargarPerfiles();
  }, [establecimientoId, cargandoEstablecimientos]);
  // =====================================================
  // Crear perfil fiscal
  // =====================================================

  async function crearPerfilFiscal() {
    try {
      setError("");
      setGuardandoPerfil(true);

      const headers =
        await getAuthHeaders();

      const response = await fetch(
        "/api/orders/billing/fiscal-profiles",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            ...nuevoPerfilFiscal,
            es_predeterminado:
              perfiles.length === 0,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
          "No se pudo guardar el perfil fiscal"
        );
      }

      const perfilCreado =
        data.profile;

      setPerfiles((actuales) => [
        ...actuales,
        perfilCreado,
      ]);

      setPerfilSeleccionado(
        perfilCreado.id
      );

      setNuevoPerfilFiscal(
        PERFIL_INICIAL
      );

      setModo("lista");
    } catch (err) {
      console.error(
        "Error creando perfil fiscal:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo guardar el perfil fiscal"
      );
    } finally {
      setGuardandoPerfil(false);
    }
  }

  // =====================================================
  // Completar onboarding
  // =====================================================

  async function completarOnboarding() {
    if (!perfilSeleccionado) {
      setError(
        "Selecciona un perfil fiscal."
      );
      return;
    }

    try {
      setError("");
      setActivando(true);

      const headers =
        await getAuthHeaders();

      const response = await fetch(
        "/api/orders/establishments/complete-onboarding",
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            establecimiento_id:
              establecimientoId,

            fiscal_profile_id:
              perfilSeleccionado,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error ||
          "No se pudo completar la configuración"
        );
      }

      setMostrarRegistroExitoso(true);
    } catch (err) {
      console.error(
        "Error completando onboarding:",
        err
      );

      setError(
        err instanceof Error
          ? err.message
          : "No se pudo completar la configuración"
      );
    } finally {
      setActivando(false);
    }
  }

  // =====================================================
  // Loading
  // =====================================================

  if (modo === "cargando") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="text-center">
          <Loader2
            className="mx-auto animate-spin text-[#2563eb]"
            size={32}
          />

          <p className="mt-4 text-sm font-medium text-slate-600">
            Preparando tus datos fiscales...
          </p>
        </div>
      </main>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <main className="min-h-screen bg-slate-50 px-3 pt-4 pb-24 md:px-5 md:pt-12 md:pb-32">
      {mostrarRegistroExitoso && (
        <FlowGuideModal
          title="¡Establecimiento registrado!"
          subtitle="Guardamos correctamente la información de tu establecimiento."
          heroLabel="Estado"
          heroValue="Registro completado"
          steps={[
            {
              emoji: "🏪",
              title: "Conoce tu panel",
              text: "Desde ahí podrás administrar la operación de tu establecimiento.",
            },
            {
              emoji: "📦",
              title: "Revisa tus pedidos",
              text: "Consulta los pedidos asociados a tu establecimiento.",
            },
            {
              emoji: "📲",
              title: "Recibe y entrega",
              text: "Dropit te guiará durante la recepción y entrega de cada paquete.",
            },
          ]}
          tip="Tu panel será el punto principal para administrar la operación de tu establecimiento."
          actions={[
            {
              label: "Ir al panel",
              onClick: () => router.replace("/establecimiento/estado"),
              variant: "primary",
            },
          ]}
          onClose={() => router.replace("/establecimiento/estado")}
        />
      )}
      <div className="mx-auto w-full max-w-2xl">

        <div className="mb-4 md:mb-6 min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-8 shadow-sm">
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex h-11 w-11 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-xl md:rounded-2xl border border-blue-100 bg-blue-50 text-[#2563eb]">
              <ReceiptText size={22} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] md:text-xs font-bold uppercase tracking-[0.22em] text-blue-500">
                Configuración fiscal
              </p>

              <h1 className="mt-1 text-xl md:text-3xl font-black leading-tight tracking-tight text-[#1e3a8a]">
                Datos fiscales
              </h1>
            </div>
          </div>

          <p className="mt-3 md:mt-4 text-sm leading-relaxed text-slate-600">
            Puedes registrar ahora los datos fiscales de tu establecimiento
            o completar esta información más adelante.
          </p>
        </div>

        {establecimientos.length > 0 && (
          <div className="mb-4 md:mb-5 min-w-0 rounded-xl md:rounded-2xl border border-blue-100 bg-blue-50 p-3 md:p-4">
            <label className="mb-2 block text-xs md:text-sm font-semibold text-[#1e3a8a]">
              Establecimiento
            </label>

            {establecimientos.length === 1 ? (
              <p className="break-words text-sm md:text-base font-semibold text-slate-800">
                {establecimientos[0].nombre}
              </p>
            ) : (
              <select
                value={establecimientoId}
                onChange={(e) => {
                  setError("");
                  setEstablecimientoId(e.target.value);
                }}
                className="h-11 md:h-12 w-full min-w-0 rounded-xl border border-blue-200 bg-white px-3 md:px-4 text-base md:text-sm"
              >
                <option value="">Selecciona un establecimiento</option>

                {establecimientos.map((est) => (
                  <option key={est.id} value={String(est.id)}>
                    {est.nombre}
                  </option>
                ))}
              </select>
            )}

            {establecimientoActual && (
              <p className="mt-2 text-xs text-slate-600">
                {establecimientoActual.fiscal_profile_id
                  ? "Este establecimiento tiene un perfil fiscal vinculado."
                  : "Este establecimiento todavía no tiene un perfil fiscal vinculado."}
              </p>
            )}
          </div>
        )}

        <div className="min-w-0 rounded-2xl md:rounded-3xl border border-slate-200 bg-white p-4 md:p-7 shadow-sm">

          <div className="mb-4 md:mb-6 flex min-w-0 items-start gap-3 rounded-xl md:rounded-2xl border border-blue-100 bg-blue-50 p-3 md:p-4">
            <ShieldCheck
              size={20}
              className="mt-0.5 shrink-0 text-[#2563eb]"
            />

            <div className="min-w-0">
              <p className="text-sm md:text-base font-semibold text-[#1e3a8a]">
                Información fiscal
              </p>

              <p className="mt-1 text-xs md:text-sm leading-relaxed text-slate-600">
                Estos datos se utilizarán para la facturación y configuración
                fiscal relacionada con los servicios de tu establecimiento.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-3 md:mb-5 min-w-0 break-words rounded-xl border border-red-200 bg-red-50 p-3 text-xs md:text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          {modo === "error" || modo === "seleccionar" ? null : modo === "crear" ? (
            <>
              <FiscalProfileForm
                nuevoPerfilFiscal={
                  nuevoPerfilFiscal
                }
                setNuevoPerfilFiscal={
                  setNuevoPerfilFiscal
                }
                guardandoPerfilFiscal={
                  guardandoPerfil
                }
                crearPerfilFiscal={
                  crearPerfilFiscal
                }
                onVolver={() => {
                  if (perfiles.length > 0) {
                    setModo("lista");
                  } else {
                    router.back();
                  }
                }}
              />

              {perfiles.length === 0 && (
                <div className="mt-5 border-t border-slate-100 pt-5 text-center">
                  <button
                    type="button"
                    onClick={() => setMostrarRegistroExitoso(true)}
                    className="text-sm font-semibold text-slate-500 transition hover:text-[#1e3a8a]"
                  >
                    Omitir por ahora
                  </button>

                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    Podrás completar tus datos fiscales más adelante desde tu cuenta.
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <div>
                <p className="text-sm font-semibold text-slate-700">
                  Selecciona tus datos fiscales
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  Puedes utilizar un perfil existente o
                  registrar uno nuevo.
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {perfiles.map((perfil) => (
                  <FiscalProfileCard
                    key={perfil.id}
                    perfil={perfil}
                    seleccionado={
                      perfilSeleccionado ===
                      perfil.id
                    }
                    onSelect={() =>
                      setPerfilSeleccionado(
                        perfil.id
                      )
                    }
                  />
                ))}
              </div>

              <Button
                variant="outline"
                className="mt-4 h-11 w-full rounded-xl border-dashed border-blue-200 font-semibold text-[#2563eb]"
                onClick={() =>
                  setModo("crear")
                }
              >
                + Nuevo perfil fiscal
              </Button>

              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setMostrarRegistroExitoso(true)}
                  className="text-sm font-semibold text-slate-500 transition hover:text-[#1e3a8a]"
                >
                  Omitir por ahora
                </button>

                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Podrás completar tus datos fiscales más adelante desde tu cuenta.
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-6">
                <Button
                  disabled={
                    !perfilSeleccionado ||
                    activando
                  }
                  className="h-12 w-full rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] font-bold text-white"
                  onClick={
                    completarOnboarding
                  }
                >
                  {activando ? (
                    <>
                      <Loader2
                        size={18}
                        className="mr-2 animate-spin"
                      />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2
                        size={18}
                        className="mr-2"
                      />
                      Guardar datos fiscales
                    </>
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function OnboardingFiscalEstablecimiento() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 flex items-center justify-center">
          <div className="text-center">
            <Loader2
              className="mx-auto animate-spin text-[#2563eb]"
              size={32}
            />
            <p className="mt-4 text-sm font-medium text-slate-600">
              Preparando tus datos fiscales...
            </p>
          </div>
        </main>
      }
    >
      <OnboardingFiscalContent />
    </Suspense>
  );
}