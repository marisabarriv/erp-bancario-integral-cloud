// UC-011 · Gestionar cartera y cobranza (dominio 2 · Colocación). RF-15.
import type { CreditoRepository, FiltroCartera } from "@/application/ports";

export class Uc011GestionarCartera {
  constructor(private readonly creditos: CreditoRepository) {}

  async consultar(filtro: FiltroCartera = "pendiente", hoy = new Date()) {
    const cuotas = await this.creditos.cartera(filtro);
    const fechaHoy = hoy.toISOString().slice(0, 10);
    const filas = cuotas.map((c) => ({ ...c, vencida: c.estado === "pendiente" && c.fecha_vencimiento < fechaHoy }));
    return {
      filas,
      totalCapital: filas.reduce((s, c) => s + Number(c.capital), 0),
      vencidas: filas.filter((c) => c.vencida).length,
    };
  }
}
