import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { definirPresupuestoAccion } from "@/adapters/in/acciones/subdominios";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Campo, Encabezado, Filtros, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { GraficaPresupuesto } from "@/modules/gestion/graficas";
import { formatoCOP, formatoPorcentaje } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Presupuesto" };

/** Cuentas del libro mayor que se pueden presupuestar. */
const CUENTAS = [
  ["2105 Depósitos de ahorro", "Captación en ahorro"],
  ["2110 Depósitos en cuenta corriente", "Captación en corriente"],
  ["2107 Certificados de depósito a término", "Captación en CDT"],
  ["1410 Cartera de créditos", "Colocación de cartera"],
  ["4102 Ingresos por intereses", "Ingresos por intereses"],
  ["4103 Rendimientos de inversiones", "Rendimientos de inversiones"],
  ["1302 Inversiones de tesorería", "Inversiones de tesorería"],
];

const TONO = { verde: "verde", ambar: "ambar", rojo: "rojo" } as const;

export default async function PaginaPresupuesto({ searchParams }: PageProps<"/presupuesto">) {
  const perfil = await requerirPerfil("ver_presupuesto");
  const { periodo: p } = await searchParams;
  const actual = new Date().toISOString().slice(0, 7);
  const periodo = typeof p === "string" && /^\d{4}-\d{2}$/.test(p) ? p : actual;
  const c = await obtenerContenedor();
  const { filas, periodos, total } = await c.uc022.consultar(periodo);
  const opciones = [...new Set([actual, ...periodos])].sort().reverse().slice(0, 6).map((v) => ({ valor: v, etiqueta: v }));

  return (
    <>
      <Encabezado
        titulo="Presupuesto: planeado vs. ejecutado"
        uc="UC-022"
        dominio="5 · Gestión financiera"
        descripcion="El ejecutado de cada rubro se calcula del libro mayor (movimiento neto del mes según la naturaleza de la cuenta), así el presupuesto queda integrado con la contabilidad. Semáforo: ≥ 90 % verde, 70 a 90 % ámbar y < 70 % rojo."
        acciones={<Filtros opciones={opciones} actual={periodo} href={(v) => `/presupuesto?periodo=${v}`} />}
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo={`Planeado ${periodo}`} valor={formatoCOP(total.planeado)} tono="gris" />
        <Indicador titulo="Ejecutado" valor={formatoCOP(total.ejecutado)} detalle={`Desviación ${formatoCOP(total.desviacion)}`} tono="azul" />
        <Indicador titulo="Ejecución global" valor={formatoPorcentaje(total.porcentaje, 1)} tono={TONO[total.semaforo]} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Ejecución por rubro" className="xl:col-span-2">
          {filas.length ? (
            <>
              <GraficaPresupuesto datos={filas} />
              <TablaContenedor>
                <table className="tabla mt-2">
                  <thead>
                    <tr>
                      <th>Rubro</th>
                      <th>Cuenta</th>
                      <th className="text-right">Planeado</th>
                      <th className="text-right">Ejecutado</th>
                      <th className="text-right">Desviación</th>
                      <th>Ejecución</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filas.map((f) => (
                      <tr key={f.id}>
                        <td className="font-medium">{f.rubro}</td>
                        <td className="text-xs text-slate-500">{f.cuenta_contable}</td>
                        <td className="text-right tabular-nums">{formatoCOP(f.monto_planeado)}</td>
                        <td className="text-right tabular-nums">{formatoCOP(f.monto_ejecutado)}</td>
                        <td className={`text-right tabular-nums ${f.desviacion < 0 ? "text-red-600" : "text-emerald-700"}`}>{formatoCOP(f.desviacion)}</td>
                        <td>
                          <Insignia tono={TONO[f.semaforo]}>{formatoPorcentaje(f.porcentaje, 1)}</Insignia>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TablaContenedor>
            </>
          ) : (
            <Vacio>No hay presupuesto definido para {periodo}.</Vacio>
          )}
        </Tarjeta>
        {puede(perfil.rol, "definir_presupuesto") && (
          <Tarjeta titulo="Definir o ajustar un rubro">
            <FormularioAccion accion={definirPresupuestoAccion} className="space-y-3">
              <Campo etiqueta="Periodo (AAAA-MM)">
                <input name="periodo" defaultValue={periodo} pattern="\d{4}-\d{2}" required className="campo" />
              </Campo>
              <Campo etiqueta="Cuenta contable">
                <select name="cuenta" className="campo">
                  {CUENTAS.map(([cta]) => (
                    <option key={cta} value={cta}>
                      {cta}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo etiqueta="Nombre del rubro" ayuda="Si se deja vacío, se usa el nombre de la cuenta.">
                <input name="rubro" className="campo" list="rubros" />
                <datalist id="rubros">
                  {CUENTAS.map(([, r]) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </Campo>
              <Campo etiqueta="Monto planeado (COP)">
                <input name="monto" type="number" min="0" step="1000" required className="campo" />
              </Campo>
              <BotonEnviar>Guardar presupuesto</BotonEnviar>
            </FormularioAccion>
          </Tarjeta>
        )}
      </div>
    </>
  );
}
