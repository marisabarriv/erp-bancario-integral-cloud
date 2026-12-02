// Menú lateral agrupado por los 9 dominios; cada entrada declara el permiso que la habilita (RF-01).
import type { Permiso } from "@/domain/rules/autorizacion";

export interface EntradaMenu {
  href: string;
  etiqueta: string;
  uc: string;
  permiso?: Permiso;
  soloCliente?: boolean;
}

export interface GrupoMenu {
  grupo: string;
  entradas: EntradaMenu[];
}

export const MENU: GrupoMenu[] = [
  { grupo: "General", entradas: [{ href: "/dashboard", etiqueta: "Inicio", uc: "—" }] },
  {
    grupo: "3 · Clientes (CRM)",
    entradas: [
      { href: "/clientes", etiqueta: "Clientes y KYC", uc: "UC-001", permiso: "registrar_cliente" },
      { href: "/expedientes", etiqueta: "Expedientes digitales", uc: "UC-024", permiso: "ver_expedientes" },
    ],
  },
  {
    grupo: "1 · Captación",
    entradas: [
      { href: "/cuentas", etiqueta: "Cuentas y movimientos", uc: "UC-002/003/005" },
      { href: "/cdt", etiqueta: "CDT", uc: "UC-004", permiso: "constituir_cdt" },
    ],
  },
  {
    grupo: "6 · Operaciones",
    entradas: [
      { href: "/operaciones", etiqueta: "Depósitos, retiros y transferencias", uc: "UC-010", permiso: "operar" },
      { href: "/conciliaciones", etiqueta: "Conciliaciones", uc: "UC-023", permiso: "ver_conciliaciones" },
    ],
  },
  {
    grupo: "2 · Colocación",
    entradas: [
      { href: "/creditos", etiqueta: "Créditos", uc: "UC-006 a 009" },
      { href: "/cartera", etiqueta: "Cartera y cobranza", uc: "UC-011", permiso: "ver_cartera" },
    ],
  },
  {
    grupo: "5 · Gestión financiera",
    entradas: [
      { href: "/contabilidad", etiqueta: "Contabilidad", uc: "UC-012", permiso: "ver_contabilidad" },
      { href: "/tesoreria", etiqueta: "Tesorería y liquidez", uc: "UC-021", permiso: "ver_tesoreria" },
      { href: "/presupuesto", etiqueta: "Presupuesto", uc: "UC-022", permiso: "ver_presupuesto" },
    ],
  },
  {
    grupo: "4 · Riesgos",
    entradas: [
      { href: "/riesgos", etiqueta: "Alertas AML y fraude", uc: "UC-013", permiso: "ver_alertas" },
      { href: "/riesgo-operacional", etiqueta: "Riesgo operacional", uc: "UC-025", permiso: "ver_riesgo_operacional" },
    ],
  },
  {
    grupo: "8 · BI y analítica",
    entradas: [
      { href: "/bi", etiqueta: "Tablero BI", uc: "UC-018", permiso: "ver_bi" },
      { href: "/modelos", etiqueta: "Modelos predictivos", uc: "UC-026", permiso: "ver_modelos" },
    ],
  },
  {
    grupo: "9 · Gobierno y seguridad",
    entradas: [
      { href: "/auditoria", etiqueta: "Auditoría", uc: "UC-019", permiso: "ver_auditoria" },
      { href: "/eventos", etiqueta: "Eventos en vivo", uc: "UC-019", permiso: "ver_eventos" },
      { href: "/informes", etiqueta: "Informes regulatorios", uc: "UC-014", permiso: "informes_regulatorios" },
      { href: "/usuarios", etiqueta: "Usuarios y roles", uc: "UC-015", permiso: "asignar_rol" },
    ],
  },
  { grupo: "7 · Canales", entradas: [{ href: "/canales", etiqueta: "Canales digitales", uc: "UC-020", permiso: "administrar_canales" }] },
  {
    grupo: "Arquitectura",
    entradas: [
      { href: "/infraestructura", etiqueta: "Infraestructura y respaldo", uc: "UC-016/017" },
      { href: "/arquitectura", etiqueta: "Arquitectura Clean", uc: "Parte 1" },
    ],
  },
];
