"use client";

import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Copy, X } from "lucide-react";

type Step = {
  emoji: string;
  title: string;
  text: string;
};

type Action = {
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  variant?: "primary" | "outline" | "success";
};

export default function FlowGuideModal({
  title,
  subtitle,
  heroLabel = "Folio del pedido",
  heroValue,
  steps,
  tip,
  feedback,
  actions,
  onClose,
  onCopyHeroValue,
}: {
  title: string;
  subtitle: string;
  heroLabel?: string;
  heroValue?: string;
  steps: Step[];
  tip: string;
  feedback?: string;
  actions: Action[];
  onClose: () => void;
  onCopyHeroValue?: () => void;
}) {
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/55 backdrop-blur-sm px-3 py-4 md:px-4 md:py-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full min-w-0 max-w-5xl max-h-[88dvh] md:max-h-[92vh] overflow-y-auto overscroll-contain rounded-2xl md:rounded-[32px] border border-blue-100 bg-white shadow-2xl"
      >
        <button
          type="button"
          aria-label="Cerrar"
          onClick={onClose}
          className="absolute right-3 top-3 md:right-5 md:top-5 z-20 flex h-10 w-10 md:h-11 md:w-11 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
        >
          <X size={20} />
        </button>

        {/* Encabezado */}

        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-blue-500 p-4 md:p-10 text-white">
          <div
            className={`grid items-center gap-4 md:gap-6 ${heroValue ? "md:grid-cols-[1fr_1.1fr]" : "grid-cols-1"
              }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-3 md:gap-5 pr-10">
                <div className="flex h-12 w-12 md:h-24 md:w-24 shrink-0 items-center justify-center rounded-full border-2 md:border-4 border-white/40 bg-white/15 shadow-lg">
                  <CheckCircle2 className="h-7 w-7 md:h-14 md:w-14 text-white" />
                </div>

                <h2 className="min-w-0 break-words text-xl md:text-4xl font-extrabold leading-tight text-white">
                  {title}
                </h2>
              </div>

              <p className="mt-3 text-sm md:text-base leading-relaxed text-white/90">
                {subtitle}
              </p>
            </div>

            {/* Folio o valor destacado */}

            {heroValue && (
              <div className="min-w-0 rounded-xl md:rounded-3xl bg-white/95 border border-white/40 p-3 md:p-6 text-center text-blue-700 shadow-sm md:shadow-xl">
                <p className="text-[10px] md:text-sm uppercase tracking-wide font-bold">
                  {heroLabel}
                </p>

                <div className="mt-1.5 md:mt-2 flex min-w-0 items-center justify-center gap-2 md:gap-3">
                  <p className="min-w-0 break-all text-2xl md:text-5xl font-extrabold tracking-tight">
                    {heroValue}
                  </p>

                  {onCopyHeroValue && (
                    <button
                      type="button"
                      aria-label={`Copiar ${heroLabel}`}
                      onClick={onCopyHeroValue}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 border border-blue-100 text-blue-600 transition hover:bg-blue-100"
                    >
                      <Copy size={18} />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Contenido */}

        <div className="p-4 md:p-8 space-y-4 md:space-y-7">
          {feedback && (
            <div className="flex items-center justify-center gap-2 rounded-xl md:rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 md:px-4 md:py-3 text-xs md:text-sm font-semibold text-emerald-700">
              <CheckCircle2 size={18} className="shrink-0" />

              <span className="min-w-0 break-words">
                {feedback}
              </span>
            </div>
          )}

          {/* Siguientes pasos */}

          <div>
            <h3 className="text-lg md:text-2xl font-extrabold text-center text-[#1e3a8a]">
              ¿Qué sigue ahora?
            </h3>

            <div
              className={`mt-3 md:mt-7 grid gap-2 md:gap-5 ${steps.length === 3
                  ? "md:grid-cols-3"
                  : "md:grid-cols-4"
                }`}
            >
              {steps.map((step) => (
                <div
                  key={step.title}
                  className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3 text-left md:flex-col md:items-center md:gap-0 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:text-center"
                >
                  <div className="flex h-10 w-10 md:h-20 md:w-20 shrink-0 items-center justify-center rounded-xl md:rounded-full bg-blue-50 border border-blue-100 text-xl md:text-4xl shadow-sm">
                    {step.emoji}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="md:mt-3 break-words text-sm md:text-base font-bold text-[#1e3a8a]">
                      {step.title}
                    </p>

                    <p className="mt-1 md:mt-2 break-words text-xs md:text-sm leading-relaxed text-slate-600">
                      {step.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recomendación */}

          <div className="rounded-xl md:rounded-2xl bg-blue-50 border border-blue-100 px-3 py-3 md:px-5 md:py-4 text-left md:text-center text-xs md:text-sm leading-relaxed text-blue-800">
            💡 <span className="font-bold">Tip:</span> {tip}
          </div>

          {/* Acciones */}

          <div
            className={`grid gap-2 md:gap-3 ${actions.length === 1
                ? "grid-cols-1"
                : actions.length === 2
                  ? "md:grid-cols-2"
                  : actions.length === 3
                    ? "md:grid-cols-3"
                    : "md:grid-cols-4"
              }`}
          >
            {actions.map((action) => (
              <Button
                key={action.label}
                onClick={action.onClick}
                disabled={action.disabled}
                variant={
                  action.variant === "primary" ||
                    action.variant === "success"
                    ? "default"
                    : "outline"
                }
                className={`flex min-h-[48px] md:min-h-[56px] h-auto w-full min-w-0 items-center justify-center gap-2 whitespace-normal rounded-xl md:rounded-2xl px-3 py-3 text-sm md:text-base font-bold ${action.variant === "primary"
                    ? "bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-white shadow hover:shadow-lg"
                    : action.variant === "success"
                      ? "bg-green-600 hover:bg-green-700 text-white"
                      : "border-blue-100"
                  }`}
              >
                {action.icon}
                {action.label}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}