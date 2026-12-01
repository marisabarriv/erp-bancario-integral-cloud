// UC-019 · Gestionar auditoría y trazabilidad (dominio 9). RF-17: bitácora y stream de eventos.
import type { FiltroAuditoria, GobiernoRepository } from "@/application/ports";
import { TAMANO_PAGINA } from "./uc005ConsultarSaldosYMovimientos";

export class Uc019GestionarAuditoria {
  constructor(private readonly gobierno: GobiernoRepository) {}

  bitacora(filtro: FiltroAuditoria, pagina = 1) {
    return this.gobierno.auditoria(filtro, Math.max(1, pagina), TAMANO_PAGINA);
  }

  eventos(limite = 50) {
    return this.gobierno.eventos(limite);
  }
}
