"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-015 iniciar y cerrar sesión.
import { redirect } from "next/navigation";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { ejecutarAccion, texto, type EstadoAccion } from "./estado";

export async function iniciarSesionAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  const r = await ejecutarAccion(() => c.uc015.iniciarSesion(texto(fd, "email"), String(fd.get("password") ?? "")), "Bienvenido");
  if (!r?.ok) return r;
  const siguiente = texto(fd, "next");
  redirect(siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/dashboard");
}

export async function cerrarSesionAccion(): Promise<void> {
  const c = await obtenerContenedor();
  await c.uc015.cerrarSesion();
  redirect("/login");
}
