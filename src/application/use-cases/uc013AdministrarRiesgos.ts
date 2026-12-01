// UC-013 · Administrar riesgos financieros (dominio 4 · Riesgos): bandeja de alertas AML y fraude.
import type { RiesgoRepository } from "@/application/ports";
import { ErrorDeNegocio } from "@/domain/errors";

export class Uc013AdministrarRiesgos {
  constructor(private readonly riesgos: RiesgoRepository) {}

  bandeja(estado?: "abierta" | "cerrada") {
    return this.riesgos.alertas(estado);
  }

  cerrar(alertaId: string, nota: string) {
    if (!nota.trim()) throw new ErrorDeNegocio("Escribe una nota de cierre");
    return this.riesgos.cerrar(alertaId, nota.trim());
  }
}
