// Pruebas de las reglas de los subdominios: tesorería, presupuesto, riesgo operacional,
// expediente digital y modelos predictivos. Los valores coinciden con 08_subdominios.sql.
import { describe, expect, it } from "vitest";
import {
  brechaLiquidez,
  calcularEncaje,
  ejecucionPresupuestal,
  esPeriodoValido,
  indicadoresLiquidez,
  rendimientoInversion,
  validarInversion,
} from "./tesoreria";
import { completitudExpediente, matrizRiesgos, nivelRiesgoOperacional, validarArchivoExpediente } from "./riesgoOperacional";
import {
  calificacionPorMora,
  evaluarCartera,
  perdidaEsperada,
  probabilidadIncumplimiento,
  pronosticarRecaudo,
  pronosticarSerie,
  regresionLineal,
  resumenRiesgoCartera,
} from "./predictivo";
import type { CreditoRiesgo, PosicionTesoreria } from "../entities";

const posicion: PosicionTesoreria = {
  caja: 69_600_000,
  depositos_ahorro: 96_860_201.74,
  depositos_corriente: 19_000_000,
  depositos_cdt: 3_000_000,
  inversiones: 0,
  cartera: 9_250_201.74,
  en_transito: 0,
};

describe("Tesorería", () => {
  it("encaje = 8 % vista + 3,5 % CDT (igual que encaje_requerido() en SQL)", () => {
    expect(calcularEncaje(posicion)).toBe(9_373_816.14);
  });
  it("indicadores de liquidez y excedente invertible", () => {
    const i = indicadoresLiquidez(posicion);
    expect(i.cumpleEncaje).toBe(true);
    expect(i.excedente).toBe(60_226_183.86);
    expect(i.coberturaEncaje).toBeGreaterThan(7);
  });
  it("RN-T1: no se invierte por debajo del encaje", () => {
    expect(validarInversion(60_000_000, posicion)).toBeNull();
    expect(validarInversion(61_000_000, posicion)).toMatch(/encaje/);
    expect(validarInversion(0, posicion)).toMatch(/mayor que 0/);
  });
  it("rendimiento a tasa efectiva anual", () => {
    expect(rendimientoInversion(10_000_000, 0.1, 365)).toBe(1_000_000);
    expect(rendimientoInversion(10_000_000, 0.1, 0)).toBe(0);
  });
  it("brecha de liquidez acumulada por bandas", () => {
    const b = brechaLiquidez([
      { banda: 2, etiqueta: "31-90", entradas: 100, salidas: 300 },
      { banda: 1, etiqueta: "0-30", entradas: 500, salidas: 100 },
    ]);
    expect(b.map((x) => x.acumulada)).toEqual([400, 200]);
    expect(b[1].brecha).toBe(-200);
  });
});

describe("Presupuesto", () => {
  it("semáforo de ejecución", () => {
    expect(ejecucionPresupuestal(100, 95).semaforo).toBe("verde");
    expect(ejecucionPresupuestal(100, 75).semaforo).toBe("ambar");
    expect(ejecucionPresupuestal(100, 30)).toEqual({ porcentaje: 0.3, desviacion: -70, semaforo: "rojo" });
  });
  it("periodo AAAA-MM", () => {
    expect(esPeriodoValido("2026-12")).toBe(true);
    expect(esPeriodoValido("2026-13")).toBe(false);
  });
});

describe("Riesgo operacional y expediente", () => {
  it("severidad = probabilidad × impacto", () => {
    expect(nivelRiesgoOperacional(4, 4)).toEqual({ severidad: 16, nivel: "extremo" });
    expect(nivelRiesgoOperacional(2, 4).nivel).toBe("moderado");
    expect(nivelRiesgoOperacional(1, 2).nivel).toBe("bajo");
    expect(nivelRiesgoOperacional(3, 4).nivel).toBe("alto");
  });
  it("matriz 5×5", () => {
    const m = matrizRiesgos([
      { probabilidad: 3, impacto: 2 },
      { probabilidad: 3, impacto: 2 },
      { probabilidad: 5, impacto: 5 },
    ]);
    expect(m[1][2]).toBe(2);
    expect(m[4][4]).toBe(1);
  });
  it("completitud del expediente según el tipo de cliente", () => {
    const c = completitudExpediente("empresa", [
      { tipo: "rut", estado: "verificado" },
      { tipo: "camara_comercio", estado: "pendiente" },
    ]);
    expect(c.verificados).toEqual(["rut"]);
    expect(c.pendientes).toEqual(["camara_comercio"]);
    expect(c.faltantes).toEqual(["estados_financieros"]);
    expect(c.completo).toBe(false);
    const p = completitudExpediente("persona", [
      { tipo: "cedula", estado: "verificado" },
      { tipo: "certificado_ingresos", estado: "verificado" },
    ]);
    expect(p.completo).toBe(true);
  });
  it("valida formato y tamaño del archivo", () => {
    expect(validarArchivoExpediente("application/pdf", 1000)).toBeNull();
    expect(validarArchivoExpediente("application/zip", 1000)).toMatch(/Formato/);
    expect(validarArchivoExpediente("image/png", 6 * 1024 * 1024)).toMatch(/4 MB/);
  });
});

describe("Modelos predictivos", () => {
  it("PD logística: más mora y endeudamiento elevan la PD", () => {
    const base = { score: 843, cuota: 939_798.26, ingresosMensuales: 6_000_000, diasMora: 0, plazoMeses: 12 };
    const sinMora = probabilidadIncumplimiento(base).pd;
    const conMora = probabilidadIncumplimiento({ ...base, diasMora: 30 }).pd;
    expect(conMora).toBeGreaterThan(sinMora);
    expect(conMora).toBeCloseTo(0.0763, 3);
    expect(probabilidadIncumplimiento({ ...base, cuota: 3_000_000 }).pd).toBeGreaterThan(sinMora);
  });
  it("pérdida esperada = PD × LGD × EAD", () => {
    expect(perdidaEsperada(0.1, 0.75, 1_000_000)).toBe(75_000);
  });
  it("calificación por altura de mora", () => {
    expect([0, 31, 61, 91, 200].map(calificacionPorMora)).toEqual(["A", "B", "C", "D", "E"]);
  });
  it("evalúa la cartera y resume la exposición", () => {
    const c: CreditoRiesgo = {
      id: "1",
      tipo: "libre_inversion",
      estado: "desembolsado",
      monto: 10_000_000,
      plazo_meses: 12,
      tasa_mensual: 0.019,
      cuota_estimada: 939_798.26,
      score: 843,
      titular: "Ana",
      tipo_cliente: "persona",
      ingresos_mensuales: 6_000_000,
      saldo_capital: 9_250_201.74,
      cuotas_pagadas: 1,
      cuotas_vencidas: 1,
      dias_mora: 30,
    };
    const [e] = evaluarCartera([c]);
    expect(e.calificacion).toBe("A");
    expect(e.perdidaEsperada).toBeCloseTo(e.pd * 0.75 * 9_250_201.74, 1);
    const r = resumenRiesgoCartera([e]);
    expect(r.exposicion).toBe(9_250_201.74);
    expect(r.tasaPerdida).toBeCloseTo(e.pd * 0.75, 6);
  });
  it("pronóstico del recaudo ajustado por PD (las vencidas van al primer mes)", () => {
    const f = pronosticarRecaudo(
      [
        { credito_id: "a", fecha_vencimiento: "2026-11-02", valor: 100 },
        { credito_id: "a", fecha_vencimiento: "2026-12-20", valor: 100 },
        { credito_id: "a", fecha_vencimiento: "2027-01-02", valor: 100 },
        { credito_id: "a", fecha_vencimiento: "2028-01-02", valor: 100 },
      ],
      { a: 0.1 },
      new Date(2026, 11, 2),
      3,
    );
    expect(f.map((x) => x.mes)).toEqual(["2026-12", "2027-01", "2027-02"]);
    expect(f[0]).toEqual({ mes: "2026-12", programado: 200, esperado: 180 });
    expect(f[1].esperado).toBe(90);
    expect(f[2].programado).toBe(0);
  });
  it("regresión lineal y pronóstico de una serie", () => {
    const r = regresionLineal([2, 4, 6, 8]);
    expect(r.pendiente).toBeCloseTo(2);
    expect(r.intercepto).toBeCloseTo(2);
    expect(r.r2).toBeCloseTo(1);
    expect(pronosticarSerie([2, 4, 6, 8], 2)).toEqual([10, 12]);
    expect(pronosticarSerie([5], 2)).toEqual([5, 5]);
  });
});
