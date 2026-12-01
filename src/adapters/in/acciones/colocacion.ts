"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-006 solicitar, UC-007 evaluar y UC-008 desembolsar crédito.
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { obtenerSesion } from "@/infrastructure/sesion";
import type { Canal, ResultadoOperacion, TipoCredito } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { ejecutarAccion, numero, texto, textoONulo, type EstadoAccion } from "./estado";

const RUTAS = ["/creditos", "/cartera", "/dashboard"];

export async function solicitarCreditoAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    async () => {
      const { perfil } = await obtenerSesion();
      let clienteId = texto(fd, "cliente_id");
      if (perfil?.rol === "cliente") {
        if (!perfil.cliente_id) throw new ErrorDeNegocio("Tu usuario aún no está vinculado a un cliente");
        clienteId = perfil.cliente_id;
      }
      if (!clienteId) throw new ErrorDeNegocio("Selecciona el cliente");
      return c.uc006.ejecutar({
        clienteId,
        tipo: texto(fd, "tipo") as TipoCredito,
        monto: numero(fd, "monto"),
        plazoMeses: Number(texto(fd, "plazo")),
        cuentaDesembolsoId: texto(fd, "cuenta_id"),
      });
    },
    "Crédito solicitado: queda en estado «solicitado» para evaluación",
    RUTAS,
  );
}

export async function evaluarCreditoAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  const decision = texto(fd, "decision") === "aprobar" ? "aprobar" : "rechazar";
  return ejecutarAccion(
    () => c.uc007.ejecutar(texto(fd, "credito_id"), decision, textoONulo(fd, "observacion")),
    (r) =>
      decision === "aprobar"
        ? `Crédito aprobado con score ${r.score}: evento CreditoAprobado publicado`
        : `Crédito rechazado (score ${r.score})`,
    RUTAS,
  );
}

export async function desembolsarCreditoAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion<ResultadoOperacion>> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc008.ejecutar(texto(fd, "credito_id"), (texto(fd, "canal") || "oficina") as Canal),
    (r) =>
      r.estado === "contabilizada"
        ? "Crédito desembolsado: tabla de amortización generada y evento CreditoDesembolsado publicado"
        : `Desembolso rechazado: ${r.motivo}`,
    [...RUTAS, "/cuentas", "/operaciones", "/contabilidad"],
  );
}
