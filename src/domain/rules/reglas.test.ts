// Pruebas unitarias de las reglas de dominio (RNF-10). Los valores esperados son los que
// devuelven las funciones SQL equivalentes (cuota_francesa, score_credito, constituir_cdt).
import { describe, expect, it } from "vitest";
import {
  calcularCuotaFrances,
  generarTablaAmortizacion,
  requiereComite,
  scoreCredito,
  TASA_MENSUAL_POR_LINEA,
  validarSolicitudCredito,
} from "./credito";
import {
  bloqueaOperacion,
  esFraudePorFrecuencia,
  esOperacionAML,
  estadoDePasos,
  validarCanal,
  validarMonto,
  validarSaldoSuficiente,
} from "./operaciones";
import { calcularInteresCdt, calcularVencimiento, esPlazoCdtValido } from "./cdt";
import { verificarPartidaDoble } from "./contabilidad";
import { esPersonal, puede } from "./autorizacion";

describe("RN-03 · cuota del sistema francés", () => {
  it("libre inversión 10.000.000 a 24 meses al 1,9 % mensual = 522.740,64 (igual que SQL)", () => {
    expect(calcularCuotaFrances(10_000_000, TASA_MENSUAL_POR_LINEA.libre_inversion, 24)).toBe(522740.64);
  });
  it("tasa 0 reparte el capital en partes iguales", () => {
    expect(calcularCuotaFrances(1_200_000, 0, 12)).toBe(100000);
  });
  it("monto o plazo inválidos dan 0", () => {
    expect(calcularCuotaFrances(0, 0.01, 12)).toBe(0);
    expect(calcularCuotaFrances(1000, 0.01, 0)).toBe(0);
  });
});

describe("RF-13 · tabla de amortización", () => {
  const tabla = generarTablaAmortizacion(10_000_000, 0.019, 24);
  it("genera una fila por mes", () => expect(tabla).toHaveLength(24));
  it("la suma de los capitales es igual al monto", () => {
    const suma = tabla.reduce((s, f) => s + Math.round(f.capital * 100), 0) / 100;
    expect(suma).toBe(10_000_000);
  });
  it("el saldo final queda en 0", () => expect(tabla.at(-1)!.saldoDespues).toBe(0));
  it("cuota = capital + interés en cada fila", () => {
    for (const f of tabla) expect(Math.round((f.capital + f.interes) * 100)).toBe(Math.round(f.valor * 100));
  });
});

describe("RN-04 · score de crédito", () => {
  it("caso de la demo (Ana Gómez) = 895 y es aprobable (igual que SQL)", () => {
    const s = scoreCredito({
      kycAprobado: true,
      ingresosMensuales: 6_000_000,
      cuotaEstimada: 522740.64,
      saldoDepositos: 8_000_000,
      monto: 10_000_000,
    });
    expect(s.total).toBe(895);
    expect(s.aprobable).toBe(true);
  });
  it("sin KYC, sin ingresos y sin depósitos queda en 400 (no aprobable)", () => {
    const s = scoreCredito({ kycAprobado: false, ingresosMensuales: 0, cuotaEstimada: 1, saldoDepositos: 0, monto: 1 });
    expect(s.total).toBe(400);
    expect(s.aprobable).toBe(false);
  });
  it("nunca supera 1000 y la capacidad de pago no es negativa", () => {
    const alto = scoreCredito({ kycAprobado: true, ingresosMensuales: 1e9, cuotaEstimada: 1, saldoDepositos: 1e12, monto: 1 });
    expect(alto.total).toBeLessThanOrEqual(1000);
    const sobreendeudado = scoreCredito({ kycAprobado: true, ingresosMensuales: 1, cuotaEstimada: 1e6, saldoDepositos: 0, monto: 1e6 });
    expect(sobreendeudado.capacidadPago).toBe(0);
  });
  it("más de 200.000.000 requiere comité (gerente)", () => {
    expect(requiereComite(200_000_000)).toBe(false);
    expect(requiereComite(200_000_001)).toBe(true);
  });
  it("RF-11 · valida monto y plazo de 6 a 360 meses", () => {
    expect(validarSolicitudCredito(1_000_000, 24)).toEqual([]);
    expect(validarSolicitudCredito(0, 24)).toHaveLength(1);
    expect(validarSolicitudCredito(1_000_000, 5)).toHaveLength(1);
    expect(validarSolicitudCredito(1_000_000, 361)).toHaveLength(1);
  });
});

describe("Operaciones · validarMonto, saldo, AML, fraude y canal", () => {
  it("validarMonto rechaza 0, negativos y NaN", () => {
    expect(validarMonto(100).ok).toBe(true);
    expect(validarMonto(0)).toEqual({ ok: false, motivo: "El monto debe ser mayor que 0" });
    expect(validarMonto(-5).ok).toBe(false);
    expect(validarMonto(Number.NaN).ok).toBe(false);
  });
  it("RN-01 · saldo insuficiente", () => {
    expect(validarSaldoSuficiente(100, 100).ok).toBe(true);
    expect(validarSaldoSuficiente(99, 100)).toEqual({ ok: false, motivo: "Saldo insuficiente" });
  });
  it("RN-05 · umbrales AML", () => {
    expect(esOperacionAML(9_999_999)).toBeNull();
    expect(esOperacionAML(10_000_000)).toBe("medio");
    expect(esOperacionAML(100_000_000)).toBe("alto");
    expect(bloqueaOperacion("medio")).toBe(false);
    expect(bloqueaOperacion("alto")).toBe(true);
  });
  it("RN-05 · más de 5 operaciones en 10 minutos es fraude", () => {
    expect(esFraudePorFrecuencia(5)).toBe(false);
    expect(esFraudePorFrecuencia(6)).toBe(true);
  });
  it("RN-08 · canal inactivo", () => {
    expect(validarCanal(false, "movil")).toEqual({ ok: false, motivo: "Canal movil inactivo" });
  });
  it("flujo de 4 pasos: una rechazada se registra y audita, pero no se contabiliza", () => {
    expect(estadoDePasos("contabilizada")).toEqual({ registrar: "ok", validar: "ok", contabilizar: "ok", auditar: "ok" });
    expect(estadoDePasos("rechazada")).toEqual({ registrar: "ok", validar: "fallo", contabilizar: "omitido", auditar: "ok" });
  });
});

describe("RN-06 · CDT", () => {
  it("1.000.000 al 11 % EA por 180 días = 53.565,38 (igual que SQL)", () => {
    expect(calcularInteresCdt(1_000_000, 0.11, 180)).toBe(53565.38);
  });
  it("solo admite 90, 180, 360 o 540 días", () => {
    expect([90, 180, 360, 540].every(esPlazoCdtValido)).toBe(true);
    expect(esPlazoCdtValido(30)).toBe(false);
  });
  it("calcula el vencimiento", () => {
    expect(calcularVencimiento(new Date("2026-12-01T00:00:00Z"), 90)).toBe("2027-03-01");
  });
});

describe("RN-07 · partida doble", () => {
  it("cuadra cuando débitos = créditos", () => {
    const v = verificarPartidaDoble([
      { debito: 522740.64, credito: 0 },
      { debito: 0, credito: 332740.64 },
      { debito: 0, credito: 190000 },
    ]);
    expect(v.cuadra).toBe(true);
    expect(v.diferencia).toBe(0);
  });
  it("detecta un descuadre", () => {
    expect(verificarPartidaDoble([{ debito: 100, credito: 0 }, { debito: 0, credito: 99.99 }]).cuadra).toBe(false);
  });
});

describe("IAM · autorización por rol", () => {
  it("un cajero no ve contabilidad (RF-01)", () => expect(puede("cajero", "ver_contabilidad")).toBe(false));
  it("el director financiero sí", () => expect(puede("director_financiero", "ver_contabilidad")).toBe(true));
  it("solo admin_ti y oficial_seguridad asignan roles (RF-02)", () => {
    expect(puede("admin_ti", "asignar_rol")).toBe(true);
    expect(puede("oficial_seguridad", "asignar_rol")).toBe(true);
    expect(puede("gerente", "asignar_rol")).toBe(false);
  });
  it("el cliente no es personal del banco", () => {
    expect(esPersonal("cliente")).toBe(false);
    expect(esPersonal("auditor")).toBe(true);
    expect(puede(null, "operar")).toBe(false);
  });
});
