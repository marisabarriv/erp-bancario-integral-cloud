"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-010 Gestionar pagos y recaudos (flujo de 4 pasos).
import { obtenerContenedor } from "@/infrastructure/contenedor";
import type { Canal, ResultadoOperacion } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { ejecutarAccion, numero, texto, type EstadoAccion } from "./estado";

const RUTAS = ["/operaciones", "/cuentas", "/dashboard", "/riesgos", "/contabilidad"];

export interface ResultadoConContexto extends ResultadoOperacion {
  tipo: string;
  monto: number;
  canal: Canal;
}

export async function operarAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion<ResultadoConContexto>> {
  const c = await obtenerContenedor();
  const tipo = texto(fd, "tipo");
  const monto = numero(fd, "monto");
  const canal = (texto(fd, "canal") || "oficina") as Canal;
  const cuenta = texto(fd, "cuenta");
  return ejecutarAccion(
    async () => {
      let r: ResultadoOperacion;
      if (tipo === "deposito") r = await c.uc010.depositar(cuenta, monto, canal);
      else if (tipo === "retiro") r = await c.uc010.retirar(cuenta, monto, canal);
      else if (tipo === "transferencia") r = await c.uc010.transferir(cuenta, texto(fd, "destino"), monto, canal);
      else throw new ErrorDeNegocio("Tipo de operación no soportado");
      return { ...r, tipo, monto, canal };
    },
    (r) => (r.estado === "contabilizada" ? "Operación registrada, validada, contabilizada y auditada" : `Operación rechazada: ${r.motivo}`),
    RUTAS,
  );
}

export async function pagarCuotaAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion<ResultadoOperacion>> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc010.pagarCuota(texto(fd, "cuota_id"), texto(fd, "cuenta_id"), (texto(fd, "canal") || "oficina") as Canal),
    (r) => (r.estado === "contabilizada" ? "Cuota pagada: evento PagoRecaudoRegistrado publicado" : `Pago rechazado: ${r.motivo}`),
    [...RUTAS, "/creditos", "/cartera"],
  );
}
