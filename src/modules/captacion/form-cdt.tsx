"use client";
// UC-004 · Constituir CDT con simulación en vivo del interés (regla RN-06 de la Capa 1).
import { useActionState, useState } from "react";
import { constituirCdtAccion } from "@/adapters/in/acciones/captacion";
import { ETIQUETA_CANAL, formatoCOP, formatoFecha } from "@/adapters/presenters/formato";
import { CANALES } from "@/domain/entities";
import { calcularInteresCdt, calcularVencimiento, PLAZOS_CDT, TASA_EA_SUGERIDA, type PlazoCdt } from "@/domain/rules/cdt";
import { BotonEnviar, MensajeAccion } from "@/components/formulario";

export function FormCdt({ cuentas, canalPorDefecto }: { cuentas: { id: string; etiqueta: string }[]; canalPorDefecto: string }) {
  const [estado, accion] = useActionState(constituirCdtAccion, null);
  const [plazo, setPlazo] = useState<PlazoCdt>(180);
  const [tasa, setTasa] = useState(String(TASA_EA_SUGERIDA[180] * 100));
  const [monto, setMonto] = useState("1000000");
  const interes = calcularInteresCdt(Number(monto) || 0, (Number(tasa) || 0) / 100, plazo);

  return (
    <form action={accion} className="space-y-3">
      <label className="block">
        <span className="etiqueta">Cuenta de origen (se debita el monto)</span>
        <select name="cuenta_id" required className="campo">
          {cuentas.map((x) => (
            <option key={x.id} value={x.id}>
              {x.etiqueta}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="etiqueta">Monto (COP)</span>
          <input name="monto" type="number" min="1" required value={monto} onChange={(e) => setMonto(e.target.value)} className="campo" />
        </label>
        <label className="block">
          <span className="etiqueta">Plazo</span>
          <select
            name="plazo"
            value={plazo}
            onChange={(e) => {
              const p = Number(e.target.value) as PlazoCdt;
              setPlazo(p);
              setTasa(String(TASA_EA_SUGERIDA[p] * 100));
            }}
            className="campo"
          >
            {PLAZOS_CDT.map((p) => (
              <option key={p} value={p}>
                {p} días
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="etiqueta">Tasa efectiva anual (%)</span>
          <input name="tasa_ea" type="number" step="0.01" min="0.01" max="99" required value={tasa} onChange={(e) => setTasa(e.target.value)} className="campo" />
        </label>
        <label className="block">
          <span className="etiqueta">Canal</span>
          <select name="canal" defaultValue={canalPorDefecto} className="campo">
            {CANALES.map((c) => (
              <option key={c} value={c}>
                {ETIQUETA_CANAL[c]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="rounded-lg bg-capa-datos/60 p-3 text-sm">
        <p className="text-xs font-semibold text-slate-600">Simulación · regla RN-06 (Capa 1)</p>
        <p className="mt-1">
          Interés estimado: <strong>{formatoCOP(interes)}</strong> · vence el {formatoFecha(calcularVencimiento(new Date(), plazo))}
        </p>
        <p className="text-xs text-slate-500">interés = monto · ((1 + EA)^(días/360) − 1)</p>
      </div>
      <BotonEnviar>Constituir CDT</BotonEnviar>
      <MensajeAccion estado={estado} />
    </form>
  );
}
