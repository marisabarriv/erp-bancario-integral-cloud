// UC-012 · Gestionar contabilidad bancaria (dominio 5 · Gestión financiera). RN-07: partida doble.
import type { ContabilidadRepository } from "@/application/ports";
import { PLAN_DE_CUENTAS, verificarPartidaDoble } from "@/domain/rules/contabilidad";
import { TAMANO_PAGINA } from "./uc005ConsultarSaldosYMovimientos";

export class Uc012GestionarContabilidad {
  constructor(private readonly contabilidad: ContabilidadRepository) {}

  async balance() {
    const lineas = await this.contabilidad.balance();
    const verificacion = verificarPartidaDoble(
      lineas.map((l) => ({ debito: Number(l.debitos), credito: Number(l.creditos) })),
    );
    return {
      lineas: lineas.map((l) => ({ ...l, naturaleza: PLAN_DE_CUENTAS[l.cuenta_contable] ?? "—" })),
      verificacion,
    };
  }

  libro(pagina = 1) {
    return this.contabilidad.asientos(Math.max(1, pagina), TAMANO_PAGINA);
  }
}
