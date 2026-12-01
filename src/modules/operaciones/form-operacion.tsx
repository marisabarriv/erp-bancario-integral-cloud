"use client";
// UC-010 · formulario de depósito, retiro y transferencia con el resultado del flujo de 4 pasos.
import { useActionState, useState } from "react";
import { operarAccion } from "@/adapters/in/acciones/operaciones";
import { formatoCOP, ETIQUETA_CANAL } from "@/adapters/presenters/formato";
import { CANALES, type Canal } from "@/domain/entities";
import { esOperacionAML } from "@/domain/rules/operaciones";
import { BotonEnviar } from "@/components/formulario";
import { Aviso, cx } from "@/components/ui";
import { FlujoOperacion } from "./flujo-operacion";

interface OpcionCuenta {
  numero: string;
  etiqueta: string;
}

export function FormOperacion({
  cuentas,
  canalPorDefecto,
  canalesActivos,
}: {
  cuentas: OpcionCuenta[];
  canalPorDefecto: Canal;
  canalesActivos: Record<string, boolean>;
}) {
  const [estado, accion] = useActionState(operarAccion, null);
  const [tipo, setTipo] = useState<"deposito" | "retiro" | "transferencia">("deposito");
  const [monto, setMonto] = useState("");
  const nivelAml = esOperacionAML(Number(monto) || 0);

  return (
    <div className="space-y-6">
      <form action={accion} className="space-y-4">
        <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
          {(["deposito", "retiro", "transferencia"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTipo(t)}
              className={cx("flex-1 rounded-md px-3 py-1.5 text-sm font-medium", tipo === t ? "bg-white shadow-sm" : "text-slate-600")}
            >
              {t === "deposito" ? "Depósito" : t === "retiro" ? "Retiro" : "Transferencia"}
            </button>
          ))}
        </div>
        <input type="hidden" name="tipo" value={tipo} />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="etiqueta">{tipo === "transferencia" ? "Cuenta origen" : "Cuenta"}</span>
            <input name="cuenta" list="lista-cuentas" required className="campo" placeholder="Número de cuenta" autoComplete="off" />
          </label>
          {tipo === "transferencia" && (
            <label className="block">
              <span className="etiqueta">Cuenta destino</span>
              <input name="destino" list="lista-cuentas" required className="campo" placeholder="Número de cuenta destino" autoComplete="off" />
            </label>
          )}
          <label className="block">
            <span className="etiqueta">Monto (COP)</span>
            <input
              name="monto"
              type="number"
              min="1"
              step="0.01"
              required
              className="campo"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="2000000"
            />
            {Number(monto) > 0 && <span className="mt-1 block text-xs text-slate-500">{formatoCOP(Number(monto))}</span>}
          </label>
          <label className="block">
            <span className="etiqueta">Canal</span>
            <select name="canal" defaultValue={canalPorDefecto} className="campo">
              {CANALES.map((c) => (
                <option key={c} value={c}>
                  {ETIQUETA_CANAL[c]}
                  {canalesActivos[c] === false ? " (inactivo)" : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        <datalist id="lista-cuentas">
          {cuentas.map((c) => (
            <option key={c.numero} value={c.numero}>
              {c.etiqueta}
            </option>
          ))}
        </datalist>

        {nivelAml && (
          <Aviso tono={nivelAml === "alto" ? "rojo" : "ambar"}>
            {nivelAml === "alto"
              ? "Regla RN-05: un monto ≥ 100.000.000 genera una alerta AML de nivel alto y la operación queda retenida."
              : "Regla RN-05: un monto ≥ 10.000.000 genera una alerta AML (no bloquea la operación)."}
          </Aviso>
        )}

        <BotonEnviar>Ejecutar operación</BotonEnviar>
        {estado?.error && (
          <p key={estado.marca} role="alert" className="aparecer rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {estado.error}
          </p>
        )}
      </form>

      {estado?.ok && estado.datos && (
        <div key={estado.marca} className="aparecer space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold text-slate-800">
              Resultado: {estado.datos.estado === "contabilizada" ? "registrada, validada, contabilizada y auditada" : "rechazada y auditada"}
            </p>
            {estado.datos.transaccion_id && <code className="text-xs text-slate-500">trx {estado.datos.transaccion_id.slice(0, 8)}</code>}
          </div>
          <FlujoOperacion estado={estado.datos.estado} motivo={estado.datos.motivo} marca={estado.marca} />
          {estado.datos.estado === "contabilizada" && estado.datos.saldo !== undefined && (
            <p className="text-sm text-slate-600">
              Saldo resultante de la cuenta{tipo === "transferencia" ? " origen" : ""}: <strong>{formatoCOP(estado.datos.saldo)}</strong>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
