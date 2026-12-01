// CAPA 4 · INFRAESTRUCTURA — cliente de Supabase para el servidor (Server Components y Server Actions).
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { configSupabase } from "../config/env";

export async function crearClienteServidor() {
  const cookieStore = await cookies();
  const { url, anonKey } = configSupabase();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Llamado desde un Server Component: el proxy (src/proxy.ts) ya refresca la sesión.
        }
      },
    },
  });
}
