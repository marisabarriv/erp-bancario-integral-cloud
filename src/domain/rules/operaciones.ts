// CAPA 1 · REGLAS DE NEGOCIO — Operaciones, AML y fraude (RN-01, RN-05, RN-08).
import type { EstadoTransaccion, NivelAlerta } from "../entities/tipos";

/** RN-05: umbral de reporte AML. */
export const UMBRAL_AML = 10_000_000;
/** RN-05: umbral de retención (alerta de nivel alto que bloquea la operación). */
export const UMBRAL_AML_ALTO = 100_000_000;
/** RN-05: más de 5 operaciones en 10 minutos en la misma cuenta generan alerta de fraude. */
export const MAX_OPERACIONES_VENTANA = 5;
export const VENTANA_FRAUDE_MINUTOS = 10;

export interface Validacion {
  ok: boolean;
  motivo?: string;
}

/** El monto debe ser un número mayor que 0. */
export function validarMonto(monto: number): Validacion {
  if (!Number.isFinite(monto)) return { ok: false, motivo: "El monto no es un número válido" };
  if (monto <= 0) return { ok: false, motivo: "El monto debe ser mayor que 0" };
  return { ok: true };
}

/** RN-01: el saldo nunca queda negativo. */
export function validarSaldoSuficiente(saldo: number, monto: number): Validacion {
  return saldo >= monto ? { ok: true } : { ok: false, motivo: "Saldo insuficiente" };
}

/** RN-05: nivel de alerta AML que genera un monto (null si no genera alerta). */
export function esOperacionAML(monto: number): NivelAlerta | null {
  if (monto >= UMBRAL_AML_ALTO) return "alto";
  if (monto >= UMBRAL_AML) return "medio";
  return null;
}

/** RN-05: la alerta solo bloquea la operación si es de nivel alto. */
export function bloqueaOperacion(nivel: NivelAlerta | null): boolean {
  return nivel === "alto";
}

/** RN-05: fraude por frecuencia (operaciones en la ventana, incluida la actual). */
export function esFraudePorFrecuencia(operacionesEnVentana: number): boolean {
  return operacionesEnVentana > MAX_OPERACIONES_VENTANA;
}

/** RN-08: un canal inactivo rechaza las operaciones. */
export function validarCanal(activo: boolean, canal: string): Validacion {
  return activo ? { ok: true } : { ok: false, motivo: `Canal ${canal} inactivo` };
}

// ---------- Flujo del caso de uso principal (diagrama 10) ----------
export const PASOS_FLUJO = ["registrar", "validar", "contabilizar", "auditar"] as const;
export type PasoFlujo = (typeof PASOS_FLUJO)[number];
export type EstadoPaso = "ok" | "fallo" | "omitido";

/**
 * Estado de cada paso según el estado final de la transacción.
 * Una operación rechazada queda registrada y auditada, pero no se contabiliza.
 */
export function estadoDePasos(estado: EstadoTransaccion): Record<PasoFlujo, EstadoPaso> {
  if (estado === "rechazada") {
    return { registrar: "ok", validar: "fallo", contabilizar: "omitido", auditar: "ok" };
  }
  if (estado === "contabilizada") {
    return { registrar: "ok", validar: "ok", contabilizar: "ok", auditar: "ok" };
  }
  if (estado === "validada") {
    return { registrar: "ok", validar: "ok", contabilizar: "omitido", auditar: "omitido" };
  }
  return { registrar: "ok", validar: "omitido", contabilizar: "omitido", auditar: "omitido" };
}
