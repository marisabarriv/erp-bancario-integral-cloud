import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { CATEGORIAS_RIESGO_OP } from "@/domain/entities";
import { ETIQUETA_CATEGORIA_RIESGO } from "@/domain/rules";
import { gestionarRiesgoOperacionalAccion, reportarRiesgoOperacionalAccion } from "@/adapters/in/acciones/subdominios";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Campo, Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio, cx } from "@/components/ui";
import { formatoCOP, formatoFecha, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Riesgo operacional" };

/** Color de cada celda del mapa de calor según la severidad probabilidad × impacto. */
function colorCelda(severidad: number) {
  if (severidad >= 16) return "bg-red-500 text-white";
  if (severidad >= 10) return "bg-orange-400 text-white";
  if (severidad >= 5) return "bg-amber-200 text-amber-900";
  return "bg-emerald-200 text-emerald-900";
}

const ETIQUETA_ESTADO = { identificado: "Identificado", en_mitigacion: "En mitigación", mitigado: "Mitigado" } as const;

export default async function PaginaRiesgoOperacional() {
  const perfil = await requerirPerfil("ver_riesgo_operacional");
  const c = await obtenerContenedor();
  const { filas, matriz, abiertos, perdidaAbierta, criticos } = await c.uc025.panel();
  const puedeGestionar = puede(perfil.rol, "gestionar_riesgo_operacional");

  return (
    <>
      <Encabezado
        titulo="Riesgo operacional"
        uc="UC-025"
        dominio="4 · Riesgos"
        descripcion="Registro de eventos de riesgo operacional por categoría de pérdida de Basilea II. La severidad es probabilidad × impacto (escalas de 1 a 5) y ubica cada riesgo en el mapa de calor. Cualquier empleado reporta; el oficial de riesgos o el gerente gestionan el plan de mitigación."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo="Riesgos abiertos" valor={abiertos} detalle={`${filas.length} registrados en total`} tono="ambar" />
        <Indicador titulo="Altos o extremos" valor={criticos} tono={criticos ? "rojo" : "verde"} />
        <Indicador titulo="Pérdida estimada abierta" valor={formatoCOP(perdidaAbierta)} tono="violeta" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Mapa de calor (riesgos abiertos)">
          <div className="mx-auto flex max-w-xs gap-2">
            <div className="flex w-5 items-center">
              <span className="-rotate-90 whitespace-nowrap text-xs text-slate-500">Impacto →</span>
            </div>
            <div className="flex-1">
              <div className="grid grid-cols-5 gap-1">
                {[5, 4, 3, 2, 1].map((imp) =>
                  [1, 2, 3, 4, 5].map((prob) => {
                    const n = matriz[imp - 1][prob - 1];
                    return (
                      <div
                        key={`${imp}-${prob}`}
                        title={`Probabilidad ${prob} × impacto ${imp} = ${prob * imp}`}
                        className={cx("grid aspect-square place-items-center rounded text-sm font-semibold", colorCelda(prob * imp))}
                      >
                        {n || ""}
                      </div>
                    );
                  }),
                )}
              </div>
              <p className="mt-1 text-center text-xs text-slate-500">Probabilidad →</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            <Insignia tono="verde">Bajo 1–4</Insignia>
            <Insignia tono="ambar">Moderado 5–9</Insignia>
            <Insignia tono="rojo">Alto 10–15 · Extremo 16–25</Insignia>
          </div>
        </Tarjeta>

        <Tarjeta titulo="Reportar un evento o riesgo" className="xl:col-span-2">
          <FormularioAccion accion={reportarRiesgoOperacionalAccion} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Categoría (Basilea II)">
                <select name="categoria" className="campo" required>
                  {CATEGORIAS_RIESGO_OP.map((k) => (
                    <option key={k} value={k}>
                      {ETIQUETA_CATEGORIA_RIESGO[k]}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo etiqueta="Proceso afectado">
                <input name="proceso" required className="campo" placeholder="Ej.: Caja · oficina principal" />
              </Campo>
              <Campo etiqueta="Descripción" className="sm:col-span-2">
                <textarea name="descripcion" required rows={2} className="campo" />
              </Campo>
              <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                <Campo etiqueta="Probabilidad (1–5)">
                  <input name="probabilidad" type="number" min="1" max="5" defaultValue="3" required className="campo" />
                </Campo>
                <Campo etiqueta="Impacto (1–5)">
                  <input name="impacto" type="number" min="1" max="5" defaultValue="3" required className="campo" />
                </Campo>
                <Campo etiqueta="Pérdida estimada (COP)">
                  <input name="perdida" type="number" min="0" step="1000" defaultValue="0" className="campo" />
                </Campo>
              </div>
            </div>
            <BotonEnviar>Reportar</BotonEnviar>
          </FormularioAccion>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Registro de riesgos operacionales" className="mt-6">
        {filas.length ? (
          <TablaContenedor>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Categoría / proceso</th>
                  <th>Descripción</th>
                  <th>P × I</th>
                  <th className="text-right">Pérdida est.</th>
                  <th>Estado y plan</th>
                  {puedeGestionar && <th>Gestión</th>}
                </tr>
              </thead>
              <tbody>
                {filas.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap">{formatoFecha(r.created_at)}</td>
                    <td>
                      <p className="font-medium">{ETIQUETA_CATEGORIA_RIESGO[r.categoria]}</p>
                      <p className="text-xs text-slate-500">{r.proceso}</p>
                    </td>
                    <td className="max-w-xs text-sm">{r.descripcion}</td>
                    <td>
                      <Insignia tono={tonoEstado(r.nivel)}>
                        {r.probabilidad}×{r.impacto} = {r.severidad} · {r.nivel}
                      </Insignia>
                    </td>
                    <td className="text-right tabular-nums">{formatoCOP(r.perdida_estimada)}</td>
                    <td className="max-w-xs">
                      <Insignia tono={tonoEstado(r.estado)}>{ETIQUETA_ESTADO[r.estado]}</Insignia>
                      {r.plan_mitigacion && <p className="mt-1 text-xs text-slate-600">{r.plan_mitigacion}</p>}
                    </td>
                    {puedeGestionar && (
                      <td className="min-w-56">
                        {r.estado !== "mitigado" ? (
                          <FormularioAccion accion={gestionarRiesgoOperacionalAccion} compacto className="space-y-1">
                            <input type="hidden" name="riesgo_id" value={r.id} />
                            <input name="plan" placeholder="Plan de mitigación" defaultValue={r.plan_mitigacion ?? ""} className="campo h-8 py-1 text-xs" />
                            <div className="flex gap-1">
                              {r.estado === "identificado" && (
                                <BotonEnviar tam="sm" variante="secundario" name="estado" value="en_mitigacion">
                                  Mitigar
                                </BotonEnviar>
                              )}
                              <BotonEnviar tam="sm" variante="exito" name="estado" value="mitigado">
                                Cerrar
                              </BotonEnviar>
                            </div>
                          </FormularioAccion>
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
        ) : (
          <Vacio>No hay riesgos operacionales registrados.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
