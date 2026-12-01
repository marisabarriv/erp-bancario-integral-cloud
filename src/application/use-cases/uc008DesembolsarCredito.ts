// UC-008 · Desembolsar crédito (dominio 2 · Colocación): abono + tabla de amortización francesa.
import type { CreditoRepository } from "@/application/ports";
import type { Canal, ResultadoOperacion } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";

export class Uc008DesembolsarCredito {
  constructor(private readonly creditos: CreditoRepository) {}

  async ejecutar(creditoId: string, canal: Canal): Promise<ResultadoOperacion> {
    const credito = await this.creditos.obtener(creditoId);
    if (!credito) throw new ErrorDeNegocio("Crédito inexistente");
    if (credito.estado !== "aprobado") throw new ErrorDeNegocio("El crédito debe estar aprobado para desembolsarlo");
    return this.creditos.desembolsar(creditoId, canal);
  }
}
