// UC-002 · Abrir cuenta de ahorro (dominio 1 · Captación). RN-02: requiere KYC aprobado.
import type { CuentaRepository } from "@/application/ports";

export class Uc002AbrirCuentaAhorro {
  constructor(private readonly cuentas: CuentaRepository) {}

  ejecutar(clienteId: string, oficinaId: string | null): Promise<string> {
    return this.cuentas.abrir(clienteId, "ahorro", oficinaId);
  }
}
