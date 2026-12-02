// CAPA 1 · REGLAS DE NEGOCIO — Autorización por rol (IAM, mínimo privilegio).
// La misma matriz la aplica el backend (funciones RPC + RLS); aquí se usa para el menú y la UI.
import type { Rol } from "../entities/tipos";

export const PERSONAL: Rol[] = [
  "asesor",
  "cajero",
  "analista_credito",
  "gerente",
  "director_financiero",
  "oficial_riesgos",
  "oficial_seguridad",
  "auditor",
  "admin_ti",
];

export const PERMISOS = {
  registrar_cliente: ["asesor", "gerente", "admin_ti"],
  actualizar_kyc: ["asesor", "gerente"],
  vincular_usuario: ["asesor", "gerente", "admin_ti"],
  abrir_cuenta: ["cliente", "asesor", "gerente"],
  operar: ["cliente", "cajero", "gerente"],
  constituir_cdt: ["cliente", "asesor", "cajero", "gerente"],
  solicitar_credito: ["cliente", "asesor", "gerente"],
  evaluar_credito: ["analista_credito", "gerente"],
  desembolsar_credito: ["cajero", "gerente"],
  pagar_cuota: ["cliente", "cajero", "gerente"],
  ver_cartera: ["analista_credito", "cajero", "gerente"],
  ver_contabilidad: ["director_financiero", "auditor", "gerente", "admin_ti"],
  ver_alertas: ["oficial_riesgos", "auditor", "gerente", "oficial_seguridad"],
  cerrar_alerta: ["oficial_riesgos", "gerente"],
  ver_bi: ["director_financiero", "gerente", "admin_ti", "auditor"],
  ver_auditoria: ["auditor", "admin_ti", "oficial_seguridad", "gerente", "director_financiero"],
  ver_eventos: PERSONAL,
  informes_regulatorios: ["director_financiero", "auditor", "gerente"],
  asignar_rol: ["admin_ti", "oficial_seguridad"],
  administrar_canales: ["admin_ti"],
  administrar_infraestructura: ["admin_ti"],
  // Subdominios (08_subdominios.sql)
  ver_tesoreria: ["director_financiero", "gerente", "auditor"],
  invertir_tesoreria: ["director_financiero", "gerente"],
  ver_presupuesto: ["director_financiero", "gerente", "auditor"],
  definir_presupuesto: ["director_financiero", "gerente"],
  ver_conciliaciones: ["director_financiero", "gerente", "auditor"],
  ejecutar_conciliacion: ["director_financiero", "gerente", "auditor"],
  ver_expedientes: ["cliente", "asesor", "gerente", "admin_ti", "oficial_riesgos", "auditor"],
  cargar_documento: ["cliente", "asesor", "gerente", "admin_ti"],
  revisar_documento: ["asesor", "gerente", "oficial_riesgos"],
  ver_riesgo_operacional: PERSONAL,
  reportar_riesgo_operacional: PERSONAL,
  gestionar_riesgo_operacional: ["oficial_riesgos", "gerente"],
  ver_modelos: ["director_financiero", "gerente", "admin_ti", "auditor", "analista_credito", "oficial_riesgos"],
} as const satisfies Record<string, readonly Rol[]>;

export type Permiso = keyof typeof PERMISOS;

export function puede(rol: Rol | null | undefined, permiso: Permiso): boolean {
  return !!rol && (PERMISOS[permiso] as readonly Rol[]).includes(rol);
}

export function esPersonal(rol: Rol | null | undefined): boolean {
  return !!rol && rol !== "cliente";
}
