// CAPA 4 · INFRAESTRUCTURA — refresca la sesión de Supabase Auth en cada petición (usado por src/proxy.ts).
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { configSupabase, supabaseConfigurado } from "../config/env";

export async function actualizarSesion(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!supabaseConfigurado()) return { response, usuarioId: null as string | null };

  const { url, anonKey } = configSupabase();
  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, String(v)));
      },
    },
  });

  let usuarioId: string | null = null;
  try {
    const { data } = await supabase.auth.getClaims();
    usuarioId = (data?.claims?.sub as string | undefined) ?? null;
  } catch {
    usuarioId = null;
  }
  return { response, usuarioId };
}
