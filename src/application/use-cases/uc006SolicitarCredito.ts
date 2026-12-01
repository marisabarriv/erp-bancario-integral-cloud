// UC-006 · Solicitar crédito (dominio 2 · Colocación). RF-11 y RN-03.
import type { CreditoRepository, DatosSolicitudCredito } from "@/application/ports";
import type { TipoCredito } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { calcularCuotaFrances, TASA_MENSUAL_POR_LINEA, validarSolicitudCredito } from "@/domain/rules/credito";

export class Uc006SolicitarCredito {
  constructor(private readonly creditos: CreditoRepository) {}

  /** Simulador de cuota francesa (regla de la Capa 1). */
  simular(tipo: TipoCredito, monto: number, plazoMeses: number) {
    const tasa = TASA_MENSUAL_POR_LINEA[tipo];
    const cuota = calcularCuotaFrances(monto, tasa, plazoMeses);
    return { tasa, cuota, totalPagado: Math.round(cuota * plazoMeses * 100) / 100 };
  }

  async ejecutar(datos: DatosSolicitudCredito): Promise<string> {
    const errores = validarSolicitudCredito(datos.monto, datos.plazoMeses);
    if (errores.length) throw new ErrorDeNegocio(errores.join(". "));
    if (!datos.cuentaDesembolsoId) throw new ErrorDeNegocio("Selecciona la cuenta de desembolso");
    return this.creditos.solicitar(datos);
  }
}
