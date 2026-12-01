import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { Encabezado, Indicador, Insignia, Paginacion, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { ETIQUETA_CANAL, ETIQUETA_TRX, formatoCOP, formatoFechaHora } from "@/adapters/presenters/formato";
import type { Canal, TipoTransaccion } from "@/domain/entities";

export const metadata: Metadata = { title: "Contabilidad" };

export default async function PaginaContabilidad({ searchParams }: PageProps<"/contabilidad">) {
  await requerirPerfil("ver_contabilidad");
  const { p } = await searchParams;
  const pagina = Math.max(1, Number(p) || 1);
  const c = await obtenerContenedor();
  const [{ lineas, verificacion }, libro] = await Promise.all([c.uc012.balance(), c.uc012.libro(pagina)]);

  return (
    <>
      <Encabezado
        titulo="Contabilidad bancaria"
        uc="UC-012"
        dominio="5 · Gestión financiera"
        descripcion="Cada operación contabilizada genera asientos por partida doble (RN-07). El balance se verifica con la regla de dominio: suma de débitos = suma de créditos."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo="Total débitos" valor={formatoCOP(verificacion.debitos)} tono="azul" />
        <Indicador titulo="Total créditos" valor={formatoCOP(verificacion.creditos)} tono="violeta" />
        <Indicador
          titulo="Partida doble"
          valor={verificacion.cuadra ? "Cuadra ✓" : "Descuadre"}
          detalle={`Diferencia: ${formatoCOP(verificacion.diferencia)}`}
          tono={verificacion.cuadra ? "verde" : "rojo"}
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <Tarjeta titulo="Balance por cuenta contable (v_balance_contable)" className="xl:col-span-2">
          {lineas.length ? (
            <TablaContenedor>
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Cuenta</th>
                    <th className="text-right">Débitos</th>
                    <th className="text-right">Créditos</th>
                    <th className="text-right">Saldo</th>
                  </tr>
                </thead>
                <tbody>
                  {lineas.map((l) => (
                    <tr key={l.cuenta_contable}>
                      <td>
                        {l.cuenta_contable}
                        <p className="text-xs text-slate-500">{l.naturaleza}</p>
                      </td>
                      <td className="text-right tabular-nums">{formatoCOP(l.debitos)}</td>
                      <td className="text-right tabular-nums">{formatoCOP(l.creditos)}</td>
                      <td className="text-right font-medium tabular-nums">{formatoCOP(l.saldo)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-semibold">
                    <td>Totales</td>
                    <td className="text-right tabular-nums">{formatoCOP(verificacion.debitos)}</td>
                    <td className="text-right tabular-nums">{formatoCOP(verificacion.creditos)}</td>
                    <td className="text-right">
                      <Insignia tono={verificacion.cuadra ? "verde" : "rojo"}>{verificacion.cuadra ? "cuadra" : "descuadre"}</Insignia>
                    </td>
                  </tr>
                </tbody>
              </table>
            </TablaContenedor>
          ) : (
            <Vacio>Aún no hay asientos.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Libro de asientos" className="xl:col-span-3">
          <TablaContenedor>
            <table className="tabla">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Fecha</th>
                  <th>Operación</th>
                  <th>Cuenta contable</th>
                  <th className="text-right">Débito</th>
                  <th className="text-right">Crédito</th>
                </tr>
              </thead>
              <tbody>
                {libro.filas.map((a) => (
                  <tr key={a.id}>
                    <td className="text-xs text-slate-400 tabular-nums">{a.id}</td>
                    <td className="whitespace-nowrap text-slate-500">{formatoFechaHora(a.created_at)}</td>
                    <td>
                      {a.transaccion_tipo ? ETIQUETA_TRX[a.transaccion_tipo as TipoTransaccion] : a.descripcion}
                      {a.canal && <span className="text-xs text-slate-500"> · {ETIQUETA_CANAL[a.canal as Canal]}</span>}
                    </td>
                    <td>{a.cuenta_contable}</td>
                    <td className="text-right tabular-nums">{a.debito ? formatoCOP(a.debito) : ""}</td>
                    <td className="text-right tabular-nums">{a.credito ? formatoCOP(a.credito) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Paginacion pagina={pagina} total={libro.total} tamano={libro.tamano} href={(n) => `/contabilidad?p=${n}`} />
          </TablaContenedor>
        </Tarjeta>
      </div>
    </>
  );
}
