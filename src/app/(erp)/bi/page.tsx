import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { Encabezado, Indicador, TablaContenedor, Tarjeta } from "@/components/ui";
import { GraficaPorCanal, GraficaPorDia, GraficaPorLinea } from "@/modules/bi/graficas";
import { ETIQUETA_CANAL, formatoCOP, formatoNumero } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "BI" };

export default async function PaginaBi() {
  await requerirPerfil("ver_bi");
  const c = await obtenerContenedor();
  const { kpis, porCanal, porDia, porLinea } = await c.uc018.tablero();
  const tasaRechazo = kpis.operaciones_ok + kpis.operaciones_rechazadas > 0 ? kpis.operaciones_rechazadas / (kpis.operaciones_ok + kpis.operaciones_rechazadas) : 0;

  return (
    <>
      <Encabezado
        titulo="Tablero de BI y analítica"
        uc="UC-018"
        dominio="8 · BI y analítica"
        descripcion="Indicadores calculados con vistas SQL de agregados (equivalente reducido del Data Lake / Warehouse de la arquitectura): v_kpis, v_operaciones_por_dia, v_operaciones_por_canal y v_creditos_por_linea."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Captación total" valor={formatoCOP(kpis.captacion_cuentas + kpis.captacion_cdt)} detalle={`Cuentas ${formatoCOP(kpis.captacion_cuentas)} · CDT ${formatoCOP(kpis.captacion_cdt)}`} tono="azul" />
        <Indicador titulo="Cartera vigente" valor={formatoCOP(kpis.cartera_vigente)} detalle="Capital de cuotas pendientes" tono="violeta" />
        <Indicador titulo="Operaciones contabilizadas" valor={formatoNumero(kpis.operaciones_ok)} detalle={`Rechazo: ${(tasaRechazo * 100).toFixed(1)} %`} tono="verde" />
        <Indicador titulo="Alertas abiertas" valor={formatoNumero(kpis.alertas_abiertas)} detalle={`${formatoNumero(kpis.clientes)} clientes`} tono="ambar" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Tarjeta titulo="Operaciones por día" className="xl:col-span-2">
          <GraficaPorDia datos={porDia} />
        </Tarjeta>
        <Tarjeta titulo="Operaciones por canal (omnicanal)">
          <GraficaPorCanal datos={porCanal} />
          <TablaContenedor>
            <table className="tabla mt-2">
              <tbody>
                {porCanal.map((x) => (
                  <tr key={x.canal}>
                    <td>{ETIQUETA_CANAL[x.canal]}</td>
                    <td className="text-right tabular-nums">{formatoNumero(x.operaciones)} op.</td>
                    <td className="text-right tabular-nums">{formatoCOP(x.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
        </Tarjeta>
        <Tarjeta titulo="Créditos por línea (monto)">
          <GraficaPorLinea datos={porLinea} />
        </Tarjeta>
      </div>
    </>
  );
}
