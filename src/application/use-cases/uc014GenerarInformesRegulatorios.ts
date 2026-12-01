// UC-014 · Generar informes regulatorios (dominio 9 · Gobierno). RF-18: operaciones >= 10 M y resumen de cartera.
import type { AnaliticaRepository } from "@/application/ports";
import { UMBRAL_AML } from "@/domain/rules/operaciones";

export class Uc014GenerarInformesRegulatorios {
  constructor(private readonly analitica: AnaliticaRepository) {}

  async operacionesReportables() {
    const filas = await this.analitica.informeRegulatorio();
    return filas.filter((f) => Number(f.monto) >= UMBRAL_AML);
  }

  resumenCartera() {
    return this.analitica.creditosPorLinea();
  }
}
