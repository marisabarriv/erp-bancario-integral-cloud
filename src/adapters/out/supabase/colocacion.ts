// CAPA 2 · ADAPTADOR DE SALIDA — Colocación (créditos, cuotas y cartera) sobre Supabase.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreditoRepository, DatosSolicitudCredito, FiltroCartera } from "@/application/ports";
import type { Canal, Credito, Cuota, CuotaCartera, EstadoCredito, ResultadoOperacion } from "@/domain/entities";
import { aResultado } from "./captacion";
import { exigir, num } from "./errores";

type Fila = Record<string, unknown>;

const aCredito = (f: Fila): Credito => ({
  ...(f as unknown as Credito),
  monto: num(f.monto),
  tasa_mensual: num(f.tasa_mensual),
  cuota_estimada: f.cuota_estimada === null ? null : num(f.cuota_estimada),
  titular: (f.clientes as { nombre?: string } | null)?.nombre,
  cuenta_numero: (f.cuentas as { numero?: string } | null)?.numero,
});

const aCuota = (f: Fila): Cuota => ({
  ...(f as unknown as Cuota),
  capital: num(f.capital),
  interes: num(f.interes),
  valor: num(f.valor),
  saldo_despues: num(f.saldo_despues),
});

export class SupabaseCreditoRepository implements CreditoRepository {
  constructor(private readonly db: SupabaseClient) {}

  async listar(filtro?: { estado?: EstadoCredito }): Promise<Credito[]> {
    let q = this.db.from("creditos").select("*, clientes(nombre), cuentas(numero)").order("created_at", { ascending: false });
    if (filtro?.estado) q = q.eq("estado", filtro.estado);
    return (exigir(await q) as Fila[]).map(aCredito);
  }

  async obtener(id: string): Promise<Credito | null> {
    const f = exigir(
      await this.db.from("creditos").select("*, clientes(nombre), cuentas(numero)").eq("id", id).maybeSingle(),
    ) as Fila | null;
    return f ? aCredito(f) : null;
  }

  async solicitar(d: DatosSolicitudCredito): Promise<string> {
    return exigir(
      await this.db.rpc("solicitar_credito", {
        p_cliente: d.clienteId,
        p_tipo: d.tipo,
        p_monto: d.monto,
        p_plazo: d.plazoMeses,
        p_cuenta_desembolso: d.cuentaDesembolsoId,
      }),
    ) as string;
  }

  async score(id: string): Promise<number> {
    return num(exigir(await this.db.rpc("score_credito", { p_credito: id })));
  }

  async evaluar(id: string, decision: "aprobar" | "rechazar", observacion: string | null) {
    const r = exigir(
      await this.db.rpc("evaluar_credito", { p_credito: id, p_decision: decision, p_observacion: observacion }),
    ) as Fila;
    return { estado: String(r?.estado ?? decision), score: num(r?.score) };
  }

  async desembolsar(id: string, canal: Canal): Promise<ResultadoOperacion> {
    return aResultado(exigir(await this.db.rpc("desembolsar_credito", { p_credito: id, p_canal: canal })));
  }

  async cuotas(creditoId: string): Promise<Cuota[]> {
    const filas = exigir(
      await this.db.from("cuotas").select("*").eq("credito_id", creditoId).order("numero", { ascending: true }),
    ) as Fila[];
    return filas.map(aCuota);
  }

  async pagarCuota(cuotaId: string, cuentaId: string, canal: Canal): Promise<ResultadoOperacion> {
    return aResultado(exigir(await this.db.rpc("pagar_cuota", { p_cuota: cuotaId, p_cuenta: cuentaId, p_canal: canal })));
  }

  async cartera(filtro: FiltroCartera): Promise<CuotaCartera[]> {
    let q = this.db
      .from("cuotas")
      .select("*, creditos!inner(tipo, cliente_id, clientes(nombre, documento))")
      .order("fecha_vencimiento", { ascending: true })
      .limit(300);
    const hoy = new Date().toISOString().slice(0, 10);
    if (filtro === "pendiente") q = q.eq("estado", "pendiente");
    if (filtro === "pagada") q = q.eq("estado", "pagada");
    if (filtro === "vencida") q = q.eq("estado", "pendiente").lt("fecha_vencimiento", hoy);
    const filas = exigir(await q) as Fila[];
    return filas.map((f) => {
      const cr = (f.creditos ?? {}) as { tipo: CuotaCartera["credito_tipo"]; cliente_id: string; clientes?: { nombre?: string; documento?: string } };
      return {
        ...aCuota(f),
        credito_tipo: cr.tipo,
        cliente_id: cr.cliente_id,
        titular: cr.clientes?.nombre ?? "—",
        documento: cr.clientes?.documento ?? "—",
      };
    });
  }
}
