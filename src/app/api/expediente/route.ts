// Ruta HTTP: delega en el controlador de la Capa 2 (adapters/in/http).
import type { NextRequest } from "next/server";
import { abrirDocumento } from "@/adapters/in/http/expediente";

export async function GET(request: NextRequest) {
  return abrirDocumento(request);
}
