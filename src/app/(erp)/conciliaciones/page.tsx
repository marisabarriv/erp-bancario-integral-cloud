import type { Metadata } from "next";
import Link from "next/link";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { ejecutarConciliacionAccion } from "@/adapters/in/acciones/subdominios";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio, cx } from "@/components/ui";
import { formatoCOP, formatoFechaHora, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Conciliaciones" };

export default async function PaginaConciliaciones({ searchParams }: PageProps<"/conciliaciones">) {
  const perfil = await requerirPerfil("ver_conciliaciones");
  const { id } = await searchParams;
  const c = await obtenerContenedor();
  const { historial, actual, partidas } = await c.uc023.consultar(typeof id === "string" ? id : undefined);

  return (
    <>
      <Encabezado
        titulo="Conciliaciones"
        uc="UC-023"
        dominio="6 · Operaciones"
        descripcion="Compara cada auxiliar operativo (saldos de cuentas, CDT vigentes, capital pendiente de la cartera e inversiones) con su cuenta del libro mayor, verifica que no queden transferencias en tránsito y que débitos = créditos. El resultado queda registrado, auditado y publicado como evento ConciliacionEjecutada."
        acciones={
          puede(perfil.rol, "ejecutar_conciliacion") && (
            <FormularioAccion accion={ejecutarConciliacionAccion} compacto>
              <BotonEnviar>Ejecutar conciliación ahora</BotonEnviar>
            </FormularioAccion>
          )
        }
      />
      {actual ? (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-3">
            <Indicador
              titulo="Resultado"
              valor={actual.estado === "conciliada" ? "Conciliada" : "Con diferencias"}
              detalle={formatoFechaHora(actual.created_at)}
              tono={actual.estado === "conciliada" ? "verde" : "rojo"}
            />
            <Indicador titulo="Partidas revisadas" valor={actual.partidas} tono="gris" />
            <Indicador titulo="Partidas con diferencia" valor={actual.partidas_con_diferencia} tono={actual.partidas_con_diferencia ? "rojo" : "verde"} />
          </div>
          <div className="grid gap-6 xl:grid-cols-3">
            <Tarjeta titulo="Partidas de la conciliación" className="xl:col-span-2">
              <TablaContenedor>
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>Cuenta del mayor</th>
                      <th className="text-right">Auxiliar</th>
                      <th className="text-right">Libro mayor</th>
                      <th className="text-right">Diferencia</th>
                    </tr>
                  </thead>
                  <tbody>
                    {partidas.map((p) => (
                      <tr key={p.orden}>
                        <td className="font-medium">{p.concepto}</td>
                        <td className="text-xs text-slate-500">{p.cuenta_contable}</td>
                        <td className="text-right tabular-nums">{formatoCOP(p.saldo_auxiliar)}</td>
                        <td className="text-right tabular-nums">{formatoCOP(p.saldo_contable)}</td>
                        <td className="text-right">
                          {Math.abs(p.diferencia) < 1 ? (
                            <Insignia tono="verde">cuadra</Insignia>
                          ) : (
                            <span className="font-medium tabular-nums text-red-600">{formatoCOP(p.diferencia)}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TablaContenedor>
            </Tarjeta>
            <Tarjeta titulo="Historial">
              <ul className="divide-y divide-slate-100 text-sm">
                {historial.map((h) => (
                  <li key={h.id}>
                    <Link
                      href={`/conciliaciones?id=${h.id}`}
                      className={cx("flex items-center justify-between gap-2 px-2 py-2 hover:bg-slate-50", h.id === actual.id && "bg-slate-50 font-medium")}
                    >
                      <span>{formatoFechaHora(h.created_at)}</span>
                      <Insignia tono={tonoEstado(h.estado)}>{h.estado === "conciliada" ? "conciliada" : `${h.partidas_con_diferencia} dif.`}</Insignia>
                    </Link>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          </div>
        </>
      ) : (
        <Tarjeta>
          <Vacio>Todavía no se ha ejecutado ninguna conciliación.</Vacio>
        </Tarjeta>
      )}
    </>
  );
}
