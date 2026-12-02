import type { Metadata } from "next";
import Link from "next/link";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { ETIQUETA_DOCUMENTO } from "@/domain/rules";
import { Aviso, Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio, cx } from "@/components/ui";
import { Completitud, FormCargarDocumento, FormRevisar, TablaDocumentos } from "@/modules/clientes/expediente";
import { formatoFecha, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Expedientes digitales" };

const DESCRIPCION =
  "Documentos KYC del cliente guardados en un bucket privado de Supabase Storage (carpeta por cliente, con políticas de acceso por rol). Cada carga y revisión queda auditada y publica los eventos DocumentoCargado y DocumentoRevisado.";

export default async function PaginaExpedientes({ searchParams }: PageProps<"/expedientes">) {
  const perfil = await requerirPerfil("ver_expedientes");
  const c = await obtenerContenedor();
  const puedeCargar = puede(perfil.rol, "cargar_documento");
  const puedeRevisar = puede(perfil.rol, "revisar_documento");

  // ---------- Vista del cliente: su propio expediente ----------
  if (perfil.rol === "cliente") {
    if (!perfil.cliente_id) {
      return (
        <>
          <Encabezado titulo="Mi expediente digital" uc="UC-024" dominio="3 · Clientes (CRM)" descripcion={DESCRIPCION} />
          <Aviso tono="ambar">Tu usuario aún no está vinculado a un cliente del banco.</Aviso>
        </>
      );
    }
    const cliente = await c.uc001.obtener(perfil.cliente_id);
    const { documentos, completitud } = await c.uc024.expediente(perfil.cliente_id, cliente?.tipo ?? "persona");
    return (
      <>
        <Encabezado titulo="Mi expediente digital" uc="UC-024" dominio="3 · Clientes (CRM)" descripcion={DESCRIPCION} />
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6">
            <Tarjeta titulo="Estado del expediente">
              <Completitud c={completitud} />
            </Tarjeta>
            <Tarjeta titulo="Cargar un documento">
              <FormCargarDocumento clienteId={perfil.cliente_id} />
            </Tarjeta>
          </div>
          <Tarjeta titulo="Mis documentos" className="xl:col-span-2">
            <TablaDocumentos documentos={documentos} puedeRevisar={false} />
          </Tarjeta>
        </div>
      </>
    );
  }

  // ---------- Vista del personal: bandeja de revisión + expediente por cliente ----------
  const { cliente: clienteParam } = await searchParams;
  const [clientes, pendientes] = await Promise.all([c.uc001.listar(), c.uc024.bandejaRevision()]);
  const seleccionado = clientes.find((x) => x.id === clienteParam) ?? null;
  const expediente = seleccionado ? await c.uc024.expediente(seleccionado.id, seleccionado.tipo) : null;

  return (
    <>
      <Encabezado titulo="Expedientes digitales" uc="UC-024" dominio="3 · Clientes (CRM)" descripcion={DESCRIPCION} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Indicador titulo="Documentos pendientes de revisión" valor={pendientes.length} tono={pendientes.length ? "ambar" : "verde"} />
        <Indicador titulo="Clientes" valor={clientes.length} tono="gris" />
      </div>

      <div className="grid gap-6 xl:grid-cols-4">
        <Tarjeta titulo="Clientes">
          <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto text-sm">
            {clientes.map((x) => (
              <li key={x.id}>
                <Link
                  href={`/expedientes?cliente=${x.id}`}
                  className={cx("block px-2 py-2 hover:bg-slate-50", x.id === seleccionado?.id && "bg-slate-100 font-medium")}
                >
                  {x.nombre}
                  <span className="block text-xs text-slate-500">
                    {x.tipo} · {x.documento}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Tarjeta>

        <div className="space-y-6 xl:col-span-3">
          {seleccionado && expediente ? (
            <>
              <Tarjeta
                titulo={`Expediente de ${seleccionado.nombre}`}
                extra={<Insignia tono={tonoEstado(seleccionado.kyc_estado)}>KYC {seleccionado.kyc_estado}</Insignia>}
              >
                <div className="grid gap-6 lg:grid-cols-2">
                  <Completitud c={expediente.completitud} />
                  {puedeCargar && <FormCargarDocumento clienteId={seleccionado.id} />}
                </div>
              </Tarjeta>
              <Tarjeta titulo="Documentos">
                <TablaDocumentos documentos={expediente.documentos} puedeRevisar={puedeRevisar} />
              </Tarjeta>
            </>
          ) : (
            <Tarjeta>
              <Vacio>Elige un cliente para ver su expediente.</Vacio>
            </Tarjeta>
          )}

          <Tarjeta titulo="Bandeja de revisión (todos los clientes)">
            {pendientes.length ? (
              <TablaContenedor>
                <table className="tabla">
                  <thead>
                    <tr>
                      <th>Cliente</th>
                      <th>Documento</th>
                      <th>Cargado</th>
                      {puedeRevisar && <th>Revisión</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {pendientes.map((d) => (
                      <tr key={d.id}>
                        <td>
                          <Link href={`/expedientes?cliente=${d.cliente_id}`} className="text-marca-claro hover:underline">
                            {d.cliente_nombre}
                          </Link>
                        </td>
                        <td>
                          {ETIQUETA_DOCUMENTO[d.tipo]}
                          <p className="truncate text-xs text-slate-500">{d.nombre_archivo}</p>
                        </td>
                        <td className="whitespace-nowrap">{formatoFecha(d.created_at)}</td>
                        {puedeRevisar && (
                          <td className="min-w-56">
                            <FormRevisar documentoId={d.id} />
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TablaContenedor>
            ) : (
              <Vacio>No hay documentos pendientes de revisión.</Vacio>
            )}
          </Tarjeta>
        </div>
      </div>
    </>
  );
}
