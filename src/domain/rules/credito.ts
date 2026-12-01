// CAPA 1 · REGLAS DE NEGOCIO — Colocación y riesgo crediticio (RN-03, RN-04).
import type { TipoCredito } from "../entities/tipos";

/** RN-03: tasas mensuales por línea de crédito. */
export const TASA_MENSUAL_POR_LINEA: Record<TipoCredito, number> = {
  hipotecario: 0.01,
  vehicular: 0.014,
  educativo: 0.011,
  libre_inversion: 0.019,
};

export const PLAZO_MINIMO_MESES = 6;
export const PLAZO_MAXIMO_MESES = 360;
/** RN-04: score mínimo de aprobación. */
export const SCORE_MINIMO = 600;
/** RN-04: por encima de este monto aprueba el gerente (comité). */
export const MONTO_COMITE = 200_000_000;

const redondear2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;

/** RN-03: cuota del sistema francés. cuota = P·i / (1 − (1+i)^−n) */
export function calcularCuotaFrances(monto: number, tasaMensual: number, plazoMeses: number): number {
  if (monto <= 0 || plazoMeses <= 0) return 0;
  if (tasaMensual === 0) return redondear2(monto / plazoMeses);
  return redondear2((monto * tasaMensual) / (1 - Math.pow(1 + tasaMensual, -plazoMeses)));
}

export interface FilaAmortizacion {
  numero: number;
  capital: number;
  interes: number;
  valor: number;
  saldoDespues: number;
}

/** Tabla de amortización francesa (misma lógica que desembolsar_credito en SQL). */
export function generarTablaAmortizacion(monto: number, tasaMensual: number, plazoMeses: number): FilaAmortizacion[] {
  const cuota = calcularCuotaFrances(monto, tasaMensual, plazoMeses);
  const filas: FilaAmortizacion[] = [];
  let saldo = monto;
  for (let k = 1; k <= plazoMeses; k++) {
    const interes = redondear2(saldo * tasaMensual);
    const capital = k === plazoMeses ? saldo : redondear2(cuota - interes);
    saldo = redondear2(saldo - capital);
    filas.push({ numero: k, capital, interes, valor: redondear2(capital + interes), saldoDespues: saldo });
  }
  return filas;
}

export interface DatosScore {
  kycAprobado: boolean;
  ingresosMensuales: number;
  cuotaEstimada: number;
  saldoDepositos: number;
  monto: number;
}

export interface DesgloseScore {
  base: number;
  kyc: number;
  capacidadPago: number;
  respaldo: number;
  total: number;
  aprobable: boolean;
}

/** RN-04: score de 0 a 1000 (misma fórmula que score_credito en SQL). */
export function scoreCredito(d: DatosScore): DesgloseScore {
  const base = 400;
  const kyc = d.kycAprobado ? 100 : 0;
  const capacidadPago =
    d.ingresosMensuales > 0
      ? Math.max(0, Math.min(300, 300 * (1 - d.cuotaEstimada / d.ingresosMensuales / 0.4)))
      : 0;
  const respaldo = d.monto > 0 ? Math.min(200, (200 * d.saldoDepositos) / d.monto) : 0;
  const total = Math.min(1000, Math.round(base + kyc + capacidadPago + respaldo));
  return { base, kyc, capacidadPago, respaldo, total, aprobable: total >= SCORE_MINIMO };
}

/** RN-04: los créditos por encima de 200.000.000 requieren aprobación del gerente. */
export function requiereComite(monto: number): boolean {
  return monto > MONTO_COMITE;
}

/** RF-11: monto > 0 y plazo entre 6 y 360 meses. Devuelve la lista de errores. */
export function validarSolicitudCredito(monto: number, plazoMeses: number): string[] {
  const errores: string[] = [];
  if (!Number.isFinite(monto) || monto <= 0) errores.push("El monto debe ser mayor que 0");
  if (!Number.isInteger(plazoMeses) || plazoMeses < PLAZO_MINIMO_MESES || plazoMeses > PLAZO_MAXIMO_MESES)
    errores.push(`El plazo debe estar entre ${PLAZO_MINIMO_MESES} y ${PLAZO_MAXIMO_MESES} meses`);
  return errores;
}
