// CAPA 4 · INFRAESTRUCTURA — Proxy de Next.js 16 (antes "middleware"): protege las rutas del ERP.
import { NextResponse, type NextRequest } from "next/server";
import { actualizarSesion } from "@/infrastructure/supabase/proxy";

const RUTAS_PUBLICAS = ["/login", "/arquitectura", "/infraestructura"];

export async function proxy(request: NextRequest) {
  const { response, usuarioId } = await actualizarSesion(request);
  const ruta = request.nextUrl.pathname;
  const publica = RUTAS_PUBLICAS.some((p) => ruta === p || ruta.startsWith(p + "/"));

  const redirigir = (destino: string) => {
    const url = request.nextUrl.clone();
    url.pathname = destino;
    url.search = destino === "/login" && ruta !== "/" ? `?next=${encodeURIComponent(ruta)}` : "";
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (!usuarioId && !publica) return redirigir("/login");
  if (usuarioId && (ruta === "/login" || ruta === "/")) return redirigir("/dashboard");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|diagramas/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
