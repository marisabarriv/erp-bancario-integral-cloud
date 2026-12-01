import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { claseBoton, Encabezado, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { ETIQUETA_CANAL, ETIQUETA_CREDITO, ETIQUETA_TRX, formatoCOP, formatoFechaHora, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Informes regulatorios" };

export default async function PaginaInformes() {
  await requerirPerfil("informes_regulatorios");
  const c = await obtenerContenedor();
  const [operaciones, cartera] = await Promise.all([c.uc014.operacionesReportables(), c.uc014.resumenCartera()]);

  return (
    <>
      <Encabezado
        titulo="Informes regulatorios"
        uc="UC-014"
        dominio="9 · Gobierno"
        descripcion="Exportación a CSV de las operaciones de 10.000.000 o más (reporte AML para entes de control) y del resumen de cartera por línea y estado."
        acciones={
          <>
            <a href="/api/exportar?tipo=regulatorio" className={claseBoton()}>
              Descargar operaciones ≥ 10 M (CSV)
            </a>
            <a href="/api/exportar?tipo=cartera" className={claseBoton("secundario")}>
              Resumen de cartera (CSV)
            </a>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta titulo={`Operaciones reportables (${operaciones.length})`} className="xl:col-span-2">
          {operaciones.length ? (
            <TablaContenedor>
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Cuenta</th>
                    <th>Tipo</th>
                    <th>Canal</th>
                    <th className="text-right">Monto</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {operaciones.map((o, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap text-slate-500">{formatoFechaHora(o.created_at)}</td>
                      <td>
                        {o.nombre}
                        <p className="text-xs text-slate-500">{o.documento}</p>
                      </td>
                      <td className="font-mono text-xs">{o.cuenta}</td>
                      <td>{ETIQUETA_TRX[o.tipo]}</td>
                      <td>{ETIQUETA_CANAL[o.canal]}</td>
                      <td className="text-right tabular-nums">{formatoCOP(o.monto)}</td>
                      <td>
                        <Insignia tono={tonoEstado(o.estado)}>{o.estado}</Insignia>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TablaContenedor>
          ) : (
            <Vacio>No hay operaciones reportables.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Resumen de cartera">
          {cartera.length ? (
            <TablaContenedor>
              <table className="tabla">
                <thead>
                  <tr>
                    <th>Línea</th>
                    <th>Estado</th>
                    <th className="text-right">Créditos</th>
                    <th className="text-right">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {cartera.map((x) => (
                    <tr key={`${x.tipo}-${x.estado}`}>
                      <td>{ETIQUETA_CREDITO[x.tipo]}</td>
                      <td>
                        <Insignia tono={tonoEstado(x.estado)}>{x.estado}</Insignia>
                      </td>
                      <td className="text-right tabular-nums">{x.creditos}</td>
                      <td className="text-right tabular-nums">{formatoCOP(x.monto)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TablaContenedor>
          ) : (
            <Vacio>Sin créditos.</Vacio>
          )}
        </Tarjeta>
      </div>
    </>
  );
}
