import type { Metadata } from "next";
import Link from "next/link";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { COEFICIENTES_PD, LGD_POR_LINEA, SCORE_NEUTRO } from "@/domain/rules";
import { Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { GraficaPronostico, GraficaRecaudo } from "@/modules/gestion/graficas";
import { ETIQUETA_CREDITO, formatoCOP, formatoNumero, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Modelos predictivos" };

const TONO_CALIFICACION = { A: "verde", B: "azul", C: "ambar", D: "rojo", E: "rojo" } as const;
const tonoPd = (pd: number) => (pd >= 0.15 ? "rojo" : pd >= 0.05 ? "ambar" : "verde");

export default async function PaginaModelos() {
  await requerirPerfil("ver_modelos");
  const c = await obtenerContenedor();
  const { evaluados, vigente, enTramite, recaudo, actividad } = await c.uc026.panel();
  const b = COEFICIENTES_PD;
  const totalProgramado = recaudo.reduce((s, m) => s + m.programado, 0);
  const totalEsperado = recaudo.reduce((s, m) => s + m.esperado, 0);
  const serie = [
    ...actividad.serie.map((v, i) => ({ punto: `D${i + 1}`, real: v as number | null, pronostico: null as number | null })),
    ...actividad.pronostico.map((v, i) => ({ punto: `+${i + 1}`, real: null, pronostico: v })),
  ];

  return (
    <>
      <Encabezado
        titulo="Modelos predictivos"
        uc="UC-026"
        dominio="8 · BI y analítica"
        descripcion="Modelo de scoring logístico para la probabilidad de incumplimiento (PD) de cada crédito, pérdida esperada de Basilea (PE = PD × LGD × EAD), calificación por altura de mora y pronóstico del recaudo de la cartera ajustado por PD. Los modelos son funciones puras de la capa de dominio (src/domain/rules/predictivo.ts) con pruebas unitarias."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Exposición vigente (EAD)" valor={formatoCOP(vigente.exposicion)} detalle="Capital pendiente de créditos desembolsados" tono="azul" />
        <Indicador
          titulo="Pérdida esperada vigente"
          valor={formatoCOP(vigente.perdidaEsperada)}
          detalle={`${formatoPorcentaje(vigente.tasaPerdida)} de la exposición · provisión sugerida`}
          tono="rojo"
        />
        <Indicador titulo="PD promedio ponderada" valor={formatoPorcentaje(vigente.pdPromedioPonderada)} detalle="Ponderada por exposición" tono="ambar" />
        <Indicador
          titulo="Créditos en trámite"
          valor={formatoCOP(enTramite.exposicion)}
          detalle={`PE si se desembolsan: ${formatoCOP(enTramite.perdidaEsperada)}`}
          tono="violeta"
        />
      </div>

      <Tarjeta titulo="Probabilidad de incumplimiento por crédito">
        {evaluados.length ? (
          <TablaContenedor>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Cliente / línea</th>
                  <th>Estado</th>
                  <th className="text-right">Score</th>
                  <th className="text-right">Cuota / ingresos</th>
                  <th className="text-right">Mora</th>
                  <th className="text-right">PD</th>
                  <th className="text-right">LGD</th>
                  <th className="text-right">EAD</th>
                  <th className="text-right">Pérdida esperada</th>
                  <th>Calif.</th>
                </tr>
              </thead>
              <tbody>
                {evaluados.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <Link href={`/creditos/${e.id}`} className="font-medium text-marca-claro hover:underline">
                        {e.titular}
                      </Link>
                      <p className="text-xs text-slate-500">{ETIQUETA_CREDITO[e.tipo]}</p>
                    </td>
                    <td>
                      <Insignia tono={tonoEstado(e.estado)}>{e.estado}</Insignia>
                    </td>
                    <td className="text-right tabular-nums">{e.score ?? <span className="text-slate-400">{SCORE_NEUTRO}*</span>}</td>
                    <td className="text-right tabular-nums">{formatoPorcentaje(e.endeudamiento, 1)}</td>
                    <td className="text-right tabular-nums">{e.dias_mora ? `${e.dias_mora} d` : "—"}</td>
                    <td className="text-right">
                      <Insignia tono={tonoPd(e.pd)}>{formatoPorcentaje(e.pd)}</Insignia>
                    </td>
                    <td className="text-right tabular-nums">{formatoPorcentaje(e.lgd, 0)}</td>
                    <td className="text-right tabular-nums">{formatoCOP(e.ead)}</td>
                    <td className="text-right font-medium tabular-nums">{formatoCOP(e.perdidaEsperada)}</td>
                    <td>
                      <Insignia tono={TONO_CALIFICACION[e.calificacion]}>{e.calificacion}</Insignia>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
        ) : (
          <Vacio>No hay créditos para evaluar.</Vacio>
        )}
        <p className="mt-2 text-xs text-slate-500">* Crédito aún no evaluado: el modelo asume un score neutro de {SCORE_NEUTRO}.</p>
      </Tarjeta>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Tarjeta titulo="Pronóstico del recaudo de cartera (6 meses)">
          <GraficaRecaudo datos={recaudo} />
          <p className="mt-2 text-sm text-slate-600">
            Programado: <strong>{formatoCOP(totalProgramado)}</strong> · esperado: <strong>{formatoCOP(totalEsperado)}</strong> · riesgo de no
            recaudo: <strong>{formatoCOP(totalProgramado - totalEsperado)}</strong>. Las cuotas vencidas se suman al primer mes.
          </p>
        </Tarjeta>
        <Tarjeta titulo="Especificación del modelo">
          <div className="space-y-3 text-sm text-slate-700">
            <p className="rounded-md bg-slate-50 p-3 font-mono text-xs">
              z = {b.intercepto} {b.score} · (score − {SCORE_NEUTRO})/100 + {b.endeudamiento} · cuota/ingresos + {b.mora} · min(mora, 90)/30 + {b.plazo} ·
              plazo/12
              <br />
              PD = 1 / (1 + e<sup>−z</sup>) · PE = PD × LGD × EAD
            </p>
            <div>
              <p className="font-medium">LGD por línea (según la garantía)</p>
              <ul className="mt-1 grid grid-cols-2 gap-1 text-xs">
                {Object.entries(LGD_POR_LINEA).map(([k, v]) => (
                  <li key={k} className="flex justify-between rounded bg-slate-50 px-2 py-1">
                    <span>{ETIQUETA_CREDITO[k as keyof typeof ETIQUETA_CREDITO]}</span>
                    <span className="tabular-nums">{formatoPorcentaje(v, 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs text-slate-500">
              Calificación por altura de mora: A ≤ 30 días, B ≤ 60, C ≤ 90, D ≤ 180 y E &gt; 180. Los coeficientes están calibrados para la demo; en producción
              se estimarían con el histórico de la cartera en el Data Lake.
            </p>
          </div>
        </Tarjeta>
        <Tarjeta titulo="Pronóstico de actividad transaccional (regresión lineal)" className="xl:col-span-2">
          {actividad.dias >= 2 ? (
            <>
              <GraficaPronostico datos={serie} />
              <p className="mt-2 text-sm text-slate-600">
                Tendencia: {actividad.regresion.pendiente >= 0 ? "+" : ""}
                {actividad.regresion.pendiente.toFixed(2)} operaciones/día · R² = {actividad.regresion.r2.toFixed(2)} · próximos 7 días:{" "}
                {formatoNumero(actividad.pronostico.reduce((s, v) => s + v, 0))} operaciones. Ajustado con {actividad.dias} días de
                historial; el modelo se recalibra con cada día nuevo.
              </p>
            </>
          ) : (
            <Vacio>
              Se necesitan al menos 2 días con operaciones para ajustar la regresión (hoy hay {actividad.dias}). El pronóstico aparecerá automáticamente a medida
              que el banco opere.
            </Vacio>
          )}
        </Tarjeta>
      </div>
    </>
  );
}
