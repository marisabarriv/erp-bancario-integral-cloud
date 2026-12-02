// UC-022 · Gestionar presupuesto (dominio 5 · Gestión financiera): planeado vs. ejecutado,
// con el ejecutado tomado del libro mayor.
import type { PresupuestoRepository } from "@/application/ports";
import { ErrorDeNegocio } from "@/domain/errors";
import { ejecucionPresupuestal, esPeriodoValido } from "@/domain/rules";

export class Uc022GestionarPresupuesto {
  constructor(private readonly presupuesto: PresupuestoRepository) {}

  async consultar(periodo: string) {
    if (!esPeriodoValido(periodo)) throw new ErrorDeNegocio("Periodo inválido: usa AAAA-MM");
    const [rubros, periodos] = await Promise.all([this.presupuesto.ejecucion(periodo), this.presupuesto.periodos()]);
    const filas = rubros.map((r) => ({ ...r, ...ejecucionPresupuestal(r.monto_planeado, r.monto_ejecutado) }));
    const planeado = filas.reduce((s, f) => s + f.monto_planeado, 0);
    const ejecutado = filas.reduce((s, f) => s + f.monto_ejecutado, 0);
    return { filas, periodos, total: { planeado, ejecutado, ...ejecucionPresupuestal(planeado, ejecutado) } };
  }

  definir(periodo: string, cuentaContable: string, rubro: string, monto: number) {
    if (!esPeriodoValido(periodo)) throw new ErrorDeNegocio("Periodo inválido: usa AAAA-MM");
    if (!cuentaContable.trim()) throw new ErrorDeNegocio("Elige la cuenta contable");
    if (!(monto >= 0)) throw new ErrorDeNegocio("El monto planeado no puede ser negativo");
    return this.presupuesto.definir(periodo, cuentaContable, rubro.trim(), monto);
  }
}
