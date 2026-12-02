// CAPA 1 · REGLAS DE NEGOCIO — Riesgo operacional (dominio 4) y expediente digital (dominio 3).
import type { CategoriaRiesgoOp, DocumentoCliente, TipoCliente, TipoDocumento } from "../entities";

export const ETIQUETA_CATEGORIA_RIESGO: Record<CategoriaRiesgoOp, string> = {
  fraude_interno: "Fraude interno",
  fraude_externo: "Fraude externo",
  relaciones_laborales: "Relaciones laborales y seguridad",
  clientes_productos: "Clientes, productos y prácticas",
  danos_activos: "Daños a activos físicos",
  fallas_tecnologicas: "Fallas tecnológicas",
  ejecucion_procesos: "Ejecución y gestión de procesos",
};

export type NivelRiesgoOp = "bajo" | "moderado" | "alto" | "extremo";

/** Severidad = probabilidad × impacto (escalas 1 a 5) y su zona en el mapa de calor. */
export function nivelRiesgoOperacional(probabilidad: number, impacto: number): { severidad: number; nivel: NivelRiesgoOp } {
  const p = Math.min(5, Math.max(1, Math.round(probabilidad)));
  const i = Math.min(5, Math.max(1, Math.round(impacto)));
  const severidad = p * i;
  const nivel: NivelRiesgoOp = severidad >= 16 ? "extremo" : severidad >= 10 ? "alto" : severidad >= 5 ? "moderado" : "bajo";
  return { severidad, nivel };
}

/** Matriz 5×5 [impacto][probabilidad] con la cantidad de riesgos en cada celda. */
export function matrizRiesgos(riesgos: { probabilidad: number; impacto: number }[]): number[][] {
  const m = Array.from({ length: 5 }, () => Array<number>(5).fill(0));
  for (const r of riesgos) {
    const p = Math.min(5, Math.max(1, Math.round(r.probabilidad)));
    const i = Math.min(5, Math.max(1, Math.round(r.impacto)));
    m[i - 1][p - 1]++;
  }
  return m;
}

// ---------- Expediente digital (KYC documental) ----------
export const ETIQUETA_DOCUMENTO: Record<TipoDocumento, string> = {
  cedula: "Documento de identidad",
  rut: "RUT",
  camara_comercio: "Certificado de Cámara de Comercio",
  estados_financieros: "Estados financieros",
  certificado_ingresos: "Certificado de ingresos",
  extracto_bancario: "Extracto bancario",
  otro: "Otro",
};

/** Documentos mínimos del expediente según el tipo de cliente. */
export const DOCUMENTOS_REQUERIDOS: Record<TipoCliente, TipoDocumento[]> = {
  persona: ["cedula", "certificado_ingresos"],
  empresa: ["rut", "camara_comercio", "estados_financieros"],
};

/** Formatos y tamaño permitidos para los archivos del expediente (igual que el bucket de Storage). */
export const MIME_PERMITIDOS = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
// 4 MB: el límite de cuerpo de una función de Vercel es 4,5 MB.
export const TAMANO_MAXIMO_DOCUMENTO = 4 * 1024 * 1024;

export function validarArchivoExpediente(tipoMime: string, tamano: number): string | null {
  if (!MIME_PERMITIDOS.includes(tipoMime)) return "Formato no permitido: usa PDF, PNG, JPG o WEBP";
  if (tamano <= 0) return "El archivo está vacío";
  if (tamano > TAMANO_MAXIMO_DOCUMENTO) return "El archivo supera 4 MB";
  return null;
}

export interface CompletitudExpediente {
  requeridos: TipoDocumento[];
  verificados: TipoDocumento[];
  pendientes: TipoDocumento[];
  faltantes: TipoDocumento[];
  porcentaje: number;
  completo: boolean;
}

/** Un requisito se cumple con un documento verificado; si solo está cargado, queda pendiente. */
export function completitudExpediente(tipo: TipoCliente, documentos: Pick<DocumentoCliente, "tipo" | "estado">[]): CompletitudExpediente {
  const requeridos = DOCUMENTOS_REQUERIDOS[tipo];
  const verificados = requeridos.filter((t) => documentos.some((d) => d.tipo === t && d.estado === "verificado"));
  const pendientes = requeridos.filter(
    (t) => !verificados.includes(t) && documentos.some((d) => d.tipo === t && d.estado === "pendiente"),
  );
  const faltantes = requeridos.filter((t) => !verificados.includes(t) && !pendientes.includes(t));
  return {
    requeridos,
    verificados,
    pendientes,
    faltantes,
    porcentaje: requeridos.length ? verificados.length / requeridos.length : 1,
    completo: verificados.length === requeridos.length,
  };
}
