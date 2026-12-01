// UC-017 · Gestionar respaldo y recuperación (dominio 9). Alcance: SIMULADO + exportación de datos a CSV.
import type { GobiernoRepository, TablaExportable } from "@/application/ports";
import { ErrorDeNegocio } from "@/domain/errors";

export const TABLAS_EXPORTABLES: TablaExportable[] = ["clientes", "cuentas", "transacciones", "creditos", "cdts"];

export class Uc017GestionarRespaldo {
  constructor(private readonly gobierno: GobiernoRepository) {}

  exportar(tabla: string) {
    if (!(TABLAS_EXPORTABLES as string[]).includes(tabla)) throw new ErrorDeNegocio("Tabla no exportable");
    return this.gobierno.exportar(tabla as TablaExportable);
  }
}
