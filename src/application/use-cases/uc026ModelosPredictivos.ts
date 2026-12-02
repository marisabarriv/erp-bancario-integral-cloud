// UC-026 · Modelos predictivos (dominio 8 · BI y analítica): probabilidad de incumplimiento,
// pérdida esperada de la cartera y pronóstico del recaudo y de la actividad transaccional.
import type { AnaliticaRepository, ModelosRepository } from "@/application/ports";
import { evaluarCartera, pronosticarRecaudo, pronosticarSerie, regresionLineal, resumenRiesgoCartera } from "@/domain/rules";

export class Uc026ModelosPredictivos {
  constructor(
    private readonly modelos: ModelosRepository,
    private readonly analitica: AnaliticaRepository,
  ) {}

  async panel(hoy = new Date()) {
    const [cartera, cuotas, porDia] = await Promise.all([
      this.modelos.carteraRiesgo(),
      this.modelos.cuotasProgramadas(),
      this.analitica.operacionesPorDia(),
    ]);
    const evaluados = evaluarCartera(cartera).sort((a, b) => b.perdidaEsperada - a.perdidaEsperada);
    const pd = Object.fromEntries(evaluados.map((e) => [e.id, e.pd]));
    const serie = [...porDia].sort((a, b) => a.dia.localeCompare(b.dia)).map((d) => d.operaciones);
    return {
      evaluados,
      vigente: resumenRiesgoCartera(evaluados.filter((e) => e.estado === "desembolsado")),
      enTramite: resumenRiesgoCartera(evaluados.filter((e) => e.estado !== "desembolsado")),
      recaudo: pronosticarRecaudo(cuotas, pd, hoy, 6),
      actividad: {
        serie,
        dias: serie.length,
        regresion: regresionLineal(serie),
        pronostico: serie.length >= 2 ? pronosticarSerie(serie, 7) : [],
      },
    };
  }

  /** PD y pérdida esperada de un crédito (ficha del crédito). */
  async evaluarCredito(creditoId: string) {
    const cartera = await this.modelos.carteraRiesgo();
    const c = cartera.find((x) => x.id === creditoId);
    return c ? evaluarCartera([c])[0] : null;
  }
}
