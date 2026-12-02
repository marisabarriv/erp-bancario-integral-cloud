// CAPA 4 · INFRAESTRUCTURA — Composition root: conecta los adaptadores (Capa 2) con los casos de uso (Capa 3).
// Se crea una instancia por petición, con el JWT del usuario: la RLS de Supabase se aplica siempre.
import { cache } from "react";
import {
  SupabaseCdtRepository,
  SupabaseClienteRepository,
  SupabaseCuentaRepository,
  SupabaseOperacionRepository,
} from "@/adapters/out/supabase/captacion";
import { SupabaseCreditoRepository } from "@/adapters/out/supabase/colocacion";
import {
  SupabaseAnaliticaRepository,
  SupabaseContabilidadRepository,
  SupabaseGobiernoRepository,
  SupabaseRiesgoRepository,
} from "@/adapters/out/supabase/gestion";
import { SupabaseSesionAdapter } from "@/adapters/out/supabase/sesion";
import {
  SupabaseConciliacionRepository,
  SupabaseExpedienteRepository,
  SupabaseModelosRepository,
  SupabasePresupuestoRepository,
  SupabaseRiesgoOperacionalRepository,
  SupabaseTesoreriaRepository,
} from "@/adapters/out/supabase/subdominios";
import * as UC from "@/application/use-cases";
import { crearClienteServidor } from "./supabase/server";

export const obtenerContenedor = cache(async () => {
  const db = await crearClienteServidor();

  // Adaptadores de salida (implementan los puertos)
  const clientes = new SupabaseClienteRepository(db);
  const cuentas = new SupabaseCuentaRepository(db);
  const operaciones = new SupabaseOperacionRepository(db);
  const cdts = new SupabaseCdtRepository(db);
  const creditos = new SupabaseCreditoRepository(db);
  const contabilidad = new SupabaseContabilidadRepository(db);
  const riesgos = new SupabaseRiesgoRepository(db);
  const analitica = new SupabaseAnaliticaRepository(db);
  const gobierno = new SupabaseGobiernoRepository(db);
  const sesion = new SupabaseSesionAdapter(db);
  const tesoreria = new SupabaseTesoreriaRepository(db);
  const presupuesto = new SupabasePresupuestoRepository(db);
  const conciliaciones = new SupabaseConciliacionRepository(db);
  const expedientes = new SupabaseExpedienteRepository(db);
  const riesgoOperacional = new SupabaseRiesgoOperacionalRepository(db);
  const modelos = new SupabaseModelosRepository(db);

  // Casos de uso (puertos de entrada)
  return {
    uc001: new UC.Uc001GestionarClientes(clientes),
    uc002: new UC.Uc002AbrirCuentaAhorro(cuentas),
    uc003: new UC.Uc003AbrirCuentaCorriente(cuentas),
    uc004: new UC.Uc004ConstituirCdt(cdts),
    uc005: new UC.Uc005ConsultarSaldosYMovimientos(cuentas),
    uc006: new UC.Uc006SolicitarCredito(creditos),
    uc007: new UC.Uc007EvaluarCredito(creditos, clientes, cuentas, sesion),
    uc008: new UC.Uc008DesembolsarCredito(creditos),
    uc009: new UC.Uc009AdministrarCuotas(creditos),
    uc010: new UC.Uc010GestionarPagos(operaciones, cuentas, creditos),
    uc011: new UC.Uc011GestionarCartera(creditos),
    uc012: new UC.Uc012GestionarContabilidad(contabilidad),
    uc013: new UC.Uc013AdministrarRiesgos(riesgos),
    uc014: new UC.Uc014GenerarInformesRegulatorios(analitica),
    uc015: new UC.Uc015GestionarIdentidades(sesion, gobierno),
    uc016: new UC.Uc016AdministrarInfraestructura(),
    uc017: new UC.Uc017GestionarRespaldo(gobierno),
    uc018: new UC.Uc018GestionarBI(analitica),
    uc019: new UC.Uc019GestionarAuditoria(gobierno),
    uc020: new UC.Uc020AdministrarCanales(gobierno),
    // Subdominios: tesorería, presupuesto, conciliaciones, expediente digital, riesgo operacional y modelos
    uc021: new UC.Uc021GestionarTesoreria(tesoreria),
    uc022: new UC.Uc022GestionarPresupuesto(presupuesto),
    uc023: new UC.Uc023ConciliarOperaciones(conciliaciones),
    uc024: new UC.Uc024GestionarExpediente(expedientes),
    uc025: new UC.Uc025GestionarRiesgoOperacional(riesgoOperacional),
    uc026: new UC.Uc026ModelosPredictivos(modelos, analitica),
  };
});

export type Contenedor = Awaited<ReturnType<typeof obtenerContenedor>>;
