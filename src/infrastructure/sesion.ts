// CAPA 4 · INFRAESTRUCTURA — guardas de sesión para las páginas (usa el caso de uso UC-015).
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Perfil } from "@/domain/entities";
import { puede, type Permiso } from "@/domain/rules/autorizacion";
import { supabaseConfigurado } from "./config/env";
import { obtenerContenedor } from "./contenedor";

interface Sesion {
  usuario: { id: string; email: string } | null;
  perfil: Perfil | null;
}

export const obtenerSesion = cache(async (): Promise<Sesion> => {
  // Las pantallas del ERP dependen del usuario: se renderizan siempre por petición, nunca en el build.
  await connection();
  if (!supabaseConfigurado()) return { usuario: null, perfil: null };
  try {
    const c = await obtenerContenedor();
    const usuario = await c.uc015.usuarioActual();
    if (!usuario) return { usuario: null, perfil: null };
    const perfil = await c.uc015.perfilActual();
    return { usuario, perfil };
  } catch {
    return { usuario: null, perfil: null };
  }
});

/** Exige sesión (y opcionalmente un permiso). Redirige al login o al dashboard si no se cumple. */
export async function requerirPerfil(permiso?: Permiso): Promise<Perfil> {
  const { usuario, perfil } = await obtenerSesion();
  if (!usuario) redirect("/login");
  if (!perfil) redirect("/sin-perfil");
  if (permiso && !puede(perfil.rol, permiso)) redirect(`/dashboard?denegado=${permiso}`);
  return perfil;
}
