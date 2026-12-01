"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Clock } from "lucide-react";

type CountdownTimerProps = {
  startDate: string | null | undefined;
  hours?: number;
  title: string;
  description: string;
  expiredMessage: string;
};

type TiempoRestante = {
  total: number;
  dias: number;
  horas: number;
  minutos: number;
};

const TIEMPO_VACIO: TiempoRestante = {
  total: 0,
  dias: 0,
  horas: 0,
  minutos: 0,
};

function calcularTiempoRestante(fechaLimite: number): TiempoRestante {
  const diferencia = Math.max(0, fechaLimite - Date.now());

  return {
    total: diferencia,
    dias: Math.floor(diferencia / (1000 * 60 * 60 * 24)),
    horas: Math.floor((diferencia / (1000 * 60 * 60)) % 24),
    minutos: Math.floor((diferencia / (1000 * 60)) % 60),
  };
}

export default function CountdownTimer({
  startDate,
  hours = 48,
  title,
  description,
  expiredMessage,
}: CountdownTimerProps) {
  const fechaLimite = useMemo(() => {
    if (!startDate) return null;

    const fechaInicial = new Date(startDate).getTime();

    if (Number.isNaN(fechaInicial)) return null;

    return fechaInicial + hours * 60 * 60 * 1000;
  }, [startDate, hours]);

  const [tiempo, setTiempo] = useState<TiempoRestante>(() =>
    fechaLimite ? calcularTiempoRestante(fechaLimite) : TIEMPO_VACIO
  );

  useEffect(() => {
    if (!fechaLimite) {
      setTiempo(TIEMPO_VACIO);
      return;
    }

    const actualizarTiempo = () => {
      setTiempo(calcularTiempoRestante(fechaLimite));
    };

    actualizarTiempo();

    const intervalo = window.setInterval(actualizarTiempo, 1000);

    return () => window.clearInterval(intervalo);
  }, [fechaLimite]);

  if (!fechaLimite) return null;

  const vencido = tiempo.total <= 0;

  const mostrarDias = tiempo.dias > 0;

  return (
    <div className="mt-3 md:mt-5 min-w-0 rounded-xl md:rounded-3xl border border-blue-200 bg-blue-100/70 p-3 md:p-5">

      {/* Encabezado */}

      <div className="flex items-center gap-2.5 md:gap-3">
        <div className="flex h-9 w-9 md:h-11 md:w-11 shrink-0 items-center justify-center rounded-xl md:rounded-2xl bg-white text-[#2563eb] shadow-sm">
          {vencido ? (
            <AlertTriangle size={20} />
          ) : (
            <Clock size={20} />
          )}
        </div>

        <p className="min-w-0 break-words text-xs md:text-sm font-bold uppercase tracking-wide text-[#2563eb]">
          {title}
        </p>
      </div>

      {/* Tiempo restante */}

      <div
        className={`mt-3 md:mt-4 grid min-w-0 gap-2 md:gap-3 ${mostrarDias ? "grid-cols-3" : "grid-cols-2"
          }`}
      >
        {mostrarDias && (
          <TimeBox value={tiempo.dias} label="días" />
        )}

        <TimeBox value={tiempo.horas} label="horas" />

        <TimeBox value={tiempo.minutos} label="min" />
      </div>

      {/* Descripción */}

      <p className="mt-3 md:mt-4 break-words text-xs md:text-sm leading-relaxed text-slate-600">
        {vencido ? expiredMessage : description}
      </p>

      {vencido && (
        <div className="mt-3 rounded-lg md:rounded-xl border border-amber-200 bg-amber-50 p-2.5 md:p-3">
          <p className="text-xs font-semibold leading-relaxed text-amber-800">
            El sistema actualizará el estado del pedido automáticamente.
          </p>
        </div>
      )}
    </div>
  );
}

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-0 rounded-xl md:rounded-2xl border border-blue-100 bg-white px-2 py-2.5 md:px-3 md:py-3 text-center shadow-sm">

      <p className="text-2xl md:text-3xl font-black tabular-nums leading-none text-[#1e3a8a]">
        {String(value).padStart(2, "0")}
      </p>

      <p className="mt-1.5 text-[10px] md:text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

    </div>
  );
}