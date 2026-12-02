// CAPA 1 · REGLAS DE NEGOCIO — Modelos predictivos (dominio 8, BI y analítica).
// 1) Probabilidad de incumplimiento (PD) con un modelo logístico de scoring.
// 2) Pérdida esperada (Basilea): PE = PD × LGD × EAD.
// 3) Calificación por altura de mora (Superfinanciera: A a E).
// 4) Pronóstico del recaudo de la cartera ajustado por PD y regresión lineal para series.
import type { CreditoRiesgo, CuotaProgramada, TipoCredito } from "../entities";

/** Coeficientes del modelo logístico (calibrados para la demo; en producción se estiman con históricos). */
export const COEFICIENTES_PD = {
  intercepto: -3.0,
  /** por cada 100 puntos de score sobre 700 */
  score: -0.8,
  /** por unidad de endeudamiento (cuota / ingresos) */
  endeudamiento: 3.0,
  /** por cada 30 días de mora (hasta 90) */
  mora: 1.1,
  /** por cada 12 meses de plazo */
  plazo: 0.08,
} as const;

/** Score que se asume si el crédito aún no ha sido evaluado. */
export const SCORE_NEUTRO = 700;

/** LGD: pérdida dado el incumplimiento según la garantía de la línea. */
export const LGD_POR_LINEA: Record<TipoCredito, number> = {
  hipotecario: 0.25,
  vehicular: 0.45,
  educativo: 0.65,
  libre_inversion: 0.75,
};

export type CalificacionRiesgo = "A" | "B" | "C" | "D" | "E";

const r2 = (x: number) => Math.round((x + Number.EPSILON) * 100) / 100;
const sigmoide = (z: number) => 1 / (1 + Math.exp(-z));

export interface VariablesPd {
  score: number | null;
  cuota: number;
  ingresosMensuales: number;
  diasMora: number;
  plazoMeses: number;
}

export interface ResultadoPd {
  pd: number;
  z: number;
  endeudamiento: number;
  contribuciones: { variable: string; aporte: number }[];
}

/** PD = 1 / (1 + e^−z), con z = β0 + β1·(score−700)/100 + β2·cuota/ingresos + β3·min(mora,90)/30 + β4·plazo/12 */
export function probabilidadIncumplimiento(v: VariablesPd): ResultadoPd {
  const b = COEFICIENTES_PD;
  const endeudamiento = v.ingresosMensuales > 0 ? v.cuota / v.ingresosMensuales : 1;
  const contribuciones = [
    { variable: "Score", aporte: (b.score * ((v.score ?? SCORE_NEUTRO) - SCORE_NEUTRO)) / 100 },
    { variable: "Endeudamiento", aporte: b.endeudamiento * Math.min(endeudamiento, 2) },
    { variable: "Mora", aporte: (b.mora * Math.min(Math.max(v.diasMora, 0), 90)) / 30 },
    { variable: "Plazo", aporte: (b.plazo * v.plazoMeses) / 12 },
  ];
  const z = b.intercepto + contribuciones.reduce((s, c) => s + c.aporte, 0);
  return { pd: sigmoide(z), z, endeudamiento, contribuciones };
}

/** Pérdida esperada = PD × LGD × EAD. */
export function perdidaEsperada(pd: number, lgd: number, ead: number): number {
  return r2(pd * lgd * ead);
}

/** Calificación por días de mora (cartera de consumo). */
export function calificacionPorMora(diasMora: number): CalificacionRiesgo {
  if (diasMora <= 30) return "A";
  if (diasMora <= 60) return "B";
  if (diasMora <= 90) return "C";
  if (diasMora <= 180) return "D";
  return "E";
}

export interface EvaluacionCredito extends CreditoRiesgo {
  pd: number;
  lgd: number;
  ead: number;
  perdidaEsperada: number;
  calificacion: CalificacionRiesgo;
  endeudamiento: number;
}

/** Aplica el modelo a cada crédito de la cartera. */
export function evaluarCartera(creditos: CreditoRiesgo[]): EvaluacionCredito[] {
  return creditos.map((c) => {
    const { pd, endeudamiento } = probabilidadIncumplimiento({
      score: c.score,
      cuota: c.cuota_estimada ?? 0,
      ingresosMensuales: c.ingresos_mensuales,
      diasMora: c.dias_mora,
      plazoMeses: c.plazo_meses,
    });
    const lgd = LGD_POR_LINEA[c.tipo];
    const ead = c.saldo_capital;
    return { ...c, pd, lgd, ead, perdidaEsperada: perdidaEsperada(pd, lgd, ead), calificacion: calificacionPorMora(c.dias_mora), endeudamiento };
  });
}

export interface ResumenRiesgoCartera {
  exposicion: number;
  perdidaEsperada: number;
  pdPromedioPonderada: number;
  /** Pérdida esperada / exposición */
  tasaPerdida: number;
}

export function resumenRiesgoCartera(evaluados: EvaluacionCredito[]): ResumenRiesgoCartera {
  const exposicion = evaluados.reduce((s, e) => s + e.ead, 0);
  const pe = evaluados.reduce((s, e) => s + e.perdidaEsperada, 0);
  const pdPond = exposicion > 0 ? evaluados.reduce((s, e) => s + e.pd * e.ead, 0) / exposicion : 0;
  return { exposicion: r2(exposicion), perdidaEsperada: r2(pe), pdPromedioPonderada: pdPond, tasaPerdida: exposicion > 0 ? pe / exposicion : 0 };
}

export interface MesRecaudo {
  mes: string;
  programado: number;
  esperado: number;
}

/**
 * Pronóstico del recaudo: cuotas programadas por mes (las vencidas se suman al primer mes) y
 * recaudo esperado = programado × (1 − PD del crédito).
 */
export function pronosticarRecaudo(
  cuotas: CuotaProgramada[],
  pdPorCredito: Record<string, number>,
  desde: Date,
  meses = 6,
): MesRecaudo[] {
  const base = desde.getFullYear() * 12 + desde.getMonth();
  const filas: MesRecaudo[] = Array.from({ length: meses }, (_, k) => {
    const n = base + k;
    return { mes: `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, "0")}`, programado: 0, esperado: 0 };
  });
  for (const q of cuotas) {
    const [a, m] = q.fecha_vencimiento.split("-").map(Number);
    const k = Math.max(0, a * 12 + (m - 1) - base);
    if (k >= meses) continue;
    const pd = pdPorCredito[q.credito_id] ?? 0;
    filas[k].programado += q.valor;
    filas[k].esperado += q.valor * (1 - pd);
  }
  return filas.map((f) => ({ ...f, programado: r2(f.programado), esperado: r2(f.esperado) }));
}

/** Regresión lineal por mínimos cuadrados sobre y[0..n-1] (x = 0, 1, 2…). */
export function regresionLineal(y: number[]): { pendiente: number; intercepto: number; r2: number } {
  const n = y.length;
  if (n === 0) return { pendiente: 0, intercepto: 0, r2: 0 };
  if (n === 1) return { pendiente: 0, intercepto: y[0], r2: 0 };
  const mx = (n - 1) / 2;
  const my = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  y.forEach((v, x) => {
    sxy += (x - mx) * (v - my);
    sxx += (x - mx) ** 2;
    syy += (v - my) ** 2;
  });
  const pendiente = sxy / sxx;
  const intercepto = my - pendiente * mx;
  return { pendiente, intercepto, r2: syy === 0 ? 1 : (sxy * sxy) / (sxx * syy) };
}

/** Proyecta los próximos k valores de la serie con la recta de regresión (sin valores negativos). */
export function pronosticarSerie(y: number[], k: number): number[] {
  const { pendiente, intercepto } = regresionLineal(y);
  return Array.from({ length: k }, (_, i) => Math.max(0, r2(intercepto + pendiente * (y.length + i))));
}
