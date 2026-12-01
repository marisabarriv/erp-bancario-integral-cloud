"use client";
// UC-006 · Solicitar crédito con simulador de cuota francesa en vivo (regla RN-03 de la Capa 1).
import { useActionState, useMemo, useState } from "react";
import { solicitarCreditoAccion } from "@/adapters/in/acciones/colocacion";
import { ETIQUETA_CREDITO, formatoCOP, formatoPorcentaje } from "@/adapters/presenters/formato";
import { TIPOS_CREDITO, type TipoCredito } from "@/domain/entities";
import {
  calcularCuotaFrances,
  PLAZO_MAXIMO_MESES,
  PLAZO_MINIMO_MESES,
  requiereComite,
  TASA_MENSUAL_POR_LINEA,
  validarSolicitudCredito,
} from "@/domain/rules/credito";
import { BotonEnviar, MensajeAccion } from "@/components/formulario";
import { Aviso } from "@/components/ui";

interface CuentaOpcion {
  id: string;
  cliente_id: string;
  etiqueta: string;
}

export function SimuladorCredito({
  clientes,
  cuentas,
  esCliente,
}: {
  clientes: { id: string; nombre: string }[];
  cuentas: CuentaOpcion[];
  esCliente: boolean;
}) {
  const [estado, accion] = useActionState(solicitarCreditoAccion, null);
  const [tipo, setTipo] = useState<TipoCredito>("libre_inversion");
  const [monto, setMonto] = useState("10000000");
  const [plazo, setPlazo] = useState("24");
  const [cliente, setCliente] = useState(esCliente ? (cuentas[0]?.cliente_id ?? "") : "");

  const tasa = TASA_MENSUAL_POR_LINEA[tipo];
  const m = Number(monto) || 0;
  const n = Number(plazo) || 0;
  const cuota = calcularCuotaFrances(m, tasa, n);
  const errores = validarSolicitudCredito(m, n);
  const cuentasCliente = useMemo(() => cuentas.filter((c) => esCliente || c.cliente_id === cliente), [cuentas, cliente, esCliente]);

  return (
    <form action={accion} className="space-y-3">
      {!esCliente && (
        <label className="block">
          <span className="etiqueta">Cliente</span>
          <select name="cliente_id" required value={cliente} onChange={(e) => setCliente(e.target.value)} className="campo">
            <option value="">Selecciona…</option>
            {clientes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block">
          <span className="etiqueta">Línea</span>
          <select name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoCredito)} className="campo">
            {TIPOS_CREDITO.map((t) => (
              <option key={t} value={t}>
                {ETIQUETA_CREDITO[t]}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="etiqueta">Monto (COP)</span>
          <input name="monto" type="number" min="1" required value={monto} onChange={(e) => setMonto(e.target.value)} className="campo" />
        </label>
        <label className="block">
          <span className="etiqueta">
            Plazo ({PLAZO_MINIMO_MESES}–{PLAZO_MAXIMO_MESES} meses)
          </span>
          <input
            name="plazo"
            type="number"
            min={PLAZO_MINIMO_MESES}
            max={PLAZO_MAXIMO_MESES}
            required
            value={plazo}
            onChange={(e) => setPlazo(e.target.value)}
            className="campo"
          />
        </label>
      </div>
      <label className="block">
        <span className="etiqueta">Cuenta de desembolso</span>
        <select name="cuenta_id" required className="campo">
          {cuentasCliente.length === 0 && <option value="">El cliente no tiene cuentas</option>}
          {cuentasCliente.map((c) => (
            <option key={c.id} value={c.id}>
              {c.etiqueta}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-3 rounded-lg bg-capa-datos/60 p-3 sm:grid-cols-3">
        <div>
          <p className="text-xs text-slate-600">Tasa mensual ({ETIQUETA_CREDITO[tipo]})</p>
          <p className="font-semibold">{formatoPorcentaje(tasa, 1)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-600">Cuota mensual (sistema francés)</p>
          <p className="text-lg font-semibold tabular-nums">{errores.length ? "—" : formatoCOP(cuota)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-600">Total a pagar</p>
          <p className="font-semibold tabular-nums">{errores.length ? "—" : formatoCOP(cuota * n)}</p>
        </div>
        <p className="text-xs text-slate-500 sm:col-span-3">Regla RN-03 (Capa 1): cuota = P·i / (1 − (1+i)^−n)</p>
      </div>
      {errores.length > 0 && <Aviso tono="ambar">{errores.join(". ")}</Aviso>}
      {requiereComite(m) && <Aviso tono="azul">Monto mayor a 200.000.000: la aprobación la hace el gerente (comité).</Aviso>}
      <BotonEnviar>Solicitar crédito</BotonEnviar>
      <MensajeAccion estado={estado} />
    </form>
  );
}
