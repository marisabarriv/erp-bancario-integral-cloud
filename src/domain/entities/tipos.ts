// CAPA 1 · ENTIDADES — tipos del dominio bancario (TypeScript puro, sin frameworks).

export const ROLES = [
  "cliente",
  "asesor",
  "cajero",
  "analista_credito",
  "gerente",
  "director_financiero",
  "oficial_riesgos",
  "oficial_seguridad",
  "auditor",
  "admin_ti",
] as const;
export type Rol = (typeof ROLES)[number];

export const TIPOS_CLIENTE = ["persona", "empresa"] as const;
export type TipoCliente = (typeof TIPOS_CLIENTE)[number];

export const ESTADOS_KYC = ["pendiente", "aprobado", "rechazado"] as const;
export type EstadoKyc = (typeof ESTADOS_KYC)[number];

export const TIPOS_CUENTA = ["ahorro", "corriente"] as const;
export type TipoCuenta = (typeof TIPOS_CUENTA)[number];

export type EstadoCuenta = "activa" | "bloqueada" | "cancelada";

export const TIPOS_CREDITO = ["hipotecario", "vehicular", "educativo", "libre_inversion"] as const;
export type TipoCredito = (typeof TIPOS_CREDITO)[number];

export type EstadoCredito = "solicitado" | "aprobado" | "rechazado" | "desembolsado" | "pagado";
export type EstadoCuota = "pendiente" | "pagada";

export const CANALES = ["oficina", "web", "movil", "corporativo"] as const;
export type Canal = (typeof CANALES)[number];

export type TipoTransaccion =
  | "deposito"
  | "retiro"
  | "transferencia_salida"
  | "transferencia_entrada"
  | "desembolso"
  | "pago_cuota"
  | "apertura_cdt";

export type EstadoTransaccion = "registrada" | "validada" | "rechazada" | "contabilizada";

export type TipoAlerta = "aml" | "fraude";
export type NivelAlerta = "bajo" | "medio" | "alto";
export type EstadoAlerta = "abierta" | "cerrada";

// ---------- Subdominios (08_subdominios.sql) ----------
/** Categorías de eventos de pérdida de riesgo operacional (Basilea II). */
export const CATEGORIAS_RIESGO_OP = [
  "fraude_interno",
  "fraude_externo",
  "relaciones_laborales",
  "clientes_productos",
  "danos_activos",
  "fallas_tecnologicas",
  "ejecucion_procesos",
] as const;
export type CategoriaRiesgoOp = (typeof CATEGORIAS_RIESGO_OP)[number];
export const ESTADOS_RIESGO_OP = ["identificado", "en_mitigacion", "mitigado"] as const;
export type EstadoRiesgoOp = (typeof ESTADOS_RIESGO_OP)[number];

export const TIPOS_DOCUMENTO = [
  "cedula",
  "rut",
  "camara_comercio",
  "estados_financieros",
  "certificado_ingresos",
  "extracto_bancario",
  "otro",
] as const;
export type TipoDocumento = (typeof TIPOS_DOCUMENTO)[number];
export type EstadoDocumento = "pendiente" | "verificado" | "rechazado";
export type EstadoConciliacion = "conciliada" | "con_diferencias";
