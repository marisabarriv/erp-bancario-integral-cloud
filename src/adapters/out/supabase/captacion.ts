// CAPA 2 · ADAPTADORES DE SALIDA — Clientes (CRM), Captación y Operaciones sobre Supabase.
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  CdtRepository,
  ClienteRepository,
  CuentaDestino,
  CuentaRepository,
  DatosCliente,
  OperacionRepository,
  TransaccionReciente,
} from "@/application/ports";
import type { Canal, Cdt, Cliente, Cuenta, Pagina, ResultadoOperacion, TipoCuenta, Transaccion } from "@/domain/entities";
import { exigir, num, textoSeguro } from "./errores";

type Fila = Record<string, unknown>;
const nombreDe = (rel: unknown) => (rel as { nombre?: string } | null)?.nombre ?? undefined;
const numeroDe = (rel: unknown) => (rel as { numero?: string } | null)?.numero ?? undefined;

export function aResultado(r: unknown): ResultadoOperacion {
  const o = (r ?? {}) as Fila;
  return {
    transaccion_id: o.transaccion_id as string | undefined,
    estado: (o.estado as ResultadoOperacion["estado"]) ?? "registrada",
    motivo: o.motivo as string | undefined,
    saldo: o.saldo === undefined ? undefined : num(o.saldo),
    cdt_id: o.cdt_id as string | undefined,
    interes_estimado: o.interes_estimado === undefined ? undefined : num(o.interes_estimado),
  };
}

export class SupabaseClienteRepository implements ClienteRepository {
  constructor(private readonly db: SupabaseClient) {}

  async listar(texto?: string): Promise<Cliente[]> {
    let q = this.db.from("clientes").select("*").order("created_at", { ascending: false }).limit(200);
    if (texto) {
      const t = textoSeguro(texto);
      q = q.or(`nombre.ilike.*${t}*,documento.ilike.*${t}*`);
    }
    return exigir(await q) as Cliente[];
  }

  async obtener(id: string): Promise<Cliente | null> {
    return exigir(await this.db.from("clientes").select("*").eq("id", id).maybeSingle()) as Cliente | null;
  }

  async registrar(d: DatosCliente): Promise<string> {
    return exigir(
      await this.db.rpc("registrar_cliente", {
        p_tipo: d.tipo,
        p_documento: d.documento,
        p_nombre: d.nombre,
        p_email: d.email,
        p_telefono: d.telefono,
        p_ingresos: d.ingresos,
      }),
    ) as string;
  }

  async actualizar(id: string, d: Omit<DatosCliente, "tipo" | "documento">): Promise<void> {
    exigir(
      await this.db.rpc("actualizar_cliente", {
        p_cliente: id,
        p_nombre: d.nombre,
        p_email: d.email,
        p_telefono: d.telefono,
        p_ingresos: d.ingresos,
      }),
    );
  }

  async actualizarKyc(id: string, estado: "aprobado" | "rechazado"): Promise<void> {
    exigir(await this.db.rpc("actualizar_kyc", { p_cliente: id, p_estado: estado }));
  }

  async vincularUsuario(email: string, clienteId: string): Promise<void> {
    exigir(await this.db.rpc("vincular_usuario_cliente", { p_email: email, p_cliente: clienteId }));
  }
}

export class SupabaseCuentaRepository implements CuentaRepository {
  constructor(private readonly db: SupabaseClient) {}

  async listar(filtro?: { clienteId?: string }): Promise<Cuenta[]> {
    let q = this.db.from("cuentas").select("*, clientes(nombre)").order("created_at", { ascending: true });
    if (filtro?.clienteId) q = q.eq("cliente_id", filtro.clienteId);
    const filas = exigir(await q) as Fila[];
    return filas.map((f) => ({ ...(f as unknown as Cuenta), saldo: num(f.saldo), titular: nombreDe(f.clientes) }));
  }

  async obtener(id: string): Promise<Cuenta | null> {
    const f = exigir(await this.db.from("cuentas").select("*, clientes(nombre)").eq("id", id).maybeSingle()) as Fila | null;
    return f ? { ...(f as unknown as Cuenta), saldo: num(f.saldo), titular: nombreDe(f.clientes) } : null;
  }

  async abrir(clienteId: string, tipo: TipoCuenta, oficinaId: string | null): Promise<string> {
    return exigir(
      await this.db.rpc("abrir_cuenta", { p_cliente: clienteId, p_tipo: tipo, p_oficina: oficinaId }),
    ) as string;
  }

  async movimientos(cuentaId: string, pagina: number, tamano: number): Promise<Pagina<Transaccion>> {
    const desde = (pagina - 1) * tamano;
    const res = await this.db
      .from("transacciones")
      .select("*", { count: "exact" })
      .eq("cuenta_id", cuentaId)
      .order("created_at", { ascending: false })
      .range(desde, desde + tamano - 1);
    const filas = exigir(res) as Transaccion[];
    return { filas, total: res.count ?? filas.length, pagina, tamano };
  }

  async buscarPorNumero(numero: string): Promise<CuentaDestino | null> {
    const filas = exigir(await this.db.rpc("buscar_cuenta_destino", { p_numero: numero.trim() })) as CuentaDestino[];
    return filas?.[0] ?? null;
  }
}

export class SupabaseOperacionRepository implements OperacionRepository {
  constructor(private readonly db: SupabaseClient) {}

  async registrar(cuentaId: string, tipo: "deposito" | "retiro", monto: number, canal: Canal): Promise<ResultadoOperacion> {
    return aResultado(
      exigir(await this.db.rpc("registrar_operacion", { p_cuenta: cuentaId, p_tipo: tipo, p_monto: monto, p_canal: canal })),
    );
  }

  async transferir(origenId: string, destinoId: string, monto: number, canal: Canal): Promise<ResultadoOperacion> {
    const r = exigir(
      await this.db.rpc("transferir", { p_origen: origenId, p_destino: destinoId, p_monto: monto, p_canal: canal }),
    ) as Fila;
    if (!r?.salida) return aResultado(r); // la salida fue rechazada
    const salida = aResultado(r.salida);
    const entrada = aResultado(r.entrada);
    return { ...salida, estado: entrada.estado, motivo: entrada.motivo ?? salida.motivo };
  }

  async recientes(limite: number): Promise<TransaccionReciente[]> {
    const filas = exigir(
      await this.db.from("transacciones").select("*, cuentas(numero)").order("created_at", { ascending: false }).limit(limite),
    ) as Fila[];
    return filas.map((f) => ({ ...(f as unknown as Transaccion), monto: num(f.monto), cuenta_numero: numeroDe(f.cuentas) ?? null }));
  }
}

export class SupabaseCdtRepository implements CdtRepository {
  constructor(private readonly db: SupabaseClient) {}

  async listar(): Promise<Cdt[]> {
    const filas = exigir(
      await this.db.from("cdts").select("*, clientes(nombre), cuentas(numero)").order("created_at", { ascending: false }),
    ) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as Cdt),
      monto: num(f.monto),
      interes_estimado: num(f.interes_estimado),
      titular: nombreDe(f.clientes),
      cuenta_numero: numeroDe(f.cuentas),
    }));
  }

  async constituir(cuentaId: string, monto: number, tasaEA: number, plazoDias: number, canal: Canal): Promise<ResultadoOperacion> {
    return aResultado(
      exigir(
        await this.db.rpc("constituir_cdt", {
          p_cuenta: cuentaId,
          p_monto: monto,
          p_tasa_ea: tasaEA,
          p_plazo_dias: plazoDias,
          p_canal: canal,
        }),
      ),
    );
  }
}
