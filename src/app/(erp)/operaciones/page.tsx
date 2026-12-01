import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { Encabezado, TablaContenedor, Tarjeta } from "@/components/ui";
import { FormOperacion } from "@/modules/operaciones/form-operacion";
import { TablaTransacciones } from "@/modules/operaciones/tabla-transacciones";
import { formatoCOP } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Operaciones" };

export default async function PaginaOperaciones() {
  const perfil = await requerirPerfil("operar");
  const c = await obtenerContenedor();
  const [cuentas, recientes, canales] = await Promise.all([c.uc005.cuentasVisibles(), c.uc010.recientes(12), c.uc020.listar()]);
  const esCliente = perfil.rol === "cliente";

  return (
    <>
      <Encabezado
        titulo="Pagos y recaudos"
        uc="UC-010"
        dominio="6 · Operaciones"
        descripcion="Depósitos, retiros y transferencias con el flujo del caso de uso principal: registrar, validar (reglas de negocio, AML y fraude), contabilizar (partida doble) y auditar."
      />
      <div className="grid gap-6 xl:grid-cols-5">
        <Tarjeta titulo="Nueva operación" className="xl:col-span-3">
          <FormOperacion
            cuentas={cuentas.map((x) => ({ numero: x.numero, etiqueta: `${x.titular ?? ""} · ${x.tipo} · ${formatoCOP(x.saldo)}` }))}
            canalPorDefecto={esCliente ? "web" : "oficina"}
            canalesActivos={Object.fromEntries(canales.map((k) => [k.canal, k.activo]))}
          />
        </Tarjeta>
        <Tarjeta titulo={esCliente ? "Mis cuentas" : "Cuentas"} className="xl:col-span-2">
          <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto text-sm">
            {cuentas.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-slate-800">{x.numero}</p>
                  <p className="truncate text-xs text-slate-500">
                    {x.titular} · {x.tipo}
                  </p>
                </div>
                <span className="tabular-nums">{formatoCOP(x.saldo)}</span>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
      <Tarjeta titulo="Últimas transacciones" className="mt-6">
        <TablaContenedor>
          <TablaTransacciones filas={recientes} conCuenta />
        </TablaContenedor>
      </Tarjeta>
    </>
  );
}
