// CAPA 1 · ENTIDADES — modelo del dominio bancario (diagrama 03 de la parte 1).
import type {
  Canal,
  CategoriaRiesgoOp,
  EstadoConciliacion,
  EstadoDocumento,
  EstadoRiesgoOp,
  TipoDocumento,
  EstadoAlerta,
  EstadoCredito,
  EstadoCuenta,
  EstadoCuota,
  EstadoKyc,
  EstadoTransaccion,
  NivelAlerta,
  Rol,
  TipoAlerta,
  TipoCliente,
  TipoCredito,
  TipoCuenta,
  TipoTransaccion,
} from "./tipos";

export * from "./tipos";

// ---------- Dominio 3 · Clientes (CRM) ----------
export interface Cliente {
  id: string;
  tipo: TipoCliente;
  documento: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  ingresos_mensuales: number;
  kyc_estado: EstadoKyc;
  created_at: string;
}

// ---------- Dominio 1 · Captación ----------
export interface Cuenta {
  id: string;
  cliente_id: string;
  tipo: TipoCuenta;
  numero: string;
  saldo: number;
  tasa_ea: number;
  estado: EstadoCuenta;
  oficina_id: string | null;
  created_at: string;
  titular?: string;
}

export interface Cdt {
  id: string;
  cliente_id: string;
  cuenta_origen_id: string;
  monto: number;
  tasa_ea: number;
  plazo_dias: number;
  fecha_inicio: string;
  fecha_vencimiento: string;
  interes_estimado: number;
  estado: string;
  created_at: string;
  titular?: string;
  cuenta_numero?: string;
}

// ---------- Dominio 2 · Colocación ----------
export interface Credito {
  id: string;
  cliente_id: string;
  tipo: TipoCredito;
  monto: number;
  plazo_meses: number;
  tasa_mensual: number;
  cuota_estimada: number | null;
  cuenta_desembolso_id: string;
  estado: EstadoCredito;
  score: number | null;
  observacion: string | null;
  created_at: string;
  titular?: string;
  cuenta_numero?: string;
}

export interface Cuota {
  id: string;
  credito_id: string;
  numero: number;
  fecha_vencimiento: string;
  capital: number;
  interes: number;
  valor: number;
  saldo_despues: number;
  estado: EstadoCuota;
  pagada_en: string | null;
}

export interface CuotaCartera extends Cuota {
  credito_tipo: TipoCredito;
  cliente_id: string;
  titular: string;
  documento: string;
}

// ---------- Dominio 6 · Operaciones ----------
export interface Transaccion {
  id: string;
  cuenta_id: string;
  tipo: TipoTransaccion;
  monto: number;
  canal: Canal;
  estado: EstadoTransaccion;
  motivo_rechazo: string | null;
  saldo_resultante: number | null;
  created_at: string;
}

/** Resultado del flujo REGISTRAR → VALIDAR → CONTABILIZAR → AUDITAR. */
export interface ResultadoOperacion {
  transaccion_id?: string;
  estado: EstadoTransaccion;
  motivo?: string;
  saldo?: number;
  cdt_id?: string;
  interes_estimado?: number;
}

// ---------- Dominio 5 · Gestión financiera ----------
export interface AsientoContable {
  id: number;
  transaccion_id: string;
  cuenta_contable: string;
  debito: number;
  credito: number;
  descripcion: string | null;
  created_at: string;
}

export interface LineaBalance {
  cuenta_contable: string;
  debitos: number;
  creditos: number;
  saldo: number;
}

// ---------- Dominio 4 · Riesgos ----------
export interface AlertaRiesgo {
  id: string;
  transaccion_id: string | null;
  tipo: TipoAlerta;
  nivel: NivelAlerta;
  descripcion: string;
  estado: EstadoAlerta;
  nota_cierre: string | null;
  created_at: string;
  monto?: number | null;
  cuenta_numero?: string | null;
}

// ---------- Dominio 9 · Gobierno, seguridad, auditoría e integración ----------
export interface Perfil {
  id: string;
  email: string;
  nombre: string;
  rol: Rol;
  cliente_id: string | null;
  oficina_id: string | null;
  created_at?: string;
}

export interface EventoDominio {
  id: number;
  tipo: string;
  dominio: string;
  entidad_id: string | null;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface RegistroAuditoria {
  id: number;
  usuario_id: string | null;
  rol: string | null;
  accion: string;
  entidad: string;
  entidad_id: string | null;
  detalle: Record<string, unknown>;
  created_at: string;
  usuario_email?: string | null;
}

// ---------- Dominio 7 · Canales y organización ----------
export interface ConfigCanal {
  canal: Canal;
  activo: boolean;
  descripcion: string | null;
}

export interface Oficina {
  id: string;
  nombre: string;
  ciudad: string;
}

// ---------- Dominio 8 · BI y analítica ----------
export interface Kpis {
  captacion_cuentas: number;
  captacion_cdt: number;
  cartera_vigente: number;
  clientes: number;
  operaciones_ok: number;
  operaciones_rechazadas: number;
  alertas_abiertas: number;
}

export interface OperacionesPorCanal {
  canal: Canal;
  operaciones: number;
  monto: number;
}

export interface OperacionesPorDia {
  dia: string;
  operaciones: number;
  monto: number;
}

export interface CreditosPorLinea {
  tipo: TipoCredito;
  estado: EstadoCredito;
  creditos: number;
  monto: number;
}

export interface FilaInformeRegulatorio {
  created_at: string;
  cuenta: string;
  documento: string;
  nombre: string;
  tipo: TipoTransaccion;
  monto: number;
  canal: Canal;
  estado: EstadoTransaccion;
}

/** Página de resultados (RNF-08: paginación de 20 filas). */
export interface Pagina<T> {
  filas: T[];
  total: number;
  pagina: number;
  tamano: number;
}

// ---------- Dominio 5 · Tesorería y presupuesto ----------
/** Posición de tesorería tomada del libro mayor (vista v_tesoreria). */
export interface PosicionTesoreria {
  caja: number;
  depositos_ahorro: number;
  depositos_corriente: number;
  depositos_cdt: number;
  inversiones: number;
  cartera: number;
  en_transito: number;
}

export interface OperacionTesoreria {
  id: string;
  instrumento: string;
  monto: number;
  tasa_ea: number;
  plazo_dias: number;
  fecha_inicio: string;
  fecha_vencimiento: string;
  rendimiento: number | null;
  estado: "vigente" | "redimida";
  created_at: string;
}

/** Flujos contractuales por banda de tiempo (vista v_brecha_liquidez). */
export interface BandaLiquidez {
  banda: number;
  etiqueta: string;
  entradas: number;
  salidas: number;
}

export interface RubroPresupuesto {
  id: string;
  periodo: string;
  cuenta_contable: string;
  rubro: string;
  monto_planeado: number;
  monto_ejecutado: number;
}

// ---------- Dominio 6 · Conciliaciones ----------
export interface Conciliacion {
  id: string;
  estado: EstadoConciliacion;
  partidas: number;
  partidas_con_diferencia: number;
  created_at: string;
}

export interface PartidaConciliacion {
  orden: number;
  concepto: string;
  cuenta_contable: string;
  saldo_auxiliar: number;
  saldo_contable: number;
  diferencia: number;
}

// ---------- Dominio 3 · Expediente digital ----------
export interface DocumentoCliente {
  id: string;
  cliente_id: string;
  tipo: TipoDocumento;
  nombre_archivo: string;
  ruta_storage: string | null;
  tamano_bytes: number | null;
  tipo_mime: string | null;
  estado: EstadoDocumento;
  nota: string | null;
  created_at: string;
}

/** Archivo que llega desde un canal para guardarse en el expediente. */
export interface ArchivoAdjunto {
  nombre: string;
  tipoMime: string;
  tamano: number;
  datos: Blob;
}

// ---------- Dominio 4 · Riesgo operacional ----------
export interface RiesgoOperacional {
  id: string;
  categoria: CategoriaRiesgoOp;
  proceso: string;
  descripcion: string;
  probabilidad: number;
  impacto: number;
  perdida_estimada: number;
  estado: EstadoRiesgoOp;
  plan_mitigacion: string | null;
  created_at: string;
}

// ---------- Dominio 8 · Modelos predictivos ----------
/** Variables por crédito para el modelo de probabilidad de incumplimiento (vista v_cartera_riesgo). */
export interface CreditoRiesgo {
  id: string;
  tipo: TipoCredito;
  estado: EstadoCredito;
  monto: number;
  plazo_meses: number;
  tasa_mensual: number;
  cuota_estimada: number | null;
  score: number | null;
  titular: string;
  tipo_cliente: TipoCliente;
  ingresos_mensuales: number;
  saldo_capital: number;
  cuotas_pagadas: number;
  cuotas_vencidas: number;
  dias_mora: number;
}

/** Cuota pendiente de un crédito desembolsado (para proyectar el recaudo). */
export interface CuotaProgramada {
  credito_id: string;
  fecha_vencimiento: string;
  valor: number;
}
