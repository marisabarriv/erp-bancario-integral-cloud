// UC-005 · Consultar saldos y movimientos (dominio 1 · Captación). RF-07: el cliente solo ve lo suyo (RLS).
import type { CuentaRepository } from "@/application/ports";

export const TAMANO_PAGINA = 20; // RNF-08

export class Uc005ConsultarSaldosYMovimientos {
  constructor(private readonly cuentas: CuentaRepository) {}

  cuentasVisibles(clienteId?: string) {
    return this.cuentas.listar(clienteId ? { clienteId } : undefined);
  }

  cuenta(id: string) {
    return this.cuentas.obtener(id);
  }

  movimientos(cuentaId: string, pagina = 1) {
    return this.cuentas.movimientos(cuentaId, Math.max(1, pagina), TAMANO_PAGINA);
  }
}
