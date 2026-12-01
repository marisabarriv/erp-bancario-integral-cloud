// CAPA 1 · REGLAS DE NEGOCIO — CDT (RN-06).

/** RN-06: plazos permitidos en días. */
export const PLAZOS_CDT = [90, 180, 360, 540] as const;
export type PlazoCdt = (typeof PLAZOS_CDT)[number];

/** Tasas efectivas anuales sugeridas por plazo (parámetro comercial del prototipo). */
export const TASA_EA_SUGERIDA: Record<PlazoCdt, number> = {
  90: 0.095,
  180: 0.1,
  360: 0.105,
  540: 0.11,
};

export function esPlazoCdtValido(dias: number): dias is PlazoCdt {
  return (PLAZOS_CDT as readonly number[]).includes(dias);
}

/** RN-06: interés = monto · ((1+EA)^(días/360) − 1), redondeado a 2 decimales. */
export function calcularInteresCdt(monto: number, tasaEA: number, dias: number): number {
  const interes = monto * (Math.pow(1 + tasaEA, dias / 360) - 1);
  return Math.round((interes + Number.EPSILON) * 100) / 100;
}

/** Fecha de vencimiento (fecha de inicio + días), en formato AAAA-MM-DD. */
export function calcularVencimiento(fechaInicio: Date, dias: number): string {
  const f = new Date(Date.UTC(fechaInicio.getUTCFullYear(), fechaInicio.getUTCMonth(), fechaInicio.getUTCDate()));
  f.setUTCDate(f.getUTCDate() + dias);
  return f.toISOString().slice(0, 10);
}
