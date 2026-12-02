// CAPA 2 · ADAPTADORES DE SALIDA — Tesorería, presupuesto, conciliaciones, expediente digital,
// riesgo operacional y modelos predictivos sobre Supabase (08_subdominios.sql + Storage).
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ConciliacionRepository,
  DatosRiesgoOperacional,
  ExpedienteRepository,
  ModelosRepository,
  PresupuestoRepository,
  RiesgoOperacionalRepository,
  TesoreriaRepository,
} from "@/application/ports";
import type {
  ArchivoAdjunto,
  BandaLiquidez,
  Conciliacion,
  CreditoRiesgo,
  CuotaProgramada,
  DocumentoCliente,
  EstadoRiesgoOp,
  OperacionTesoreria,
  PartidaConciliacion,
  PosicionTesoreria,
  RiesgoOperacional,
  RubroPresupuesto,
  TipoDocumento,
} from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { exigir, mensajeAmigable, num } from "./errores";

type Fila = Record<string, unknown>;

/** Bucket privado de Supabase Storage para los expedientes (creado en 08_subdominios.sql). */
export const BUCKET_EXPEDIENTES = "expedientes";

export class SupabaseTesoreriaRepository implements TesoreriaRepository {
  constructor(private readonly db: SupabaseClient) {}

  async posicion(): Promise<PosicionTesoreria> {
    const f = (exigir(await this.db.from("v_tesoreria").select("*").maybeSingle()) as Fila | null) ?? {};
    return {
      caja: num(f.caja),
      depositos_ahorro: num(f.depositos_ahorro),
      depositos_corriente: num(f.depositos_corriente),
      depositos_cdt: num(f.depositos_cdt),
      inversiones: num(f.inversiones),
      cartera: num(f.cartera),
      en_transito: num(f.en_transito),
    };
  }

  async bandasLiquidez(): Promise<BandaLiquidez[]> {
    const filas = exigir(await this.db.from("v_brecha_liquidez").select("*").order("banda")) as Fila[];
    return filas.map((f) => ({ banda: num(f.banda), etiqueta: String(f.etiqueta), entradas: num(f.entradas), salidas: num(f.salidas) }));
  }

  async operaciones(): Promise<OperacionTesoreria[]> {
    const filas = exigir(
      await this.db.from("operaciones_tesoreria").select("*").order("created_at", { ascending: false }).limit(50),
    ) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as OperacionTesoreria),
      monto: num(f.monto),
      tasa_ea: num(f.tasa_ea),
      rendimiento: f.rendimiento === null ? null : num(f.rendimiento),
    }));
  }

  async invertir(instrumento: string, monto: number, tasaEa: number, plazoDias: number): Promise<string> {
    return exigir(
      await this.db.rpc("invertir_excedentes", {
        p_instrumento: instrumento,
        p_monto: monto,
        p_tasa_ea: tasaEa,
        p_plazo_dias: plazoDias,
      }),
    ) as string;
  }

  async redimir(operacionId: string): Promise<number> {
    return num(exigir(await this.db.rpc("redimir_inversion", { p_op: operacionId })));
  }
}

export class SupabasePresupuestoRepository implements PresupuestoRepository {
  constructor(private readonly db: SupabaseClient) {}

  async ejecucion(periodo: string): Promise<RubroPresupuesto[]> {
    const filas = exigir(
      await this.db.from("v_ejecucion_presupuestal").select("*").eq("periodo", periodo).order("cuenta_contable"),
    ) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as RubroPresupuesto),
      monto_planeado: num(f.monto_planeado),
      monto_ejecutado: num(f.monto_ejecutado),
    }));
  }

  async periodos(): Promise<string[]> {
    const filas = exigir(await this.db.from("presupuestos").select("periodo").order("periodo", { ascending: false })) as Fila[];
    return [...new Set(filas.map((f) => String(f.periodo)))];
  }

  async definir(periodo: string, cuentaContable: string, rubro: string, monto: number): Promise<void> {
    exigir(
      await this.db.rpc("definir_presupuesto", { p_periodo: periodo, p_cuenta: cuentaContable, p_rubro: rubro, p_monto: monto }),
    );
  }
}

export class SupabaseConciliacionRepository implements ConciliacionRepository {
  constructor(private readonly db: SupabaseClient) {}

  async historial(limite: number): Promise<Conciliacion[]> {
    return exigir(
      await this.db.from("conciliaciones").select("*").order("created_at", { ascending: false }).limit(limite),
    ) as Conciliacion[];
  }

  async partidas(conciliacionId: string): Promise<PartidaConciliacion[]> {
    const filas = exigir(
      await this.db.from("conciliacion_partidas").select("*").eq("conciliacion_id", conciliacionId).order("orden"),
    ) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as PartidaConciliacion),
      saldo_auxiliar: num(f.saldo_auxiliar),
      saldo_contable: num(f.saldo_contable),
      diferencia: num(f.diferencia),
    }));
  }

  async ejecutar(): Promise<string> {
    return exigir(await this.db.rpc("ejecutar_conciliacion")) as string;
  }
}

const nombreSeguro = (n: string) =>
  n
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "_")
    .slice(-80) || "archivo";

export class SupabaseExpedienteRepository implements ExpedienteRepository {
  constructor(private readonly db: SupabaseClient) {}

  async documentos(clienteId: string): Promise<DocumentoCliente[]> {
    const filas = exigir(
      await this.db.from("documentos_cliente").select("*").eq("cliente_id", clienteId).order("created_at", { ascending: false }),
    ) as Fila[];
    return filas.map((f) => ({ ...(f as unknown as DocumentoCliente), tamano_bytes: f.tamano_bytes === null ? null : num(f.tamano_bytes) }));
  }

  async pendientes(): Promise<(DocumentoCliente & { cliente_nombre: string })[]> {
    const filas = exigir(
      await this.db
        .from("documentos_cliente")
        .select("*, clientes(nombre)")
        .eq("estado", "pendiente")
        .order("created_at")
        .limit(100),
    ) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as DocumentoCliente),
      tamano_bytes: f.tamano_bytes === null ? null : num(f.tamano_bytes),
      cliente_nombre: String((f.clientes as { nombre?: string } | null)?.nombre ?? "—"),
    }));
  }

  async cargar(clienteId: string, tipo: TipoDocumento, archivo: ArchivoAdjunto): Promise<string> {
    // La carpeta es el id del cliente: la política de Storage solo deja al cliente escribir en la suya.
    const ruta = `${clienteId}/${crypto.randomUUID()}-${nombreSeguro(archivo.nombre)}`;
    const subida = await this.db.storage
      .from(BUCKET_EXPEDIENTES)
      .upload(ruta, archivo.datos, { contentType: archivo.tipoMime, upsert: false });
    if (subida.error) {
      const m = subida.error.message;
      throw new ErrorDeNegocio(
        /row-level security|unauthorized|not authorized/i.test(m)
          ? "No autorizado para cargar documentos en este expediente"
          : /bucket not found/i.test(m)
            ? "Falta crear el bucket de expedientes: ejecuta 08_subdominios.sql en Supabase"
            : `No se pudo subir el archivo: ${m}`,
      );
    }
    const res = await this.db.rpc("registrar_documento", {
      p_cliente: clienteId,
      p_tipo: tipo,
      p_nombre: archivo.nombre,
      p_ruta: ruta,
      p_tamano: archivo.tamano,
      p_mime: archivo.tipoMime,
    });
    if (res.error) {
      // Compensación: si el registro falla, no se deja el archivo huérfano.
      await this.db.storage.from(BUCKET_EXPEDIENTES).remove([ruta]);
      throw new ErrorDeNegocio(mensajeAmigable(res.error));
    }
    return res.data as string;
  }

  async revisar(documentoId: string, estado: "verificado" | "rechazado", nota: string | null): Promise<void> {
    exigir(await this.db.rpc("revisar_documento", { p_documento: documentoId, p_estado: estado, p_nota: nota }));
  }

  async urlTemporal(ruta: string): Promise<string | null> {
    const { data, error } = await this.db.storage.from(BUCKET_EXPEDIENTES).createSignedUrl(ruta, 120);
    return error ? null : data.signedUrl;
  }
}

export class SupabaseRiesgoOperacionalRepository implements RiesgoOperacionalRepository {
  constructor(private readonly db: SupabaseClient) {}

  async listar(): Promise<RiesgoOperacional[]> {
    const filas = exigir(
      await this.db.from("riesgos_operacionales").select("*").order("created_at", { ascending: false }).limit(200),
    ) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as RiesgoOperacional),
      probabilidad: num(f.probabilidad),
      impacto: num(f.impacto),
      perdida_estimada: num(f.perdida_estimada),
    }));
  }

  async reportar(d: DatosRiesgoOperacional): Promise<string> {
    return exigir(
      await this.db.rpc("reportar_riesgo_operacional", {
        p_categoria: d.categoria,
        p_proceso: d.proceso,
        p_descripcion: d.descripcion,
        p_probabilidad: d.probabilidad,
        p_impacto: d.impacto,
        p_perdida: d.perdidaEstimada,
      }),
    ) as string;
  }

  async gestionar(id: string, estado: EstadoRiesgoOp, plan: string | null): Promise<void> {
    exigir(await this.db.rpc("gestionar_riesgo_operacional", { p_riesgo: id, p_estado: estado, p_plan: plan }));
  }
}

export class SupabaseModelosRepository implements ModelosRepository {
  constructor(private readonly db: SupabaseClient) {}

  async carteraRiesgo(): Promise<CreditoRiesgo[]> {
    const filas = exigir(await this.db.from("v_cartera_riesgo").select("*")) as Fila[];
    return filas.map((f) => ({
      ...(f as unknown as CreditoRiesgo),
      monto: num(f.monto),
      plazo_meses: num(f.plazo_meses),
      tasa_mensual: num(f.tasa_mensual),
      cuota_estimada: f.cuota_estimada === null ? null : num(f.cuota_estimada),
      score: f.score === null ? null : num(f.score),
      ingresos_mensuales: num(f.ingresos_mensuales),
      saldo_capital: num(f.saldo_capital),
      cuotas_pagadas: num(f.cuotas_pagadas),
      cuotas_vencidas: num(f.cuotas_vencidas),
      dias_mora: num(f.dias_mora),
    }));
  }

  async cuotasProgramadas(): Promise<CuotaProgramada[]> {
    const filas = exigir(
      await this.db
        .from("cuotas")
        .select("credito_id, fecha_vencimiento, valor, creditos!inner(estado)")
        .eq("estado", "pendiente")
        .eq("creditos.estado", "desembolsado")
        .order("fecha_vencimiento")
        .limit(2000),
    ) as Fila[];
    return filas.map((f) => ({ credito_id: String(f.credito_id), fecha_vencimiento: String(f.fecha_vencimiento), valor: num(f.valor) }));
  }
}
