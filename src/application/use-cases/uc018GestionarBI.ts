// UC-018 · Gestionar Data Lake y BI (dominio 8 · BI y analítica). RF-16.
import type { AnaliticaRepository } from "@/application/ports";

export class Uc018GestionarBI {
  constructor(private readonly analitica: AnaliticaRepository) {}

  kpis() {
    return this.analitica.kpis();
  }

  async tablero() {
    const [kpis, porCanal, porDia, porLinea] = await Promise.all([
      this.analitica.kpis(),
      this.analitica.operacionesPorCanal(),
      this.analitica.operacionesPorDia(),
      this.analitica.creditosPorLinea(),
    ]);
    // Agrega los créditos por línea (la vista viene por línea y estado).
    const lineas = new Map<string, { tipo: string; creditos: number; monto: number }>();
    for (const f of porLinea) {
      const actual = lineas.get(f.tipo) ?? { tipo: f.tipo, creditos: 0, monto: 0 };
      actual.creditos += Number(f.creditos);
      actual.monto += Number(f.monto);
      lineas.set(f.tipo, actual);
    }
    return { kpis, porCanal, porDia, porLinea: [...lineas.values()], porLineaYEstado: porLinea };
  }
}
