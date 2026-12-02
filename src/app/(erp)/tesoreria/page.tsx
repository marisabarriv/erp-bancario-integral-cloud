import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { ENCAJE_CDT, ENCAJE_VISTA } from "@/domain/rules";
import { invertirExcedentesAccion, redimirInversionAccion } from "@/adapters/in/acciones/subdominios";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Aviso, Campo, Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { GraficaBrecha } from "@/modules/gestion/graficas";
import { formatoCOP, formatoFecha, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Tesorería" };

export default async function PaginaTesoreria() {
  const perfil = await requerirPerfil("ver_tesoreria");
  const c = await obtenerContenedor();
  const { posicion: p, indicadores: i, brecha, operaciones } = await c.uc021.tablero();
  const puedeInvertir = puede(perfil.rol, "invertir_tesoreria");

  return (
    <>
      <Encabezado
        titulo="Tesorería y liquidez"
        uc="UC-021"
        dominio="5 · Gestión financiera"
        descripcion="Posición de liquidez tomada del libro mayor (v_tesoreria), encaje legal, brecha de liquidez por bandas de tiempo e inversión de excedentes. Cada inversión se contabiliza en partida doble (1302 Inversiones / 1105 Caja), se audita y publica el evento InversionTesoreriaRealizada."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Caja (1105)" valor={formatoCOP(p.caja)} detalle={`Inversiones: ${formatoCOP(p.inversiones)}`} tono="azul" />
        <Indicador
          titulo="Encaje requerido"
          valor={formatoCOP(i.encajeRequerido)}
          detalle={`${formatoPorcentaje(ENCAJE_VISTA, 0)} vista + ${formatoPorcentaje(ENCAJE_CDT, 1)} CDT · cobertura ${i.coberturaEncaje.toFixed(1)}×`}
          tono={i.cumpleEncaje ? "verde" : "rojo"}
        />
        <Indicador titulo="Excedente invertible" valor={formatoCOP(i.excedente)} detalle="Caja por encima del encaje" tono="violeta" />
        <Indicador
          titulo="Índice de liquidez"
          valor={formatoPorcentaje(i.indiceLiquidez, 1)}
          detalle={`(Caja + inversiones) / depósitos · cartera/depósitos ${formatoPorcentaje(i.relacionCarteraDepositos, 1)}`}
          tono={i.indiceLiquidez >= 0.2 ? "verde" : "ambar"}
        />
      </div>

      {!i.cumpleEncaje && (
        <div className="mb-6">
          <Aviso tono="rojo">La caja no cubre el encaje requerido: no se permiten nuevas inversiones.</Aviso>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Brecha de liquidez por bandas (flujos contractuales)" className="xl:col-span-2">
          <GraficaBrecha datos={brecha} />
          <TablaContenedor>
            <table className="tabla mt-2">
              <thead>
                <tr>
                  <th>Banda</th>
                  <th className="text-right">Entradas</th>
                  <th className="text-right">Salidas</th>
                  <th className="text-right">Brecha</th>
                  <th className="text-right">Acumulada</th>
                </tr>
              </thead>
              <tbody>
                {brecha.map((b) => (
                  <tr key={b.banda}>
                    <td>{b.etiqueta}</td>
                    <td className="text-right tabular-nums">{formatoCOP(b.entradas)}</td>
                    <td className="text-right tabular-nums">{formatoCOP(b.salidas)}</td>
                    <td className={`text-right tabular-nums ${b.brecha < 0 ? "text-red-600" : ""}`}>{formatoCOP(b.brecha)}</td>
                    <td className={`text-right font-medium tabular-nums ${b.acumulada < 0 ? "text-red-600" : ""}`}>{formatoCOP(b.acumulada)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
          <p className="mt-2 text-xs text-slate-500">
            Entradas: cuotas por cobrar de créditos desembolsados e inversiones que vencen. Salidas: CDT que vencen (capital + intereses).
            Una brecha acumulada negativa indica necesidad de liquidez en esa banda.
          </p>
        </Tarjeta>

        <div className="space-y-6">
          <Tarjeta titulo="Balance de tesorería">
            <dl className="space-y-2 text-sm">
              {[
                ["Depósitos de ahorro (2105)", p.depositos_ahorro],
                ["Depósitos en cuenta corriente (2110)", p.depositos_corriente],
                ["CDT (2107)", p.depositos_cdt],
                ["Total depósitos", i.depositosTotales],
                ["Cartera de créditos (1410)", p.cartera],
                ["Transferencias en tránsito (2199)", p.en_transito],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-2">
                  <dt className="text-slate-600">{k}</dt>
                  <dd className="tabular-nums font-medium">{formatoCOP(Number(v))}</dd>
                </div>
              ))}
            </dl>
          </Tarjeta>
          {puedeInvertir && (
            <Tarjeta titulo="Invertir excedentes">
              <FormularioAccion accion={invertirExcedentesAccion} className="space-y-3">
                <Campo etiqueta="Instrumento">
                  <input name="instrumento" required defaultValue="TES clase B" className="campo" />
                </Campo>
                <div className="grid grid-cols-3 gap-2">
                  <Campo etiqueta="Monto (COP)" className="col-span-3">
                    <input name="monto" type="number" min="1000" step="1000" required className="campo" placeholder={String(Math.floor(i.excedente))} />
                  </Campo>
                  <Campo etiqueta="Tasa EA %">
                    <input name="tasa" type="number" min="0" max="99" step="0.01" defaultValue="9.5" className="campo" />
                  </Campo>
                  <Campo etiqueta="Plazo (días)" className="col-span-2">
                    <input name="plazo" type="number" min="1" max="3650" defaultValue="180" className="campo" />
                  </Campo>
                </div>
                <BotonEnviar>Invertir</BotonEnviar>
                <p className="text-xs text-slate-500">Regla RN-T1: la caja que queda después de invertir debe cubrir el encaje.</p>
              </FormularioAccion>
            </Tarjeta>
          )}
        </div>
      </div>

      <Tarjeta titulo="Portafolio de inversiones de tesorería" className="mt-6">
        {operaciones.length ? (
          <TablaContenedor>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Instrumento</th>
                  <th className="text-right">Monto</th>
                  <th className="text-right">Tasa EA</th>
                  <th>Inicio</th>
                  <th>Vence</th>
                  <th className="text-right">Rendimiento</th>
                  <th>Estado</th>
                  {puedeInvertir && <th />}
                </tr>
              </thead>
              <tbody>
                {operaciones.map((o) => (
                  <tr key={o.id}>
                    <td className="font-medium">{o.instrumento}</td>
                    <td className="text-right tabular-nums">{formatoCOP(o.monto)}</td>
                    <td className="text-right tabular-nums">{formatoPorcentaje(o.tasa_ea)}</td>
                    <td>{formatoFecha(o.fecha_inicio)}</td>
                    <td>{formatoFecha(o.fecha_vencimiento)}</td>
                    <td className="text-right tabular-nums">{o.rendimiento === null ? "—" : formatoCOP(o.rendimiento)}</td>
                    <td>
                      <Insignia tono={tonoEstado(o.estado)}>{o.estado}</Insignia>
                    </td>
                    {puedeInvertir && (
                      <td>
                        {o.estado === "vigente" && (
                          <FormularioAccion accion={redimirInversionAccion} compacto>
                            <input type="hidden" name="operacion_id" value={o.id} />
                            <BotonEnviar tam="sm" variante="secundario">
                              Redimir
                            </BotonEnviar>
                          </FormularioAccion>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
        ) : (
          <Vacio>No hay inversiones de tesorería.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
