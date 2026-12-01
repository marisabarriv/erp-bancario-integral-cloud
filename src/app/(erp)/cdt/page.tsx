import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { Aviso, Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { FormCdt } from "@/modules/captacion/form-cdt";
import { formatoCOP, formatoFecha, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "CDT" };

export default async function PaginaCdt() {
  const perfil = await requerirPerfil("constituir_cdt");
  const c = await obtenerContenedor();
  const [cdts, cuentas] = await Promise.all([c.uc004.listar(), c.uc005.cuentasVisibles()]);
  const esCliente = perfil.rol === "cliente";

  return (
    <>
      <Encabezado
        titulo="Certificados de depósito a término"
        uc="UC-004"
        dominio="1 · Captación"
        descripcion="Se debita la cuenta con el flujo de 4 pasos, se calcula el vencimiento y el interés (RN-06) y se publica el evento CDTConstituido. Plazos: 90, 180, 360 o 540 días."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo="CDT vigentes" valor={cdts.length} tono="gris" />
        <Indicador titulo="Capital en CDT" valor={formatoCOP(cdts.reduce((s, x) => s + x.monto, 0))} tono="verde" />
        <Indicador titulo="Intereses estimados" valor={formatoCOP(cdts.reduce((s, x) => s + x.interes_estimado, 0))} tono="azul" />
      </div>
      <div className="grid gap-6 xl:grid-cols-5">
        <Tarjeta titulo="CDT constituidos" className="xl:col-span-3">
          {cdts.length ? (
            <TablaContenedor>
              <table className="tabla">
                <thead>
                  <tr>
                    {!esCliente && <th>Titular</th>}
                    <th>Cuenta origen</th>
                    <th className="text-right">Monto</th>
                    <th>Tasa / plazo</th>
                    <th>Vencimiento</th>
                    <th className="text-right">Interés</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {cdts.map((x) => (
                    <tr key={x.id}>
                      {!esCliente && <td>{x.titular}</td>}
                      <td className="font-mono text-xs">{x.cuenta_numero}</td>
                      <td className="text-right tabular-nums">{formatoCOP(x.monto)}</td>
                      <td>
                        {formatoPorcentaje(Number(x.tasa_ea))} · {x.plazo_dias} d
                      </td>
                      <td>{formatoFecha(x.fecha_vencimiento)}</td>
                      <td className="text-right tabular-nums text-emerald-700">{formatoCOP(x.interes_estimado)}</td>
                      <td>
                        <Insignia tono={tonoEstado(x.estado)}>{x.estado}</Insignia>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TablaContenedor>
          ) : (
            <Vacio>No hay CDT constituidos.</Vacio>
          )}
        </Tarjeta>
        <Tarjeta titulo="Constituir CDT" className="xl:col-span-2">
          {cuentas.length ? (
            <FormCdt
              canalPorDefecto={esCliente ? "web" : "oficina"}
              cuentas={cuentas
                .filter((x) => x.estado === "activa")
                .map((x) => ({ id: x.id, etiqueta: `${x.numero} · ${x.titular ?? ""} · saldo ${formatoCOP(x.saldo)}` }))}
            />
          ) : (
            <Aviso tono="ambar">No hay cuentas disponibles para debitar.</Aviso>
          )}
        </Tarjeta>
      </div>
    </>
  );
}
