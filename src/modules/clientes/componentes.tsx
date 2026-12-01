// Dominio 3 · Clientes (CRM): formularios y tabla del UC-001.
import Link from "next/link";
import type { Cliente } from "@/domain/entities";
import { actualizarKycAccion, editarClienteAccion, registrarClienteAccion, vincularUsuarioAccion } from "@/adapters/in/acciones/clientes";
import { formatoCOP, tonoEstado } from "@/adapters/presenters/formato";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Campo, Insignia, Vacio } from "@/components/ui";

export function FormRegistrarCliente() {
  return (
    <FormularioAccion accion={registrarClienteAccion} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Tipo">
          <select name="tipo" className="campo" defaultValue="persona">
            <option value="persona">Persona natural</option>
            <option value="empresa">Empresa</option>
          </select>
        </Campo>
        <Campo etiqueta="Documento (CC / NIT)">
          <input name="documento" required className="campo" />
        </Campo>
        <Campo etiqueta="Nombre o razón social" className="sm:col-span-2">
          <input name="nombre" required className="campo" />
        </Campo>
        <Campo etiqueta="Correo">
          <input name="email" type="email" className="campo" />
        </Campo>
        <Campo etiqueta="Teléfono">
          <input name="telefono" className="campo" />
        </Campo>
        <Campo etiqueta="Ingresos mensuales (COP)" className="sm:col-span-2">
          <input name="ingresos" type="number" min="0" step="1000" defaultValue="0" className="campo" />
        </Campo>
      </div>
      <BotonEnviar>Registrar cliente</BotonEnviar>
    </FormularioAccion>
  );
}

export function BotonesKyc({ cliente }: { cliente: Cliente }) {
  return (
    <FormularioAccion accion={actualizarKycAccion} compacto className="flex gap-1">
      <input type="hidden" name="id" value={cliente.id} />
      {cliente.kyc_estado !== "aprobado" && (
        <BotonEnviar tam="sm" variante="exito" name="estado" value="aprobado">
          Aprobar KYC
        </BotonEnviar>
      )}
      {cliente.kyc_estado !== "rechazado" && (
        <BotonEnviar tam="sm" variante="secundario" name="estado" value="rechazado">
          Rechazar
        </BotonEnviar>
      )}
    </FormularioAccion>
  );
}

export function TablaClientes({ clientes, puedeKyc }: { clientes: Cliente[]; puedeKyc: boolean }) {
  if (!clientes.length) return <Vacio>No hay clientes que coincidan.</Vacio>;
  return (
    <table className="tabla">
      <thead>
        <tr>
          <th>Documento</th>
          <th>Nombre</th>
          <th>Tipo</th>
          <th className="text-right">Ingresos</th>
          <th>KYC</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {clientes.map((x) => (
          <tr key={x.id}>
            <td className="font-mono text-xs">{x.documento}</td>
            <td>
              <Link href={`/clientes/${x.id}`} className="font-medium text-marca-claro hover:underline">
                {x.nombre}
              </Link>
              {x.email && <p className="text-xs text-slate-500">{x.email}</p>}
            </td>
            <td className="capitalize">{x.tipo}</td>
            <td className="text-right tabular-nums">{formatoCOP(x.ingresos_mensuales)}</td>
            <td>
              <Insignia tono={tonoEstado(x.kyc_estado)}>{x.kyc_estado}</Insignia>
            </td>
            <td>{puedeKyc ? <BotonesKyc cliente={x} /> : <span className="text-xs text-slate-400">—</span>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FormEditarCliente({ cliente }: { cliente: Cliente }) {
  return (
    <FormularioAccion accion={editarClienteAccion} className="space-y-3">
      <input type="hidden" name="id" value={cliente.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Campo etiqueta="Nombre o razón social" className="sm:col-span-2">
          <input name="nombre" required defaultValue={cliente.nombre} className="campo" />
        </Campo>
        <Campo etiqueta="Correo">
          <input name="email" type="email" defaultValue={cliente.email ?? ""} className="campo" />
        </Campo>
        <Campo etiqueta="Teléfono">
          <input name="telefono" defaultValue={cliente.telefono ?? ""} className="campo" />
        </Campo>
        <Campo etiqueta="Ingresos mensuales (COP)" className="sm:col-span-2">
          <input name="ingresos" type="number" min="0" step="1000" defaultValue={cliente.ingresos_mensuales} className="campo" />
        </Campo>
      </div>
      <BotonEnviar>Guardar cambios</BotonEnviar>
    </FormularioAccion>
  );
}

export function FormVincularUsuario({ clienteId }: { clienteId: string }) {
  return (
    <FormularioAccion accion={vincularUsuarioAccion} className="space-y-3">
      <input type="hidden" name="id" value={clienteId} />
      <Campo etiqueta="Correo del usuario (Supabase Auth)" ayuda="El usuario debe existir en Authentication. Queda con rol cliente.">
        <input name="email" type="email" required className="campo" placeholder="cliente@demo.test" />
      </Campo>
      <BotonEnviar variante="secundario">Vincular usuario</BotonEnviar>
    </FormularioAccion>
  );
}
