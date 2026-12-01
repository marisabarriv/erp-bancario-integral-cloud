// Dominio 2 · Colocación: tablas y paneles de evaluación, desembolso y pago (UC-007 a UC-011).
import Link from "next/link";
import type { Credito, Cuota } from "@/domain/entities";
import type { DesgloseScore } from "@/domain/rules/credito";
import { SCORE_MINIMO } from "@/domain/rules/credito";
import { desembolsarCreditoAccion, evaluarCreditoAccion } from "@/adapters/in/acciones/colocacion";
import { pagarCuotaAccion } from "@/adapters/in/acciones/operaciones";
import { ETIQUETA_CANAL, ETIQUETA_CREDITO, formatoCOP, formatoFecha, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";
import { CANALES } from "@/domain/entities";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Aviso, Campo, cx, Insignia, Vacio } from "@/components/ui";

export function TablaCreditos({ creditos, conTitular }: { creditos: Credito[]; conTitular: boolean }) {
  if (!creditos.length) return <Vacio>No hay créditos.</Vacio>;
  return (
    <table className="tabla">
      <thead>
        <tr>
          {conTitular && <th>Titular</th>}
          <th>Línea</th>
          <th className="text-right">Monto</th>
          <th>Plazo</th>
          <th className="text-right">Cuota</th>
          <th>Score</th>
          <th>Estado</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {creditos.map((x) => (
          <tr key={x.id}>
            {conTitular && <td>{x.titular}</td>}
            <td>{ETIQUETA_CREDITO[x.tipo]}</td>
            <td className="text-right tabular-nums">{formatoCOP(x.monto)}</td>
            <td>{x.plazo_meses} meses</td>
            <td className="text-right tabular-nums">{formatoCOP(x.cuota_estimada)}</td>
            <td className="tabular-nums">{x.score ?? "—"}</td>
            <td>
              <Insignia tono={tonoEstado(x.estado)}>{x.estado}</Insignia>
            </td>
            <td className="text-right">
              <Link href={`/creditos/${x.id}`} className="text-sm font-medium text-marca-claro hover:underline">
                Ver →
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Barra({ etiqueta, valor, maximo }: { etiqueta: string; valor: number; maximo: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs">
        <span className="text-slate-600">{etiqueta}</span>
        <span className="font-medium tabular-nums">
          {Math.round(valor)} / {maximo}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-slate-100">
        <div className="h-2 rounded-full bg-marca-claro" style={{ width: `${Math.min(100, (valor / maximo) * 100)}%` }} />
      </div>
    </div>
  );
}

export function PanelEvaluacion({
  creditoId,
  desglose,
  scoreOficial,
  requiereComite,
  esGerente,
}: {
  creditoId: string;
  desglose: DesgloseScore;
  scoreOficial: number;
  requiereComite: boolean;
  esGerente: boolean;
}) {
  const bloqueadoPorComite = requiereComite && !esGerente;
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">Score (backend · score_credito)</p>
          <p className={cx("text-4xl font-semibold tabular-nums", scoreOficial >= SCORE_MINIMO ? "text-emerald-700" : "text-red-600")}>
            {scoreOficial}
          </p>
        </div>
        <Insignia tono={scoreOficial >= SCORE_MINIMO ? "verde" : "rojo"}>
          {scoreOficial >= SCORE_MINIMO ? `Aprobable (≥ ${SCORE_MINIMO})` : `Insuficiente (< ${SCORE_MINIMO})`}
        </Insignia>
      </div>
      <div className="space-y-2 rounded-lg bg-slate-50 p-3">
        <p className="text-xs font-semibold text-slate-600">Desglose con la regla RN-04 (Capa 1) · total {desglose.total}</p>
        <Barra etiqueta="Base" valor={desglose.base} maximo={400} />
        <Barra etiqueta="KYC aprobado" valor={desglose.kyc} maximo={100} />
        <Barra etiqueta="Capacidad de pago (cuota / ingresos)" valor={desglose.capacidadPago} maximo={300} />
        <Barra etiqueta="Respaldo en depósitos" valor={desglose.respaldo} maximo={200} />
      </div>
      {bloqueadoPorComite ? (
        <Aviso tono="ambar">Crédito mayor a 200.000.000: solo el gerente puede evaluarlo (comité).</Aviso>
      ) : (
        <FormularioAccion accion={evaluarCreditoAccion} className="space-y-3">
          <input type="hidden" name="credito_id" value={creditoId} />
          <Campo etiqueta="Observación">
            <input name="observacion" className="campo" placeholder="Capacidad de pago suficiente…" />
          </Campo>
          <div className="flex gap-2">
            <BotonEnviar variante="exito" name="decision" value="aprobar">
              Aprobar
            </BotonEnviar>
            <BotonEnviar variante="peligro" name="decision" value="rechazar">
              Rechazar
            </BotonEnviar>
          </div>
        </FormularioAccion>
      )}
    </div>
  );
}

export function FormDesembolso({ creditoId }: { creditoId: string }) {
  return (
    <FormularioAccion accion={desembolsarCreditoAccion} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="credito_id" value={creditoId} />
      <Campo etiqueta="Canal">
        <select name="canal" defaultValue="oficina" className="campo">
          {CANALES.map((c) => (
            <option key={c} value={c}>
              {ETIQUETA_CANAL[c]}
            </option>
          ))}
        </select>
      </Campo>
      <BotonEnviar>Desembolsar y generar amortización</BotonEnviar>
    </FormularioAccion>
  );
}

function FormPagarCuota({ cuota, cuentas, canal }: { cuota: Cuota; cuentas: { id: string; etiqueta: string }[]; canal: string }) {
  return (
    <FormularioAccion accion={pagarCuotaAccion} compacto className="flex flex-wrap items-center justify-end gap-1">
      <input type="hidden" name="cuota_id" value={cuota.id} />
      <input type="hidden" name="canal" value={canal} />
      <select name="cuenta_id" className="campo h-7 w-44 py-0 text-xs" aria-label="Cuenta de pago">
        {cuentas.map((c) => (
          <option key={c.id} value={c.id}>
            {c.etiqueta}
          </option>
        ))}
      </select>
      <BotonEnviar tam="sm">Pagar</BotonEnviar>
    </FormularioAccion>
  );
}

export function TablaAmortizacion({
  cuotas,
  puedePagar,
  cuentasPago,
  canal,
}: {
  cuotas: Cuota[];
  puedePagar: boolean;
  cuentasPago: { id: string; etiqueta: string }[];
  canal: string;
}) {
  const proxima = cuotas.find((c) => c.estado === "pendiente")?.id;
  return (
    <table className="tabla">
      <thead>
        <tr>
          <th>#</th>
          <th>Vence</th>
          <th className="text-right">Capital</th>
          <th className="text-right">Interés</th>
          <th className="text-right">Cuota</th>
          <th className="text-right">Saldo</th>
          <th>Estado</th>
          {puedePagar && <th className="text-right">Pago</th>}
        </tr>
      </thead>
      <tbody>
        {cuotas.map((q) => (
          <tr key={q.id} className={q.id === proxima ? "bg-amber-50/50" : undefined}>
            <td className="tabular-nums">{q.numero}</td>
            <td>{formatoFecha(q.fecha_vencimiento)}</td>
            <td className="text-right tabular-nums">{formatoCOP(q.capital)}</td>
            <td className="text-right tabular-nums text-slate-600">{formatoCOP(q.interes)}</td>
            <td className="text-right font-medium tabular-nums">{formatoCOP(q.valor)}</td>
            <td className="text-right tabular-nums text-slate-600">{formatoCOP(q.saldo_despues)}</td>
            <td>
              <Insignia tono={tonoEstado(q.estado)}>{q.estado}</Insignia>
            </td>
            {puedePagar && (
              <td className="text-right">
                {q.id === proxima && cuentasPago.length > 0 ? <FormPagarCuota cuota={q} cuentas={cuentasPago} canal={canal} /> : null}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ResumenCredito({ credito }: { credito: Credito }) {
  const filas: [string, string][] = [
    ["Línea", ETIQUETA_CREDITO[credito.tipo]],
    ["Monto", formatoCOP(credito.monto)],
    ["Plazo", `${credito.plazo_meses} meses`],
    ["Tasa mensual", formatoPorcentaje(credito.tasa_mensual, 2)],
    ["Cuota estimada", formatoCOP(credito.cuota_estimada)],
    ["Cuenta de desembolso", credito.cuenta_numero ?? "—"],
    ["Solicitado", formatoFecha(credito.created_at)],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
      {filas.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-slate-500">{k}</dt>
          <dd className="text-right font-medium tabular-nums">{v}</dd>
        </div>
      ))}
      {credito.observacion && (
        <>
          <dt className="text-slate-500">Observación</dt>
          <dd className="text-right">{credito.observacion}</dd>
        </>
      )}
    </dl>
  );
}
