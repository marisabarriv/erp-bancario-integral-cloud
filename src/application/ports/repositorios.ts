// CAPA 3 · PUERTOS DE SALIDA — interfaces que implementan los adaptadores (Capa 2).
// Los casos de uso dependen de estas interfaces, nunca de Supabase directamente.
import type {
  AlertaRiesgo,
  ArchivoAdjunto,
  BandaLiquidez,
  CategoriaRiesgoOp,
  Conciliacion,
  CreditoRiesgo,
  CuotaProgramada,
  DocumentoCliente,
  EstadoDocumento,
  EstadoRiesgoOp,
  OperacionTesoreria,
  PartidaConciliacion,
  PosicionTesoreria,
  RiesgoOperacional,
  RubroPresupuesto,
  TipoDocumento,
  AsientoContable,
  Canal,
  Cdt,
  Cliente,
  ConfigCanal,
  CreditosPorLinea,
  Credito,
  Cuenta,
  Cuota,
  CuotaCartera,
  EstadoCredito,
  EventoDominio,
  FilaInformeRegulatorio,
  Kpis,
  LineaBalance,
  Oficina,
  OperacionesPorCanal,
  OperacionesPorDia,
  Pagina,
  Perfil,
  RegistroAuditoria,
  ResultadoOperacion,
  Rol,
  TipoCliente,
  TipoCredito,
  TipoCuenta,
  Transaccion,
} from "@/domain/entities";

export interface DatosCliente {
  tipo: TipoCliente;
  documento: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  ingresos: number;
}

export interface ClienteRepository {
  listar(texto?: string): Promise<Cliente[]>;
  obtener(id: string): Promise<Cliente | null>;
  registrar(datos: DatosCliente): Promise<string>;
  actualizar(id: string, datos: Omit<DatosCliente, "tipo" | "documento">): Promise<void>;
  actualizarKyc(id: string, estado: "aprobado" | "rechazado"): Promise<void>;
  vincularUsuario(email: string, clienteId: string): Promise<void>;
}

export interface CuentaDestino {
  id: string;
  numero: string;
  tipo: TipoCuenta;
  titular: string;
}

export interface CuentaRepository {
  listar(filtro?: { clienteId?: string }): Promise<Cuenta[]>;
  obtener(id: string): Promise<Cuenta | null>;
  abrir(clienteId: string, tipo: TipoCuenta, oficinaId: string | null): Promise<string>;
  movimientos(cuentaId: string, pagina: number, tamano: number): Promise<Pagina<Transaccion>>;
  buscarPorNumero(numero: string): Promise<CuentaDestino | null>;
}

export interface TransaccionReciente extends Transaccion {
  cuenta_numero: string | null;
}

export interface OperacionRepository {
  registrar(cuentaId: string, tipo: "deposito" | "retiro", monto: number, canal: Canal): Promise<ResultadoOperacion>;
  transferir(origenId: string, destinoId: string, monto: number, canal: Canal): Promise<ResultadoOperacion>;
  recientes(limite: number): Promise<TransaccionReciente[]>;
}

export interface CdtRepository {
  listar(): Promise<Cdt[]>;
  constituir(cuentaId: string, monto: number, tasaEA: number, plazoDias: number, canal: Canal): Promise<ResultadoOperacion>;
}

export interface DatosSolicitudCredito {
  clienteId: string;
  tipo: TipoCredito;
  monto: number;
  plazoMeses: number;
  cuentaDesembolsoId: string;
}

export type FiltroCartera = "pendiente" | "vencida" | "pagada" | "todas";

export interface CreditoRepository {
  listar(filtro?: { estado?: EstadoCredito }): Promise<Credito[]>;
  obtener(id: string): Promise<Credito | null>;
  solicitar(datos: DatosSolicitudCredito): Promise<string>;
  score(id: string): Promise<number>;
  evaluar(id: string, decision: "aprobar" | "rechazar", observacion: string | null): Promise<{ estado: string; score: number }>;
  desembolsar(id: string, canal: Canal): Promise<ResultadoOperacion>;
  cuotas(creditoId: string): Promise<Cuota[]>;
  pagarCuota(cuotaId: string, cuentaId: string, canal: Canal): Promise<ResultadoOperacion>;
  cartera(filtro: FiltroCartera): Promise<CuotaCartera[]>;
}

export interface AsientoConContexto extends AsientoContable {
  transaccion_tipo: string | null;
  canal: string | null;
}

export interface ContabilidadRepository {
  balance(): Promise<LineaBalance[]>;
  asientos(pagina: number, tamano: number): Promise<Pagina<AsientoConContexto>>;
}

export interface RiesgoRepository {
  alertas(estado?: "abierta" | "cerrada"): Promise<AlertaRiesgo[]>;
  cerrar(id: string, nota: string): Promise<void>;
}

export interface AnaliticaRepository {
  kpis(): Promise<Kpis>;
  operacionesPorCanal(): Promise<OperacionesPorCanal[]>;
  operacionesPorDia(): Promise<OperacionesPorDia[]>;
  creditosPorLinea(): Promise<CreditosPorLinea[]>;
  informeRegulatorio(): Promise<FilaInformeRegulatorio[]>;
}

export interface FiltroAuditoria {
  accion?: string;
  entidad?: string;
  rol?: string;
  desde?: string;
}

export type TablaExportable = "clientes" | "cuentas" | "transacciones" | "creditos" | "cdts";

export interface GobiernoRepository {
  perfiles(): Promise<(Perfil & { cliente_nombre: string | null })[]>;
  asignarRol(usuarioId: string, rol: Rol): Promise<void>;
  auditoria(filtro: FiltroAuditoria, pagina: number, tamano: number): Promise<Pagina<RegistroAuditoria>>;
  eventos(limite: number): Promise<EventoDominio[]>;
  canales(): Promise<ConfigCanal[]>;
  cambiarCanal(canal: Canal, activo: boolean): Promise<void>;
  oficinas(): Promise<Oficina[]>;
  exportar(tabla: TablaExportable): Promise<Record<string, unknown>[]>;
}

/** Puerto de identidad (IAM): autenticación con JWT y perfil con rol. */
export interface SesionPort {
  usuarioActual(): Promise<{ id: string; email: string } | null>;
  perfilActual(): Promise<Perfil | null>;
  iniciarSesion(email: string, password: string): Promise<void>;
  cerrarSesion(): Promise<void>;
}

// ---------- Subdominios (08_subdominios.sql) ----------
export interface TesoreriaRepository {
  posicion(): Promise<PosicionTesoreria>;
  bandasLiquidez(): Promise<BandaLiquidez[]>;
  operaciones(): Promise<OperacionTesoreria[]>;
  invertir(instrumento: string, monto: number, tasaEa: number, plazoDias: number): Promise<string>;
  redimir(operacionId: string): Promise<number>;
}

export interface PresupuestoRepository {
  ejecucion(periodo: string): Promise<RubroPresupuesto[]>;
  periodos(): Promise<string[]>;
  definir(periodo: string, cuentaContable: string, rubro: string, monto: number): Promise<void>;
}

export interface ConciliacionRepository {
  historial(limite: number): Promise<Conciliacion[]>;
  partidas(conciliacionId: string): Promise<PartidaConciliacion[]>;
  ejecutar(): Promise<string>;
}

export interface ExpedienteRepository {
  documentos(clienteId: string): Promise<DocumentoCliente[]>;
  /** Bandeja de revisión: documentos pendientes de todos los clientes. */
  pendientes(): Promise<(DocumentoCliente & { cliente_nombre: string })[]>;
  /** Sube el archivo al almacenamiento de objetos y lo registra en el expediente. */
  cargar(clienteId: string, tipo: TipoDocumento, archivo: ArchivoAdjunto): Promise<string>;
  revisar(documentoId: string, estado: Exclude<EstadoDocumento, "pendiente">, nota: string | null): Promise<void>;
  urlTemporal(ruta: string): Promise<string | null>;
}

export interface DatosRiesgoOperacional {
  categoria: CategoriaRiesgoOp;
  proceso: string;
  descripcion: string;
  probabilidad: number;
  impacto: number;
  perdidaEstimada: number;
}

export interface RiesgoOperacionalRepository {
  listar(): Promise<RiesgoOperacional[]>;
  reportar(datos: DatosRiesgoOperacional): Promise<string>;
  gestionar(id: string, estado: EstadoRiesgoOp, plan: string | null): Promise<void>;
}

export interface ModelosRepository {
  carteraRiesgo(): Promise<CreditoRiesgo[]>;
  cuotasProgramadas(): Promise<CuotaProgramada[]>;
}
