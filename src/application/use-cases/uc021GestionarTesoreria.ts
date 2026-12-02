// UC-021 · Gestionar tesorería (dominio 5 · Gestión financiera): posición de liquidez, encaje,
// brecha de liquidez por bandas e inversión de excedentes.
import type { TesoreriaRepository } from "@/application/ports";
import { ErrorDeNegocio } from "@/domain/errors";
import { brechaLiquidez, indicadoresLiquidez, validarInversion } from "@/domain/rules";

export class Uc021GestionarTesoreria {
  constructor(private readonly tesoreria: TesoreriaRepository) {}

  async tablero() {
    const [posicion, bandas, operaciones] = await Promise.all([
      this.tesoreria.posicion(),
      this.tesoreria.bandasLiquidez(),
      this.tesoreria.operaciones(),
    ]);
    return { posicion, indicadores: indicadoresLiquidez(posicion), brecha: brechaLiquidez(bandas), operaciones };
  }

  async invertir(instrumento: string, monto: number, tasaEa: number, plazoDias: number) {
    if (!instrumento.trim()) throw new ErrorDeNegocio("Indica el instrumento de inversión");
    if (!(tasaEa >= 0 && tasaEa < 1)) throw new ErrorDeNegocio("La tasa EA debe estar entre 0 % y 100 %");
    if (!Number.isInteger(plazoDias) || plazoDias < 1 || plazoDias > 3650) {
      throw new ErrorDeNegocio("El plazo va de 1 a 3.650 días");
    }
    const motivo = validarInversion(monto, await this.tesoreria.posicion());
    if (motivo) throw new ErrorDeNegocio(motivo);
    return this.tesoreria.invertir(instrumento.trim(), monto, tasaEa, plazoDias);
  }

  redimir(operacionId: string) {
    return this.tesoreria.redimir(operacionId);
  }
}
