// Tabla de transacciones (UC-005 / UC-010), compartida por cuentas y operaciones.
import type { Transaccion } from "@/domain/entities";
import { ES_ABONO, ETIQUETA_CANAL, ETIQUETA_TRX, formatoCOP, formatoFechaHora, tonoEstado } from "@/adapters/presenters/formato";
import { Insignia, Vacio } from "@/components/ui";

export function TablaTransacciones({ filas, conCuenta = false }: { filas: (Transaccion & { cuenta_numero?: string | null })[]; conCuenta?: boolean }) {
  if (!filas.length) return <Vacio>Sin movimientos.</Vacio>;
  return (
    <table className="tabla">
      <thead>
        <tr>
          <th>Fecha</th>
          {conCuenta && <th>Cuenta</th>}
          <th>Tipo</th>
          <th>Canal</th>
          <th className="text-right">Monto</th>
          <th className="text-right">Saldo</th>
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((t) => {
          const abono = ES_ABONO[t.tipo];
          return (
            <tr key={t.id}>
              <td className="whitespace-nowrap text-slate-500">{formatoFechaHora(t.created_at)}</td>
              {conCuenta && <td className="font-mono text-xs">{t.cuenta_numero ?? "—"}</td>}
              <td>{ETIQUETA_TRX[t.tipo]}</td>
              <td>{ETIQUETA_CANAL[t.canal]}</td>
              <td className={`text-right tabular-nums ${t.estado === "rechazada" ? "text-slate-400 line-through" : abono ? "text-emerald-700" : "text-slate-900"}`}>
                {abono ? "+" : "−"}
                {formatoCOP(t.monto)}
              </td>
              <td className="text-right tabular-nums text-slate-600">{t.saldo_resultante === null ? "—" : formatoCOP(t.saldo_resultante)}</td>
              <td>
                <Insignia tono={tonoEstado(t.estado)}>{t.estado}</Insignia>
                {t.motivo_rechazo && <span className="ml-2 text-xs text-red-600">{t.motivo_rechazo}</span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
