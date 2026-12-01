// UC-003 · Abrir cuenta corriente (dominio 1 · Captación). RN-02: requiere KYC aprobado.
import type { CuentaRepository } from "@/application/ports";

export class Uc003AbrirCuentaCorriente {
  constructor(private readonly cuentas: CuentaRepository) {}

  ejecutar(clienteId: string, oficinaId: string | null): Promise<string> {
    return this.cuentas.abrir(clienteId, "corriente", oficinaId);
  }
}
