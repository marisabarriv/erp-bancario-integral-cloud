// UC-004 · Constituir y administrar CDT (dominio 1 · Captación). RN-06.
import type { CdtRepository } from "@/application/ports";
import type { Canal, ResultadoOperacion } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { calcularInteresCdt, calcularVencimiento, esPlazoCdtValido } from "@/domain/rules/cdt";
import { validarMonto } from "@/domain/rules/operaciones";

export class Uc004ConstituirCdt {
  constructor(private readonly cdts: CdtRepository) {}

  listar() {
    return this.cdts.listar();
  }

  /** Simulación con la regla de dominio (sin persistir). */
  simular(monto: number, tasaEA: number, plazoDias: number, hoy = new Date()) {
    return { interes: calcularInteresCdt(monto, tasaEA, plazoDias), vencimiento: calcularVencimiento(hoy, plazoDias) };
  }

  async ejecutar(cuentaId: string, monto: number, tasaEA: number, plazoDias: number, canal: Canal): Promise<ResultadoOperacion> {
    const v = validarMonto(monto);
    if (!v.ok) throw new ErrorDeNegocio(v.motivo!);
    if (!esPlazoCdtValido(plazoDias)) throw new ErrorDeNegocio("Plazo inválido (90, 180, 360 o 540 días)");
    if (!(tasaEA > 0 && tasaEA < 1)) throw new ErrorDeNegocio("La tasa EA debe estar entre 0 % y 100 %");
    return this.cdts.constituir(cuentaId, monto, tasaEA, plazoDias, canal);
  }
}
