// UC-023 · Conciliar operaciones (dominio 6 · Operaciones): compara los auxiliares (cuentas, CDT,
// cuotas, inversiones) con el libro mayor y deja el resultado registrado y auditado.
import type { ConciliacionRepository } from "@/application/ports";

export class Uc023ConciliarOperaciones {
  constructor(private readonly conciliaciones: ConciliacionRepository) {}

  async consultar(id?: string) {
    const historial = await this.conciliaciones.historial(20);
    const actual = historial.find((c) => c.id === id) ?? historial[0] ?? null;
    const partidas = actual ? await this.conciliaciones.partidas(actual.id) : [];
    return { historial, actual, partidas };
  }

  ejecutar() {
    return this.conciliaciones.ejecutar();
  }
}
