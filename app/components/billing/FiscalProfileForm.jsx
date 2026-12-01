"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import {
  REGIMENES_FISCALES,
  USOS_CFDI,
} from "./billingConstants";

export default function FiscalProfileForm({
  nuevoPerfilFiscal,
  setNuevoPerfilFiscal,
  guardandoPerfilFiscal,
  crearPerfilFiscal,
  onVolver,
}) {
  return (
    <div className="min-w-0 space-y-3 md:space-y-4">
      <div>
        <p className="text-xs md:text-sm font-semibold text-slate-700">
          Nombre del perfil
        </p>

        <Input
          className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl text-base md:text-sm"
          placeholder="Ej. Empresa principal"
          value={nuevoPerfilFiscal.nombre_perfil}
          onChange={(event) =>
            setNuevoPerfilFiscal({
              ...nuevoPerfilFiscal,
              nombre_perfil: event.target.value,
            })
          }
        />
      </div>

      <div>
        <p className="text-xs md:text-sm font-semibold text-slate-700">
          RFC
        </p>

        <Input
          className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl uppercase text-base md:text-sm"
          placeholder="RFC"
          maxLength={13}
          value={nuevoPerfilFiscal.rfc}
          onChange={(event) =>
            setNuevoPerfilFiscal({
              ...nuevoPerfilFiscal,
              rfc: event.target.value
                .toUpperCase()
                .replace(/[^A-Z0-9Ñ&]/g, ""),
            })
          }
        />
      </div>

      <div>
        <p className="text-xs md:text-sm font-semibold text-slate-700">
          Nombre o razón social
        </p>

        <Input
          className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl text-base md:text-sm"
          placeholder="Razón social"
          value={nuevoPerfilFiscal.razon_social}
          onChange={(event) =>
            setNuevoPerfilFiscal({
              ...nuevoPerfilFiscal,
              razon_social: event.target.value,
            })
          }
        />
      </div>

      <div className="min-w-0 grid grid-cols-1 gap-3 md:gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs md:text-sm font-semibold text-slate-700">
            Código postal fiscal
          </p>

          <Input
            className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl text-base md:text-sm"
            placeholder="00000"
            maxLength={5}
            inputMode="numeric"
            value={nuevoPerfilFiscal.codigo_postal}
            onChange={(event) =>
              setNuevoPerfilFiscal({
                ...nuevoPerfilFiscal,
                codigo_postal: event.target.value.replace(/\D/g, ""),
              })
            }
          />
        </div>

        <div>
          <p className="text-xs md:text-sm font-semibold text-slate-700">
            Correo
          </p>

          <Input
            type="email"
            className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl text-base md:text-sm"
            placeholder="correo@empresa.com"
            value={nuevoPerfilFiscal.email}
            onChange={(event) =>
              setNuevoPerfilFiscal({
                ...nuevoPerfilFiscal,
                email: event.target.value,
              })
            }
          />
        </div>
      </div>

      <div>
        <p className="text-xs md:text-sm font-semibold text-slate-700">
          Régimen fiscal
        </p>

        <Select
          value={nuevoPerfilFiscal.regimen_fiscal}
          onValueChange={(value) =>
            setNuevoPerfilFiscal({
              ...nuevoPerfilFiscal,
              regimen_fiscal: value,
            })
          }
        >
          <SelectTrigger className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl text-base md:text-sm">
            <SelectValue placeholder="Selecciona un régimen fiscal" />
          </SelectTrigger>

          <SelectContent className="z-[130] max-w-[calc(100vw-2rem)]">
            {REGIMENES_FISCALES.map((regimen) => (
              <SelectItem
                key={regimen.value}
                value={regimen.value}
                className="min-h-[44px] md:min-h-0 whitespace-normal text-sm"
              >
                {regimen.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div>
        <p className="text-xs md:text-sm font-semibold text-slate-700">
          Uso del CFDI
        </p>

        <Select
          value={nuevoPerfilFiscal.uso_cfdi}
          onValueChange={(value) =>
            setNuevoPerfilFiscal({
              ...nuevoPerfilFiscal,
              uso_cfdi: value,
            })
          }
        >
          <SelectTrigger className="mt-1.5 md:mt-2 h-11 w-full min-w-0 rounded-xl text-base md:text-sm">
            <SelectValue placeholder="Selecciona el uso del CFDI" />
          </SelectTrigger>

          <SelectContent className="z-[130] max-w-[calc(100vw-2rem)]">
            {USOS_CFDI.map((uso) => (
              <SelectItem
                key={uso.value}
                value={uso.value}
                className="min-h-[44px] md:min-h-0 whitespace-normal text-sm"
              >
                {uso.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col-reverse gap-2 md:gap-3 border-t border-slate-100 pt-4 md:pt-5 sm:flex-row">
        <Button
          variant="outline"
          className="h-12 w-full sm:flex-1 rounded-xl text-sm font-semibold"
          onClick={onVolver}
        >
          Volver
        </Button>

        <Button
          disabled={guardandoPerfilFiscal}
          className="h-12 w-full sm:flex-1 rounded-xl bg-gradient-to-r from-[#2563eb] to-[#1e40af] text-sm font-semibold text-white"
          onClick={crearPerfilFiscal}
        >
          {guardandoPerfilFiscal
            ? "Guardando..."
            : "Guardar perfil"}
        </Button>
      </div>
    </div>
  );
}