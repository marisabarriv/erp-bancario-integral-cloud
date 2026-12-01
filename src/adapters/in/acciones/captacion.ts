"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-002/003 abrir cuenta y UC-004 constituir CDT.
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { obtenerSesion } from "@/infrastructure/sesion";
import type { Canal, ResultadoOperacion } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { formatoCOP } from "@/adapters/presenters/formato";
import { ejecutarAccion, numero, texto, textoONulo, type EstadoAccion } from "./estado";

/** El cliente solo opera a su nombre: su cliente_id sale de la sesión, no del formulario. */
async function clienteObjetivo(fd: FormData): Promise<string> {
  const { perfil } = await obtenerSesion();
  if (perfil?.rol === "cliente") {
    if (!perfil.cliente_id) throw new ErrorDeNegocio("Tu usuario aún no está vinculado a un cliente");
    return perfil.cliente_id;
  }
  const id = texto(fd, "cliente_id");
  if (!id) throw new ErrorDeNegocio("Selecciona el cliente");
  return id;
}

export async function abrirCuentaAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  const tipo = texto(fd, "tipo") === "corriente" ? "corriente" : "ahorro";
  return ejecutarAccion(
    async () => {
      const clienteId = await clienteObjetivo(fd);
      const oficina = textoONulo(fd, "oficina_id");
      return tipo === "ahorro" ? c.uc002.ejecutar(clienteId, oficina) : c.uc003.ejecutar(clienteId, oficina);
    },
    `Cuenta ${tipo === "ahorro" ? "de ahorro" : "corriente"} abierta: evento CuentaAbierta publicado`,
    ["/cuentas", "/dashboard"],
  );
}

export async function constituirCdtAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion<ResultadoOperacion>> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () =>
      c.uc004.ejecutar(
        texto(fd, "cuenta_id"),
        numero(fd, "monto"),
        numero(fd, "tasa_ea") / 100,
        Number(texto(fd, "plazo")),
        (texto(fd, "canal") || "oficina") as Canal,
      ),
    (r) =>
      r.estado === "contabilizada"
        ? `CDT constituido. Interés estimado: ${formatoCOP(r.interes_estimado)}`
        : `Operación rechazada: ${r.motivo}`,
    ["/cdt", "/cuentas", "/dashboard"],
  );
}
