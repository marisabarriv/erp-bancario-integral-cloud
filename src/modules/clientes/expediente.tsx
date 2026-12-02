// Dominio 3 · Clientes: expediente digital (UC-024). Componentes de servidor que usan Server Actions.
import type { CompletitudExpediente } from "@/domain/rules";
import { ETIQUETA_DOCUMENTO } from "@/domain/rules";
import { TIPOS_DOCUMENTO, type DocumentoCliente } from "@/domain/entities";
import { cargarDocumentoAccion, descargarDocumentoAccion, revisarDocumentoAccion } from "@/adapters/in/acciones/subdominios";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Campo, Insignia, TablaContenedor, Vacio } from "@/components/ui";
import { formatoFecha, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";

const tamano = (b: number | null) => (b === null ? "" : b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`);

export function Completitud({ c }: { c: CompletitudExpediente }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium">Documentos requeridos verificados</span>
        <span className="tabular-nums">{formatoPorcentaje(c.porcentaje, 0)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={c.completo ? "h-full bg-emerald-500" : "h-full bg-amber-500"} style={{ width: `${Math.round(c.porcentaje * 100)}%` }} />
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {c.requeridos.map((t) => (
          <li key={t} className="flex justify-between gap-2">
            <span>{ETIQUETA_DOCUMENTO[t]}</span>
            {c.verificados.includes(t) ? (
              <Insignia tono="verde">verificado</Insignia>
            ) : c.pendientes.includes(t) ? (
              <Insignia tono="ambar">en revisión</Insignia>
            ) : (
              <Insignia tono="rojo">falta</Insignia>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FormCargarDocumento({ clienteId }: { clienteId: string }) {
  return (
    <FormularioAccion accion={cargarDocumentoAccion} className="space-y-3">
      <input type="hidden" name="cliente_id" value={clienteId} />
      <Campo etiqueta="Tipo de documento">
        <select name="tipo" className="campo" required>
          {TIPOS_DOCUMENTO.map((t) => (
            <option key={t} value={t}>
              {ETIQUETA_DOCUMENTO[t]}
            </option>
          ))}
        </select>
      </Campo>
      <Campo etiqueta="Archivo" ayuda="PDF, PNG, JPG o WEBP de hasta 4 MB. Se guarda en un bucket privado de Supabase Storage.">
        <input name="archivo" type="file" required accept="application/pdf,image/png,image/jpeg,image/webp" className="campo py-1.5" />
      </Campo>
      <BotonEnviar>Cargar al expediente</BotonEnviar>
    </FormularioAccion>
  );
}

export function TablaDocumentos({ documentos, puedeRevisar }: { documentos: DocumentoCliente[]; puedeRevisar: boolean }) {
  if (!documentos.length) return <Vacio>El expediente no tiene documentos.</Vacio>;
  return (
    <TablaContenedor>
      <table className="tabla">
        <thead>
          <tr>
            <th>Documento</th>
            <th>Archivo</th>
            <th>Cargado</th>
            <th>Estado</th>
            {puedeRevisar && <th>Revisión</th>}
          </tr>
        </thead>
        <tbody>
          {documentos.map((d) => (
            <tr key={d.id}>
              <td className="font-medium">{ETIQUETA_DOCUMENTO[d.tipo]}</td>
              <td className="max-w-xs">
                <p className="truncate text-sm">{d.nombre_archivo}</p>
                {d.ruta_storage ? (
                  <form action={descargarDocumentoAccion}>
                    <input type="hidden" name="ruta" value={d.ruta_storage} />
                    <button type="submit" className="text-xs text-marca-claro hover:underline">
                      Ver archivo {tamano(d.tamano_bytes)}
                    </button>
                  </form>
                ) : (
                  <p className="text-xs text-slate-500">Verificado en físico (sin archivo digital)</p>
                )}
              </td>
              <td className="whitespace-nowrap">{formatoFecha(d.created_at)}</td>
              <td>
                <Insignia tono={tonoEstado(d.estado)}>{d.estado}</Insignia>
                {d.nota && <p className="mt-1 text-xs text-slate-500">{d.nota}</p>}
              </td>
              {puedeRevisar && (
                <td className="min-w-56">
                  {d.estado === "pendiente" ? <FormRevisar documentoId={d.id} /> : <span className="text-xs text-slate-500">—</span>}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </TablaContenedor>
  );
}

export function FormRevisar({ documentoId }: { documentoId: string }) {
  return (
    <FormularioAccion accion={revisarDocumentoAccion} compacto className="space-y-1">
      <input type="hidden" name="documento_id" value={documentoId} />
      <input name="nota" placeholder="Nota (obligatoria si se rechaza)" className="campo h-8 py-1 text-xs" />
      <div className="flex gap-1">
        <BotonEnviar tam="sm" variante="exito" name="decision" value="verificado">
          Verificar
        </BotonEnviar>
        <BotonEnviar tam="sm" variante="peligro" name="decision" value="rechazado">
          Rechazar
        </BotonEnviar>
      </div>
    </FormularioAccion>
  );
}
