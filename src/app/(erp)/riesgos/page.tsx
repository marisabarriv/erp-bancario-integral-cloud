import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { cerrarAlertaAccion } from "@/adapters/in/acciones/gobierno";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Encabezado, Filtros, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { formatoCOP, formatoFechaHora, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Riesgos" };

const OPCIONES = [
  { valor: "abierta", etiqueta: "Abiertas" },
  { valor: "cerrada", etiqueta: "Cerradas" },
  { valor: "todas", etiqueta: "Todas" },
];

export default async function PaginaRiesgos({ searchParams }: PageProps<"/riesgos">) {
  const perfil = await requerirPerfil("ver_alertas");
  const { estado } = await searchParams;
  const filtro = OPCIONES.find((o) => o.valor === estado)?.valor ?? "abierta";
  const c = await obtenerContenedor();
  const [alertas, todas] = await Promise.all([
    c.uc013.bandeja(filtro === "todas" ? undefined : (filtro as "abierta" | "cerrada")),
    c.uc013.bandeja(),
  ]);
  const puedeCerrar = puede(perfil.rol, "cerrar_alerta");

  return (
    <>
      <Encabezado
        titulo="Bandeja de alertas AML y fraude"
        uc="UC-013"
        dominio="4 · Riesgos"
        descripcion="Las reglas de validación (RN-05) generan alertas: AML medio si el monto ≥ 10 M, AML alto (retiene la operación) si ≥ 100 M y fraude si hay más de 5 operaciones en 10 minutos en la misma cuenta."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Indicador titulo="Abiertas" valor={todas.filter((a) => a.estado === "abierta").length} tono="ambar" />
        <Indicador titulo="AML" valor={todas.filter((a) => a.tipo === "aml").length} tono="violeta" />
        <Indicador titulo="Fraude" valor={todas.filter((a) => a.tipo === "fraude").length} tono="rojo" />
        <Indicador titulo="Cerradas" valor={todas.filter((a) => a.estado === "cerrada").length} tono="verde" />
      </div>
      <Tarjeta titulo="Alertas" extra={<Filtros opciones={OPCIONES} actual={filtro} href={(v) => `/riesgos?estado=${v}`} />}>
        {alertas.length ? (
          <TablaContenedor>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo / nivel</th>
                  <th>Descripción</th>
                  <th>Cuenta</th>
                  <th className="text-right">Monto</th>
                  <th>Estado</th>
                  <th>Gestión</th>
                </tr>
              </thead>
              <tbody>
                {alertas.map((a) => (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap text-slate-500">{formatoFechaHora(a.created_at)}</td>
                    <td className="space-x-1">
                      <Insignia tono={a.tipo === "aml" ? "violeta" : "rojo"}>{a.tipo.toUpperCase()}</Insignia>
                      <Insignia tono={tonoEstado(a.nivel)}>{a.nivel}</Insignia>
                    </td>
                    <td className="max-w-xs">{a.descripcion}</td>
                    <td className="font-mono text-xs">{a.cuenta_numero ?? "—"}</td>
                    <td className="text-right tabular-nums">{a.monto === null || a.monto === undefined ? "—" : formatoCOP(a.monto)}</td>
                    <td>
                      <Insignia tono={tonoEstado(a.estado)}>{a.estado}</Insignia>
                    </td>
                    <td className="min-w-56">
                      {a.estado === "abierta" && puedeCerrar ? (
                        <FormularioAccion accion={cerrarAlertaAccion} compacto className="flex gap-1">
                          <input type="hidden" name="alerta_id" value={a.id} />
                          <input name="nota" required placeholder="Nota de cierre" className="campo h-7 py-0 text-xs" />
                          <BotonEnviar tam="sm">Cerrar</BotonEnviar>
                        </FormularioAccion>
                      ) : (
                        <span className="text-xs text-slate-500">{a.nota_cierre ?? "—"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
        ) : (
          <Vacio>No hay alertas en este estado.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
