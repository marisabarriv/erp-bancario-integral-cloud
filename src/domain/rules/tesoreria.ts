// CAPA 1 · REGLAS DE NEGOCIO — Tesorería y presupuesto (dominio 5, gestión financiera).
import type { BandaLiquidez, PosicionTesoreria } from "../entities";

/** Encaje legal sobre depósitos a la vista (ahorro y corriente). Igual que encaje_requerido() en SQL. */
export const ENCAJE_VISTA = 0.08;
/** Encaje legal sobre CDT. */
export const ENCAJE_CDT = 0.035;

const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

/** RN-T1: encaje requerido = 8 % de los depósitos a la vista + 3,5 % de los CDT. */
export function calcularEncaje(p: Pick<PosicionTesoreria, "depositos_ahorro" | "depositos_corriente" | "depositos_cdt">): number {
  return r2(ENCAJE_VISTA * (p.depositos_ahorro + p.depositos_corriente) + ENCAJE_CDT * p.depositos_cdt);
}

export interface IndicadoresLiquidez {
  depositosTotales: number;
  encajeRequerido: number;
  /** Caja disponible por encima del encaje: lo que la tesorería puede invertir. */
  excedente: number;
  /** Caja / encaje requerido (≥ 1 cumple el encaje). */
  coberturaEncaje: number;
  /** (Caja + inversiones) / depósitos: activos líquidos frente a pasivos con el público. */
  indiceLiquidez: number;
  /** Cartera / depósitos: cuánto de lo captado está colocado. */
  relacionCarteraDepositos: number;
  cumpleEncaje: boolean;
}

export function indicadoresLiquidez(p: PosicionTesoreria): IndicadoresLiquidez {
  const depositosTotales = p.depositos_ahorro + p.depositos_corriente + p.depositos_cdt;
  const encajeRequerido = calcularEncaje(p);
  return {
    depositosTotales,
    encajeRequerido,
    excedente: r2(Math.max(0, p.caja - encajeRequerido)),
    coberturaEncaje: encajeRequerido > 0 ? p.caja / encajeRequerido : 0,
    indiceLiquidez: depositosTotales > 0 ? (p.caja + p.inversiones) / depositosTotales : 0,
    relacionCarteraDepositos: depositosTotales > 0 ? p.cartera / depositosTotales : 0,
    cumpleEncaje: p.caja >= encajeRequerido,
  };
}

/** RN-T1: no se puede invertir por debajo del encaje. Devuelve el motivo del rechazo o null. */
export function validarInversion(monto: number, p: PosicionTesoreria): string | null {
  if (!(monto > 0)) return "El monto debe ser mayor que 0";
  const { encajeRequerido } = indicadoresLiquidez(p);
  if (p.caja - monto < encajeRequerido) return "Excede el excedente de liquidez: la caja no cubriría el encaje";
  return null;
}

/** Rendimiento de una inversión a tasa efectiva anual por los días transcurridos. */
export function rendimientoInversion(monto: number, tasaEa: number, dias: number): number {
  return r2(monto * (Math.pow(1 + tasaEa, dias / 365) - 1));
}

export interface BandaConBrecha extends BandaLiquidez {
  brecha: number;
  acumulada: number;
}

/** Brecha de liquidez: entradas − salidas por banda y acumulada (base del IRL). */
export function brechaLiquidez(bandas: BandaLiquidez[]): BandaConBrecha[] {
  let acumulada = 0;
  return [...bandas]
    .sort((a, b) => a.banda - b.banda)
    .map((b) => {
      const brecha = r2(b.entradas - b.salidas);
      acumulada = r2(acumulada + brecha);
      return { ...b, brecha, acumulada };
    });
}

// ---------- Presupuesto ----------
export type SemaforoPresupuesto = "verde" | "ambar" | "rojo";

export interface EjecucionPresupuestal {
  porcentaje: number;
  desviacion: number;
  semaforo: SemaforoPresupuesto;
}

/** Ejecución = ejecutado / planeado. Semáforo: ≥ 90 % verde, 70 a 90 % ámbar, < 70 % rojo. */
export function ejecucionPresupuestal(planeado: number, ejecutado: number): EjecucionPresupuestal {
  const porcentaje = planeado > 0 ? ejecutado / planeado : ejecutado > 0 ? 1 : 0;
  const semaforo: SemaforoPresupuesto = porcentaje >= 0.9 ? "verde" : porcentaje >= 0.7 ? "ambar" : "rojo";
  return { porcentaje, desviacion: r2(ejecutado - planeado), semaforo };
}

/** Periodo presupuestal AAAA-MM válido. */
export function esPeriodoValido(periodo: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo);
}
