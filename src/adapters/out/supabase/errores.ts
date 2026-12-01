// CAPA 2 · ADAPTADOR DE SALIDA — traduce errores de PostgreSQL / PostgREST a mensajes claros.
import { ErrorDeNegocio } from "@/domain/errors";

interface ErrorPostgrest {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

export function mensajeAmigable(e: ErrorPostgrest): string {
  const msg = e.message ?? "Error desconocido";
  switch (e.code) {
    case "23505":
      return msg.includes("documento")
        ? "Ya existe un cliente con ese documento"
        : "Ya existe un registro con ese valor";
    case "23514":
      if (msg.includes("saldo")) return "Saldo insuficiente";
      if (msg.includes("plazo")) return "El plazo está fuera del rango permitido";
      return "Un valor está fuera del rango permitido";
    case "23503":
      return "El registro relacionado no existe";
    case "22P02":
      return "Dato con formato inválido";
    case "42501":
      return msg.startsWith("permission denied") ? "No autorizado para esta operación" : msg;
    case "PGRST202":
      return "La función no existe en Supabase. ¿Ejecutaste todos los scripts SQL (01 a 05)?";
    case "PGRST116":
      return "No se encontró el registro";
  }
  if (/fetch failed|Failed to fetch|ENOTFOUND|ECONNREFUSED/i.test(msg)) {
    return "No se pudo conectar con Supabase. Revisa la URL y la conexión.";
  }
  return msg;
}

/** Lanza un ErrorDeNegocio si la respuesta de Supabase trae error; si no, devuelve los datos. */
export function exigir<T>(res: { data: T; error: ErrorPostgrest | null }): T {
  if (res.error) throw new ErrorDeNegocio(mensajeAmigable(res.error));
  return res.data;
}

/** Normaliza los valores numeric que llegan de PostgREST. */
export const num = (x: unknown) => (x === null || x === undefined ? 0 : Number(x));

/** Escapa el texto de búsqueda para filtros or() de PostgREST. */
export const textoSeguro = (t: string) => t.replace(/[,()*%\\]/g, " ").trim();
