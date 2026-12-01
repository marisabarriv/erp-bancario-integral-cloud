// UC-010 · Gestionar pagos y recaudos (dominio 6 · Operaciones).
// Flujo del caso de uso principal: REGISTRAR → VALIDAR → CONTABILIZAR → AUDITAR (diagrama 10).
import type { CreditoRepository, CuentaRepository, OperacionRepository } from "@/application/ports";
import type { Canal, ResultadoOperacion } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { validarMonto } from "@/domain/rules/operaciones";

export class Uc010GestionarPagos {
  constructor(
    private readonly operaciones: OperacionRepository,
    private readonly cuentas: CuentaRepository,
    private readonly creditos: CreditoRepository,
  ) {}

  recientes(limite = 10) {
    return this.operaciones.recientes(limite);
  }

  private exigirMonto(monto: number) {
    const v = validarMonto(monto);
    if (!v.ok) throw new ErrorDeNegocio(v.motivo!);
  }

  private async resolverCuenta(numero: string) {
    const cuenta = await this.cuentas.buscarPorNumero(numero);
    if (!cuenta) throw new ErrorDeNegocio(`La cuenta ${numero} no existe o no está activa`);
    return cuenta;
  }

  async depositar(numeroCuenta: string, monto: number, canal: Canal): Promise<ResultadoOperacion> {
    this.exigirMonto(monto);
    const cuenta = await this.resolverCuenta(numeroCuenta);
    return this.operaciones.registrar(cuenta.id, "deposito", monto, canal);
  }

  async retirar(numeroCuenta: string, monto: number, canal: Canal): Promise<ResultadoOperacion> {
    this.exigirMonto(monto);
    const cuenta = await this.resolverCuenta(numeroCuenta);
    return this.operaciones.registrar(cuenta.id, "retiro", monto, canal);
  }

  async transferir(numeroOrigen: string, numeroDestino: string, monto: number, canal: Canal): Promise<ResultadoOperacion> {
    this.exigirMonto(monto);
    if (numeroOrigen.trim() === numeroDestino.trim()) throw new ErrorDeNegocio("Origen y destino deben ser distintos");
    const [origen, destino] = await Promise.all([this.resolverCuenta(numeroOrigen), this.resolverCuenta(numeroDestino)]);
    return this.operaciones.transferir(origen.id, destino.id, monto, canal);
  }

  /** Pago de cuota: evento PagoRecaudoRegistrado. */
  pagarCuota(cuotaId: string, cuentaId: string, canal: Canal): Promise<ResultadoOperacion> {
    if (!cuentaId) throw new ErrorDeNegocio("Selecciona la cuenta de pago");
    return this.creditos.pagarCuota(cuotaId, cuentaId, canal);
  }
}
