// CAPA 1 · REGLAS DE NEGOCIO — Gestión financiera (RN-07: partida doble).

export interface MovimientoContable {
  debito: number;
  credito: number;
}

export interface VerificacionPartidaDoble {
  debitos: number;
  creditos: number;
  diferencia: number;
  cuadra: boolean;
}

/** RN-07: la suma de débitos debe ser igual a la suma de créditos. */
export function verificarPartidaDoble(lineas: MovimientoContable[]): VerificacionPartidaDoble {
  const centavos = (x: number) => Math.round(Number(x) * 100);
  const deb = lineas.reduce((s, l) => s + centavos(l.debito), 0);
  const cre = lineas.reduce((s, l) => s + centavos(l.credito), 0);
  return { debitos: deb / 100, creditos: cre / 100, diferencia: (deb - cre) / 100, cuadra: deb === cre };
}

/** Plan de cuentas simplificado del prototipo (docs/05, sección 4). */
export const PLAN_DE_CUENTAS: Record<string, string> = {
  "1105 Caja": "Activo",
  "1410 Cartera de créditos": "Activo",
  "2105 Depósitos de ahorro": "Pasivo",
  "2110 Depósitos en cuenta corriente": "Pasivo",
  "2107 Certificados de depósito a término": "Pasivo",
  "2199 Transferencias en tránsito": "Puente",
  "4102 Ingresos por intereses": "Ingreso",
};
