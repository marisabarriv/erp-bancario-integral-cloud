"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-001 Registrar y administrar clientes.
import { obtenerContenedor } from "@/infrastructure/contenedor";
import type { TipoCliente } from "@/domain/entities";
import { ejecutarAccion, numero, texto, textoONulo, type EstadoAccion } from "./estado";

const RUTAS = ["/clientes", "/dashboard"];

export async function registrarClienteAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () =>
      c.uc001.registrar({
        tipo: (texto(fd, "tipo") || "persona") as TipoCliente,
        documento: texto(fd, "documento"),
        nombre: texto(fd, "nombre"),
        email: textoONulo(fd, "email"),
        telefono: textoONulo(fd, "telefono"),
        ingresos: numero(fd, "ingresos") || 0,
      }),
    "Cliente registrado. Queda con KYC pendiente.",
    RUTAS,
  );
}

export async function editarClienteAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () =>
      c.uc001.editar(texto(fd, "id"), {
        nombre: texto(fd, "nombre"),
        email: textoONulo(fd, "email"),
        telefono: textoONulo(fd, "telefono"),
        ingresos: numero(fd, "ingresos") || 0,
      }),
    "Cliente actualizado",
    RUTAS,
  );
}

export async function actualizarKycAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  const estado = texto(fd, "estado") === "aprobado" ? "aprobado" : "rechazado";
  return ejecutarAccion(
    () => c.uc001.actualizarKyc(texto(fd, "id"), estado),
    estado === "aprobado" ? "KYC aprobado: evento ClienteVinculado publicado" : "KYC rechazado",
    RUTAS,
  );
}

export async function vincularUsuarioAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc001.vincularUsuario(texto(fd, "email"), texto(fd, "id")),
    "Usuario vinculado al cliente",
    [...RUTAS, "/usuarios"],
  );
}
