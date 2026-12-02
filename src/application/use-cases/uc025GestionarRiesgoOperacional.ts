// UC-025 · Gestionar riesgo operacional (dominio 4 · Riesgos): registro de eventos por categoría
// de Basilea, severidad probabilidad × impacto, mapa de calor y plan de mitigación.
import type { DatosRiesgoOperacional, RiesgoOperacionalRepository } from "@/application/ports";
import { CATEGORIAS_RIESGO_OP, ESTADOS_RIESGO_OP, type EstadoRiesgoOp } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { matrizRiesgos, nivelRiesgoOperacional } from "@/domain/rules";

export class Uc025GestionarRiesgoOperacional {
  constructor(private readonly riesgos: RiesgoOperacionalRepository) {}

  async panel() {
    const lista = await this.riesgos.listar();
    const filas = lista
      .map((r) => ({ ...r, ...nivelRiesgoOperacional(r.probabilidad, r.impacto) }))
      .sort((a, b) => b.severidad - a.severidad);
    const abiertos = filas.filter((r) => r.estado !== "mitigado");
    return {
      filas,
      matriz: matrizRiesgos(abiertos),
      abiertos: abiertos.length,
      perdidaAbierta: abiertos.reduce((s, r) => s + r.perdida_estimada, 0),
      criticos: abiertos.filter((r) => r.nivel === "alto" || r.nivel === "extremo").length,
    };
  }

  reportar(d: DatosRiesgoOperacional) {
    if (!CATEGORIAS_RIESGO_OP.includes(d.categoria)) throw new ErrorDeNegocio("Elige la categoría de Basilea");
    if (!d.proceso.trim() || !d.descripcion.trim()) throw new ErrorDeNegocio("Describe el proceso y el evento");
    for (const v of [d.probabilidad, d.impacto]) {
      if (!Number.isInteger(v) || v < 1 || v > 5) throw new ErrorDeNegocio("Probabilidad e impacto van de 1 a 5");
    }
    if (!(d.perdidaEstimada >= 0)) throw new ErrorDeNegocio("La pérdida estimada no puede ser negativa");
    return this.riesgos.reportar({ ...d, proceso: d.proceso.trim(), descripcion: d.descripcion.trim() });
  }

  gestionar(id: string, estado: string, plan: string | null) {
    if (!ESTADOS_RIESGO_OP.includes(estado as EstadoRiesgoOp)) throw new ErrorDeNegocio("Estado inválido");
    if (estado !== "identificado" && !plan?.trim()) throw new ErrorDeNegocio("Escribe el plan de mitigación");
    return this.riesgos.gestionar(id, estado as EstadoRiesgoOp, plan?.trim() || null);
  }
}
