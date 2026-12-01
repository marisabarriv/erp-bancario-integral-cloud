// CAPA 2 · ADAPTADORES DE ENTRADA — contrato de respuesta de los controladores (Server Actions).
import { revalidatePath } from "next/cache";
import { ErrorDeNegocio } from "@/domain/errors";

export type EstadoAccion<T = unknown> = {
  ok: boolean;
  mensaje?: string;
  error?: string;
  datos?: T;
  marca?: number;
} | null;

/** Ejecuta un caso de uso y traduce el resultado o el error a un EstadoAccion. */
export async function ejecutarAccion<T>(
  fn: () => Promise<T>,
  mensaje: string | ((r: T) => string),
  rutas: string[] = [],
): Promise<EstadoAccion<T>> {
  try {
    const datos = await fn();
    rutas.forEach((r) => revalidatePath(r));
    return { ok: true, datos, mensaje: typeof mensaje === "function" ? mensaje(datos) : mensaje, marca: Date.now() };
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { ok: false, error: e.message, marca: Date.now() };
    console.error(e);
    return { ok: false, error: e instanceof Error ? e.message : "Error inesperado", marca: Date.now() };
  }
}

/** Lectura segura de campos de un FormData. */
export const texto = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const textoONulo = (fd: FormData, k: string) => texto(fd, k) || null;
export const numero = (fd: FormData, k: string) => {
  const limpio = texto(fd, k).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  return limpio === "" ? Number.NaN : Number(limpio);
};
