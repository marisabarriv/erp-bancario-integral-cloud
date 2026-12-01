// UC-007 · Evaluar y aprobar crédito (dominio 4 · Riesgos). RN-04: score >= 600; > 200 M aprueba el gerente.
import type { ClienteRepository, CreditoRepository, CuentaRepository, SesionPort } from "@/application/ports";
import { ErrorDeNegocio } from "@/domain/errors";
import { requiereComite, scoreCredito, SCORE_MINIMO } from "@/domain/rules/credito";

export class Uc007EvaluarCredito {
  constructor(
    private readonly creditos: CreditoRepository,
    private readonly clientes: ClienteRepository,
    private readonly cuentas: CuentaRepository,
    private readonly sesion: SesionPort,
  ) {}

  /** Desglose del score con la regla de dominio + score oficial calculado en el backend. */
  async analizar(creditoId: string) {
    const credito = await this.creditos.obtener(creditoId);
    if (!credito) throw new ErrorDeNegocio("Crédito inexistente");
    const [cliente, cuentas, scoreOficial] = await Promise.all([
      this.clientes.obtener(credito.cliente_id),
      this.cuentas.listar({ clienteId: credito.cliente_id }),
      this.creditos.score(creditoId),
    ]);
    const desglose = scoreCredito({
      kycAprobado: cliente?.kyc_estado === "aprobado",
      ingresosMensuales: Number(cliente?.ingresos_mensuales ?? 0),
      cuotaEstimada: Number(credito.cuota_estimada ?? 0),
      saldoDepositos: cuentas.reduce((s, c) => s + Number(c.saldo), 0),
      monto: Number(credito.monto),
    });
    return { credito, cliente, desglose, scoreOficial, requiereComite: requiereComite(Number(credito.monto)) };
  }

  async ejecutar(creditoId: string, decision: "aprobar" | "rechazar", observacion: string | null) {
    const credito = await this.creditos.obtener(creditoId);
    if (!credito) throw new ErrorDeNegocio("Crédito inexistente");
    if (credito.estado !== "solicitado") throw new ErrorDeNegocio("El crédito no está en estado solicitado");
    const perfil = await this.sesion.perfilActual();
    if (requiereComite(Number(credito.monto)) && perfil?.rol !== "gerente") {
      throw new ErrorDeNegocio("Créditos mayores a 200.000.000 requieren aprobación del gerente (comité)");
    }
    if (decision === "aprobar") {
      const score = await this.creditos.score(creditoId);
      if (score < SCORE_MINIMO) throw new ErrorDeNegocio(`Score ${score} insuficiente (mínimo ${SCORE_MINIMO})`);
    }
    return this.creditos.evaluar(creditoId, decision, observacion);
  }
}
