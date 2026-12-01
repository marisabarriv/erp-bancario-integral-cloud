"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-013 riesgos, UC-015 roles y UC-020 canales.
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { ejecutarAccion, texto, type EstadoAccion } from "./estado";

export async function cerrarAlertaAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(() => c.uc013.cerrar(texto(fd, "alerta_id"), texto(fd, "nota")), "Alerta cerrada", ["/riesgos", "/dashboard"]);
}

export async function asignarRolAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(() => c.uc015.asignarRol(texto(fd, "usuario_id"), texto(fd, "rol")), "Rol actualizado", ["/usuarios"]);
}

export async function cambiarCanalAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  const activo = texto(fd, "activo") === "true";
  const canal = texto(fd, "canal");
  return ejecutarAccion(
    () => c.uc020.cambiar(canal, activo),
    `Canal ${canal} ${activo ? "activado" : "desactivado"}`,
    ["/canales", "/operaciones"],
  );
}
