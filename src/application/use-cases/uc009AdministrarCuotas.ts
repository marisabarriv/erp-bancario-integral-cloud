// UC-009 · Administrar cuotas y amortizaciones (dominio 2 · Colocación).
import type { CreditoRepository } from "@/application/ports";

export class Uc009AdministrarCuotas {
  constructor(private readonly creditos: CreditoRepository) {}

  listarCreditos() {
    return this.creditos.listar();
  }

  async detalle(creditoId: string) {
    const [credito, cuotas] = await Promise.all([this.creditos.obtener(creditoId), this.creditos.cuotas(creditoId)]);
    const pagadas = cuotas.filter((c) => c.estado === "pagada");
    const resumen = {
      total: cuotas.length,
      pagadas: pagadas.length,
      capitalPagado: pagadas.reduce((s, c) => s + Number(c.capital), 0),
      saldoPendiente: cuotas.filter((c) => c.estado === "pendiente").reduce((s, c) => s + Number(c.capital), 0),
      proxima: cuotas.find((c) => c.estado === "pendiente") ?? null,
    };
    return { credito, cuotas, resumen };
  }
}
