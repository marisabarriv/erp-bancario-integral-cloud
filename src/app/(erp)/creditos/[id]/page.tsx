import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { generarTablaAmortizacion } from "@/domain/rules/credito";
import { Aviso, claseBoton, Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta } from "@/components/ui";
import { FormDesembolso, PanelEvaluacion, ResumenCredito, TablaAmortizacion } from "@/modules/colocacion/componentes";
import { ETIQUETA_CREDITO, formatoCOP, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Crédito" };

export default async function PaginaCredito({ params }: PageProps<"/creditos/[id]">) {
  const perfil = await requerirPerfil();
  const { id } = await params;
  const c = await obtenerContenedor();
  const { credito, cuotas, resumen } = await c.uc009.detalle(id);
  if (!credito) notFound();

  const evaluar = credito.estado === "solicitado" && puede(perfil.rol, "evaluar_credito");
  const analisis = evaluar ? await c.uc007.analizar(id) : null;
  const puedePagar = puede(perfil.rol, "pagar_cuota") && credito.estado === "desembolsado";
  const cuentasPago = puedePagar
    ? (await c.uc005.cuentasVisibles(credito.cliente_id)).map((x) => ({ id: x.id, etiqueta: `${x.numero} · ${formatoCOP(x.saldo)}` }))
    : [];
  const vistaPrevia = credito.estado === "solicitado" || credito.estado === "aprobado";
  const modelo =
    puede(perfil.rol, "ver_modelos") || puede(perfil.rol, "evaluar_credito") ? await c.uc026.evaluarCredito(id).catch(() => null) : null;

  return (
    <>
      <Encabezado
        titulo={`Crédito ${ETIQUETA_CREDITO[credito.tipo].toLowerCase()} · ${formatoCOP(credito.monto)}`}
        uc={credito.estado === "solicitado" ? "UC-007" : credito.estado === "aprobado" ? "UC-008" : "UC-009 · UC-010"}
        dominio="2 · Colocación"
        descripcion={credito.titular ? `Titular: ${credito.titular}` : undefined}
        acciones={
          <>
            <Insignia tono={tonoEstado(credito.estado)}>{credito.estado}</Insignia>
            <Link href="/creditos" className={claseBoton("secundario", "sm")}>
              ← Créditos
            </Link>
          </>
        }
      />

      {credito.estado === "desembolsado" || credito.estado === "pagado" ? (
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <Indicador titulo="Cuotas pagadas" valor={`${resumen.pagadas} / ${resumen.total}`} tono="verde" />
          <Indicador titulo="Capital pagado" valor={formatoCOP(resumen.capitalPagado)} tono="azul" />
          <Indicador titulo="Saldo de capital" valor={formatoCOP(resumen.saldoPendiente)} tono="violeta" />
          <Indicador titulo="Próxima cuota" valor={resumen.proxima ? formatoCOP(resumen.proxima.valor) : "—"} detalle={resumen.proxima ? `Cuota ${resumen.proxima.numero}` : "Crédito pagado"} tono="ambar" />
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <Tarjeta titulo="Condiciones">
          <ResumenCredito credito={credito} />
        </Tarjeta>

        <div className="space-y-6 lg:col-span-2">
          {analisis && (
            <Tarjeta titulo="Evaluación de riesgo crediticio (UC-007)">
              <PanelEvaluacion
                creditoId={credito.id}
                desglose={analisis.desglose}
                scoreOficial={analisis.scoreOficial}
                requiereComite={analisis.requiereComite}
                esGerente={perfil.rol === "gerente"}
              />
            </Tarjeta>
          )}
          {credito.estado === "solicitado" && !evaluar && <Aviso>El crédito está en evaluación por un analista de crédito.</Aviso>}
          {credito.estado === "aprobado" &&
            (puede(perfil.rol, "desembolsar_credito") ? (
              <Tarjeta titulo="Desembolso (UC-008)">
                <p className="mb-3 text-sm text-slate-600">
                  Abona {formatoCOP(credito.monto)} en la cuenta {credito.cuenta_numero} con el flujo de 4 pasos, genera {credito.plazo_meses} cuotas
                  (sistema francés) y publica <code>CreditoDesembolsado</code>.
                </p>
                <FormDesembolso creditoId={credito.id} />
              </Tarjeta>
            ) : (
              <Aviso tono="verde">Crédito aprobado: pendiente de desembolso por un cajero.</Aviso>
            ))}
          {credito.estado === "rechazado" && <Aviso tono="rojo">Crédito rechazado (score {credito.score ?? "—"}).</Aviso>}
          {modelo && (
            <Tarjeta
              titulo="Modelo predictivo de incumplimiento (UC-026)"
              extra={
                <Link href="/modelos" className="text-xs text-marca-claro hover:underline">
                  Ver cartera →
                </Link>
              }
            >
              <div className="grid gap-3 sm:grid-cols-4">
                <Indicador titulo="PD" valor={formatoPorcentaje(modelo.pd)} tono={modelo.pd >= 0.15 ? "rojo" : modelo.pd >= 0.05 ? "ambar" : "verde"} />
                <Indicador titulo="LGD" valor={formatoPorcentaje(modelo.lgd, 0)} tono="gris" />
                <Indicador titulo="Pérdida esperada" valor={formatoCOP(modelo.perdidaEsperada)} detalle={`EAD ${formatoCOP(modelo.ead)}`} tono="violeta" />
                <Indicador titulo="Calificación" valor={modelo.calificacion} detalle={modelo.dias_mora ? `${modelo.dias_mora} días de mora` : "Al día"} tono="azul" />
              </div>
            </Tarjeta>
          )}
        </div>
      </div>

      <Tarjeta
        className="mt-6"
        titulo={vistaPrevia ? "Vista previa del plan de pagos (regla de dominio)" : "Plan de amortización (UC-009)"}
        extra={puedePagar ? <span className="text-xs text-slate-500">Se paga en orden: la próxima cuota está resaltada</span> : undefined}
      >
        <TablaContenedor>
          {vistaPrevia ? (
            <table className="tabla">
              <thead>
                <tr>
                  <th>#</th>
                  <th className="text-right">Capital</th>
                  <th className="text-right">Interés</th>
                  <th className="text-right">Cuota</th>
                  <th className="text-right">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {generarTablaAmortizacion(credito.monto, credito.tasa_mensual, credito.plazo_meses).map((f) => (
                  <tr key={f.numero}>
                    <td>{f.numero}</td>
                    <td className="text-right tabular-nums">{formatoCOP(f.capital)}</td>
                    <td className="text-right tabular-nums text-slate-600">{formatoCOP(f.interes)}</td>
                    <td className="text-right tabular-nums">{formatoCOP(f.valor)}</td>
                    <td className="text-right tabular-nums text-slate-600">{formatoCOP(f.saldoDespues)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <TablaAmortizacion cuotas={cuotas} puedePagar={puedePagar} cuentasPago={cuentasPago} canal={perfil.rol === "cliente" ? "web" : "oficina"} />
          )}
        </TablaContenedor>
      </Tarjeta>
    </>
  );
}
