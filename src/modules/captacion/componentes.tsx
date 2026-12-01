// Dominio 1 · Captación: cuentas de ahorro y corrientes (UC-002, UC-003, UC-005).
import Link from "next/link";
import type { Cuenta, Oficina } from "@/domain/entities";
import { abrirCuentaAccion } from "@/adapters/in/acciones/captacion";
import { formatoCOP, formatoFecha, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Aviso, Campo, Insignia, Vacio } from "@/components/ui";

export function FormAbrirCuenta({
  clientes,
  oficinas,
  kycAprobado = true,
  esCliente = false,
}: {
  clientes: { id: string; nombre: string }[];
  oficinas: Oficina[];
  kycAprobado?: boolean;
  esCliente?: boolean;
}) {
  if (!kycAprobado) return <Aviso tono="ambar">El cliente no tiene KYC aprobado: no se pueden abrir productos (RN-02).</Aviso>;
  return (
    <FormularioAccion accion={abrirCuentaAccion} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {!esCliente && (
          <Campo etiqueta="Cliente (KYC aprobado)" className="sm:col-span-2">
            <select name="cliente_id" required className="campo" defaultValue={clientes.length === 1 ? clientes[0].id : ""}>
              {clientes.length !== 1 && <option value="">Selecciona…</option>}
              {clientes.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nombre}
                </option>
              ))}
            </select>
          </Campo>
        )}
        <Campo etiqueta="Tipo de cuenta">
          <select name="tipo" className="campo">
            <option value="ahorro">Ahorro (UC-002)</option>
            <option value="corriente">Corriente (UC-003)</option>
          </select>
        </Campo>
        <Campo etiqueta="Oficina">
          <select name="oficina_id" className="campo">
            <option value="">Canal digital</option>
            {oficinas.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nombre} · {o.ciudad}
              </option>
            ))}
          </select>
        </Campo>
      </div>
      <BotonEnviar>Abrir cuenta</BotonEnviar>
    </FormularioAccion>
  );
}

export function TablaCuentas({ cuentas, conTitular }: { cuentas: Cuenta[]; conTitular: boolean }) {
  if (!cuentas.length) return <Vacio>No hay cuentas.</Vacio>;
  return (
    <table className="tabla">
      <thead>
        <tr>
          <th>Número</th>
          {conTitular && <th>Titular</th>}
          <th>Tipo</th>
          <th>Tasa EA</th>
          <th>Apertura</th>
          <th>Estado</th>
          <th className="text-right">Saldo</th>
        </tr>
      </thead>
      <tbody>
        {cuentas.map((x) => (
          <tr key={x.id}>
            <td>
              <Link href={`/cuentas/${x.id}`} className="font-mono text-marca-claro hover:underline">
                {x.numero}
              </Link>
            </td>
            {conTitular && <td>{x.titular}</td>}
            <td className="capitalize">{x.tipo}</td>
            <td>{formatoPorcentaje(Number(x.tasa_ea))}</td>
            <td className="text-slate-500">{formatoFecha(x.created_at)}</td>
            <td>
              <Insignia tono={tonoEstado(x.estado)}>{x.estado}</Insignia>
            </td>
            <td className="text-right font-medium tabular-nums">{formatoCOP(x.saldo)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
