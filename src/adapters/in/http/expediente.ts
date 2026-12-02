// CAPA 2 · CONTROLADOR HTTP (Route Handler) — UC-024 expediente digital: abre un documento.
// Genera una URL firmada de 2 minutos al archivo privado y redirige. La política de Storage decide
// si el usuario puede leerlo (el cliente solo su carpeta), así que una ruta ajena devuelve 404.
import { NextResponse, type NextRequest } from "next/server";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { obtenerSesion } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";

export async function abrirDocumento(request: NextRequest): Promise<NextResponse> {
  const { perfil } = await obtenerSesion();
  if (!perfil) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  if (!puede(perfil.rol, "ver_expedientes")) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
  const ruta = request.nextUrl.searchParams.get("ruta") ?? "";
  if (!ruta) return NextResponse.json({ error: "Falta la ruta" }, { status: 400 });
  const c = await obtenerContenedor();
  const url = await c.uc024.urlDescarga(ruta);
  if (!url) return NextResponse.json({ error: "Documento no encontrado" }, { status: 404 });
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store" } });
}
