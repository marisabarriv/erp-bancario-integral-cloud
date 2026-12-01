// CAPA 2 · ADAPTADORES DE SALIDA — Gestión financiera, Riesgos, BI y Gobierno sobre Supabase.
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AnaliticaRepository,
  AsientoConContexto,
  ContabilidadRepository,
  FiltroAuditoria,
  GobiernoRepository,
  RiesgoRepository,
  TablaExportable,
} from "@/application/ports";
import type {
  AlertaRiesgo,
  Canal,
  ConfigCanal,
  CreditosPorLinea,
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
  Rol,
} from "@/domain/entities";
import { exigir, num } from "./errores";

type Fila = Record<string, unknown>;

export class SupabaseContabilidadRepository implements ContabilidadRepository {
  constructor(private readonly db: SupabaseClient) {}

  async balance(): Promise<LineaBalance[]> {
    const filas = exigir(await this.db.from("v_balance_contable").select("*")) as Fila[];
    return filas.map((f) => ({
      cuenta_contable: String(f.cuenta_contable),
      debitos: num(f.debitos),
      creditos: num(f.creditos),
      saldo: num(f.saldo),
    }));
  }

  async asientos(pagina: number, tamano: number): Promise<Pagina<AsientoConContexto>> {
    const desde = (pagina - 1) * tamano;
    const res = await this.db
      .from("asientos_contables")
      .select("*, transacciones(tipo, canal)", { count: "exact" })
      .order("id", { ascending: false })
      .range(desde, desde + tamano - 1);
    const filas = (exigir(res) as Fila[]).map((f) => {
      const t = f.transacciones as { tipo?: string; canal?: string } | null;
      return {
        ...(f as unknown as AsientoConContexto),
        debito: num(f.debito),
        credito: num(f.credito),
        transaccion_tipo: t?.tipo ?? null,
        canal: t?.canal ?? null,
      };
    });
    return { filas, total: res.count ?? filas.length, pagina, tamano };
  }
}

export class SupabaseRiesgoRepository implements RiesgoRepository {
  constructor(private readonly db: SupabaseClient) {}

  async alertas(estado?: "abierta" | "cerrada"): Promise<AlertaRiesgo[]> {
    let q = this.db
      .from("alertas_riesgo")
      .select("*, transacciones(monto, tipo, cuentas(numero))")
      .order("created_at", { ascending: false })
      .limit(200);
    if (estado) q = q.eq("estado", estado);
    return (exigir(await q) as Fila[]).map((f) => {
      const t = f.transacciones as { monto?: number; cuentas?: { numero?: string } } | null;
      return {
        ...(f as unknown as AlertaRiesgo),
        monto: t?.monto === undefined ? null : num(t.monto),
        cuenta_numero: t?.cuentas?.numero ?? null,
      };
    });
  }

  async cerrar(id: string, nota: string): Promise<void> {
    exigir(await this.db.rpc("cerrar_alerta", { p_alerta: id, p_nota: nota }));
  }
}

export class SupabaseAnaliticaRepository implements AnaliticaRepository {
  constructor(private readonly db: SupabaseClient) {}

  async kpis(): Promise<Kpis> {
    const f = (exigir(await this.db.from("v_kpis").select("*").maybeSingle()) ?? {}) as Fila;
    return {
      captacion_cuentas: num(f.captacion_cuentas),
      captacion_cdt: num(f.captacion_cdt),
      cartera_vigente: num(f.cartera_vigente),
      clientes: num(f.clientes),
      operaciones_ok: num(f.operaciones_ok),
      operaciones_rechazadas: num(f.operaciones_rechazadas),
      alertas_abiertas: num(f.alertas_abiertas),
    };
  }

  async operacionesPorCanal(): Promise<OperacionesPorCanal[]> {
    const filas = exigir(await this.db.from("v_operaciones_por_canal").select("*")) as Fila[];
    return filas.map((f) => ({ canal: f.canal as Canal, operaciones: num(f.operaciones), monto: num(f.monto) }));
  }

  async operacionesPorDia(): Promise<OperacionesPorDia[]> {
    const filas = exigir(await this.db.from("v_operaciones_por_dia").select("*")) as Fila[];
    return filas.map((f) => ({ dia: String(f.dia), operaciones: num(f.operaciones), monto: num(f.monto) }));
  }

  async creditosPorLinea(): Promise<CreditosPorLinea[]> {
    const filas = exigir(await this.db.from("v_creditos_por_linea").select("*")) as Fila[];
    return filas.map((f) => ({
      tipo: f.tipo as CreditosPorLinea["tipo"],
      estado: f.estado as CreditosPorLinea["estado"],
      creditos: num(f.creditos),
      monto: num(f.monto),
    }));
  }

  async informeRegulatorio(): Promise<FilaInformeRegulatorio[]> {
    const filas = exigir(await this.db.from("v_informe_regulatorio").select("*").limit(5000)) as Fila[];
    return filas.map((f) => ({ ...(f as unknown as FilaInformeRegulatorio), monto: num(f.monto) }));
  }
}

export class SupabaseGobiernoRepository implements GobiernoRepository {
  constructor(private readonly db: SupabaseClient) {}

  async perfiles() {
    const filas = exigir(await this.db.from("perfiles").select("*, clientes(nombre)").order("email")) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as Perfil),
      cliente_nombre: (f.clientes as { nombre?: string } | null)?.nombre ?? null,
    }));
  }

  async asignarRol(usuarioId: string, rol: Rol): Promise<void> {
    exigir(await this.db.rpc("asignar_rol", { p_usuario: usuarioId, p_rol: rol }));
  }

  async auditoria(filtro: FiltroAuditoria, pagina: number, tamano: number): Promise<Pagina<RegistroAuditoria>> {
    const desde = (pagina - 1) * tamano;
    let q = this.db.from("auditoria").select("*", { count: "exact" });
    if (filtro.accion) q = q.eq("accion", filtro.accion);
    if (filtro.entidad) q = q.eq("entidad", filtro.entidad);
    if (filtro.rol) q = q.eq("rol", filtro.rol);
    if (filtro.desde) q = q.gte("created_at", filtro.desde);
    const res = await q.order("id", { ascending: false }).range(desde, desde + tamano - 1);
    const filas = exigir(res) as RegistroAuditoria[];
    // Enriquecer con el correo del usuario (perfiles es legible para el personal).
    const ids = [...new Set(filas.map((f) => f.usuario_id).filter(Boolean))] as string[];
    const correos = new Map<string, string>();
    if (ids.length) {
      const perfiles = (await this.db.from("perfiles").select("id, email").in("id", ids)).data ?? [];
      for (const p of perfiles as { id: string; email: string }[]) correos.set(p.id, p.email);
    }
    return {
      filas: filas.map((f) => ({ ...f, usuario_email: f.usuario_id ? (correos.get(f.usuario_id) ?? null) : null })),
      total: res.count ?? filas.length,
      pagina,
      tamano,
    };
  }

  async eventos(limite: number): Promise<EventoDominio[]> {
    return exigir(
      await this.db.from("eventos").select("*").order("id", { ascending: false }).limit(limite),
    ) as EventoDominio[];
  }

  async canales(): Promise<ConfigCanal[]> {
    return exigir(await this.db.from("canales").select("*").order("canal")) as ConfigCanal[];
  }

  async cambiarCanal(canal: Canal, activo: boolean): Promise<void> {
    exigir(await this.db.rpc("cambiar_canal", { p_canal: canal, p_activo: activo }));
  }

  async oficinas(): Promise<Oficina[]> {
    return exigir(await this.db.from("oficinas").select("id, nombre, ciudad").order("nombre")) as Oficina[];
  }

  async exportar(tabla: TablaExportable): Promise<Record<string, unknown>[]> {
    return exigir(await this.db.from(tabla).select("*").limit(10000)) as Record<string, unknown>[];
  }
}
