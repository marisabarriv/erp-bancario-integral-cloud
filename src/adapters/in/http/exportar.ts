// CAPA 2 · CONTROLADOR HTTP (Route Handler) — UC-014 informes regulatorios y UC-017 exportación de datos.
import { NextResponse, type NextRequest } from "next/server";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { obtenerSesion } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { ErrorDeNegocio } from "@/domain/errors";
import { aCsv } from "../../presenters/csv";

function descargar(nombre: string, csv: string) {
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function exportarCsv(request: NextRequest): Promise<NextResponse> {
  const { perfil } = await obtenerSesion();
  if (!perfil) return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  const tipo = request.nextUrl.searchParams.get("tipo") ?? "";
  const hoy = new Date().toISOString().slice(0, 10);
  const c = await obtenerContenedor();
  try {
    if (tipo === "regulatorio" || tipo === "cartera") {
      if (!puede(perfil.rol, "informes_regulatorios")) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
      if (tipo === "regulatorio") {
        const filas = await c.uc014.operacionesReportables();
        return descargar(`informe_regulatorio_${hoy}.csv`, aCsv(filas as unknown as Record<string, unknown>[], ["created_at", "cuenta", "documento", "nombre", "tipo", "monto", "canal", "estado"]));
      }
      const filas = await c.uc014.resumenCartera();
      return descargar(`resumen_cartera_${hoy}.csv`, aCsv(filas as unknown as Record<string, unknown>[], ["tipo", "estado", "creditos", "monto"]));
    }
    if (!puede(perfil.rol, "administrar_infraestructura")) return NextResponse.json({ error: "No autorizado" }, { status: 403 });
    const filas = await c.uc017.exportar(tipo);
    return descargar(`respaldo_${tipo}_${hoy}.csv`, aCsv(filas));
  } catch (e) {
    const msg = e instanceof ErrorDeNegocio ? e.message : "Error al exportar";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
