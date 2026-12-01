import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { ROLES } from "@/domain/entities";
import { claseBoton, Encabezado, Paginacion, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { ACCIONES_AUDITORIA, ENTIDADES_AUDITORIA, ETIQUETA_ROL, formatoFechaHora } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Auditoría" };

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function PaginaAuditoria({ searchParams }: PageProps<"/auditoria">) {
  await requerirPerfil("ver_auditoria");
  const sp = await searchParams;
  const filtro = { accion: texto(sp.accion), entidad: texto(sp.entidad), rol: texto(sp.rol), desde: texto(sp.desde) };
  const pagina = Math.max(1, Number(texto(sp.p)) || 1);
  const c = await obtenerContenedor();
  const bitacora = await c.uc019.bitacora(
    { accion: filtro.accion || undefined, entidad: filtro.entidad || undefined, rol: filtro.rol || undefined, desde: filtro.desde || undefined },
    pagina,
  );
  const qs = (p: number) => `/auditoria?${new URLSearchParams({ ...filtro, p: String(p) }).toString()}`;

  return (
    <>
      <Encabezado
        titulo="Bitácora de auditoría"
        uc="UC-019"
        dominio="9 · Gobierno y auditoría"
        descripcion="Cada función RPC escribe quién hizo qué, con qué rol y cuándo, incluidas las operaciones rechazadas. Las tablas no admiten escritura directa desde el cliente (RLS)."
      />
      <Tarjeta titulo="Filtros" className="mb-6">
        <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select name="accion" defaultValue={filtro.accion} className="campo">
            <option value="">Todas las acciones</option>
            {ACCIONES_AUDITORIA.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select name="entidad" defaultValue={filtro.entidad} className="campo">
            <option value="">Todas las entidades</option>
            {ENTIDADES_AUDITORIA.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
          <select name="rol" defaultValue={filtro.rol} className="campo">
            <option value="">Todos los roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ETIQUETA_ROL[r]}
              </option>
            ))}
          </select>
          <input type="date" name="desde" defaultValue={filtro.desde} className="campo" aria-label="Desde" />
          <button className={claseBoton()}>Filtrar</button>
        </form>
      </Tarjeta>
      <Tarjeta titulo="Registros">
        <TablaContenedor>
          {bitacora.filas.length ? (
            <table className="tabla">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>Acción</th>
                  <th>Entidad</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {bitacora.filas.map((r) => (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap text-slate-500">{formatoFechaHora(r.created_at)}</td>
                    <td>{r.usuario_email ?? <span className="text-slate-400">sistema</span>}</td>
                    <td className="text-xs">{r.rol ?? "—"}</td>
                    <td className="font-medium">{r.accion}</td>
                    <td className="text-xs">
                      {r.entidad}
                      {r.entidad_id && <span className="block font-mono text-slate-400">{r.entidad_id.slice(0, 8)}</span>}
                    </td>
                    <td className="max-w-sm truncate font-mono text-xs text-slate-600" title={JSON.stringify(r.detalle)}>
                      {JSON.stringify(r.detalle)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Vacio>No hay registros con esos filtros.</Vacio>
          )}
          <Paginacion pagina={pagina} total={bitacora.total} tamano={bitacora.tamano} href={qs} />
        </TablaContenedor>
      </Tarjeta>
    </>
  );
}
