// Ruta HTTP: delega en el controlador de la Capa 2 (adapters/in/http).
import type { NextRequest } from "next/server";
import { exportarCsv } from "@/adapters/in/http/exportar";

export async function GET(request: NextRequest) {
  return exportarCsv(request);
}
