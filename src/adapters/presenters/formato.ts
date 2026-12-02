// CAPA 2 · PRESENTADORES — transforman datos del dominio a texto para la UI (moneda COP, fechas, etiquetas).
import type { Canal, EstadoCredito, EstadoKyc, EstadoTransaccion, Rol, TipoCredito, TipoTransaccion } from "@/domain/entities";

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const entero = new Intl.NumberFormat("es-CO");
const fecha = new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" });
const fechaHora = new Intl.DateTimeFormat("es-CO", { dateStyle: "short", timeStyle: "medium", timeZone: "America/Bogota" });

export const formatoCOP = (x: number | null | undefined) => cop.format(Number(x ?? 0));
export const formatoNumero = (x: number | null | undefined) => entero.format(Number(x ?? 0));
export const formatoPorcentaje = (x: number, decimales = 2) => `${(x * 100).toFixed(decimales).replace(".", ",")} %`;
export const formatoFecha = (iso: string | null | undefined) => {
  if (!iso) return "—";
  // Las fechas sin hora (AAAA-MM-DD) se interpretan en UTC para no correr el día.
  const d = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
  return fecha.format(d);
};
export const formatoFechaHora = (iso: string | null | undefined) => (iso ? fechaHora.format(new Date(iso)) : "—");

export const ETIQUETA_ROL: Record<Rol, string> = {
  cliente: "Cliente",
  asesor: "Asesor comercial",
  cajero: "Cajero / Operador",
  analista_credito: "Analista de crédito",
  gerente: "Gerente de oficina",
  director_financiero: "Director financiero",
  oficial_riesgos: "Oficial de riesgos",
  oficial_seguridad: "Oficial de seguridad",
  auditor: "Auditor interno",
  admin_ti: "Administrador de TI",
};

export const ETIQUETA_CANAL: Record<Canal, string> = {
  oficina: "Oficina",
  web: "Web",
  movil: "Móvil",
  corporativo: "Corporativo",
};

export const ETIQUETA_CREDITO: Record<TipoCredito, string> = {
  hipotecario: "Hipotecario",
  vehicular: "Vehicular",
  educativo: "Educativo",
  libre_inversion: "Libre inversión",
};

export const ETIQUETA_TRX: Record<TipoTransaccion, string> = {
  deposito: "Depósito",
  retiro: "Retiro",
  transferencia_salida: "Transferencia enviada",
  transferencia_entrada: "Transferencia recibida",
  desembolso: "Desembolso de crédito",
  pago_cuota: "Pago de cuota",
  apertura_cdt: "Apertura de CDT",
};

/** Tipos de transacción que suman al saldo de la cuenta. */
export const ES_ABONO: Record<TipoTransaccion, boolean> = {
  deposito: true,
  transferencia_entrada: true,
  desembolso: true,
  retiro: false,
  transferencia_salida: false,
  pago_cuota: false,
  apertura_cdt: false,
};

export type Tono = "verde" | "rojo" | "ambar" | "azul" | "gris" | "violeta";

export function tonoEstado(estado: EstadoTransaccion | EstadoCredito | EstadoKyc | string): Tono {
  switch (estado) {
    case "contabilizada":
    case "aprobado":
    case "pagada":
    case "pagado":
    case "activa":
    case "vigente":
    case "cerrada":
    case "verificado":
    case "conciliada":
    case "mitigado":
    case "bajo":
      return "verde";
    case "rechazada":
    case "rechazado":
    case "alto":
    case "extremo":
    case "bloqueada":
    case "con_diferencias":
      return "rojo";
    case "pendiente":
    case "solicitado":
    case "abierta":
    case "medio":
    case "moderado":
    case "en_mitigacion":
      return "ambar";
    case "desembolsado":
    case "validada":
    case "identificado":
      return "azul";
    default:
      return "gris";
  }
}

export const ACCIONES_AUDITORIA = [
  "registrar_cliente",
  "actualizar_cliente",
  "actualizar_kyc",
  "vincular_usuario_cliente",
  "abrir_cuenta",
  "operacion_contabilizada",
  "operacion_rechazada",
  "constituir_cdt",
  "solicitar_credito",
  "evaluar_credito",
  "desembolsar_credito",
  "cerrar_alerta",
  "asignar_rol",
  "cambiar_canal",
  "invertir_excedentes",
  "redimir_inversion",
  "definir_presupuesto",
  "ejecutar_conciliacion",
  "registrar_documento",
  "revisar_documento",
  "reportar_riesgo_operacional",
  "gestionar_riesgo_operacional",
];

export const ENTIDADES_AUDITORIA = [
  "clientes",
  "cuentas",
  "transacciones",
  "cdts",
  "creditos",
  "alertas_riesgo",
  "perfiles",
  "canales",
  "operaciones_tesoreria",
  "presupuestos",
  "conciliaciones",
  "documentos_cliente",
  "riesgos_operacionales",
];

/** Dominio funcional (Capa 2) de cada evento transaccional. */
export const ETIQUETA_DOMINIO: Record<string, string> = {
  captacion: "1 · Captación",
  colocacion: "2 · Colocación",
  clientes: "3 · Clientes",
  riesgos: "4 · Riesgos",
  "gestion-financiera": "5 · Gestión financiera",
  operaciones: "6 · Operaciones",
  canales: "7 · Canales",
  bi: "8 · BI",
  gobierno: "9 · Gobierno",
};
