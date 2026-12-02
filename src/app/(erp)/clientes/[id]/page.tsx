import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { Encabezado, Insignia, Tarjeta, Vacio } from "@/components/ui";
import { BotonesKyc, FormEditarCliente, FormVincularUsuario } from "@/modules/clientes/componentes";
import { FormAbrirCuenta } from "@/modules/captacion/componentes";
import { Completitud } from "@/modules/clientes/expediente";
import { formatoCOP, formatoFecha, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Cliente" };

export default async function PaginaCliente({ params }: PageProps<"/clientes/[id]">) {
  const perfil = await requerirPerfil("registrar_cliente");
  const { id } = await params;
  const c = await obtenerContenedor();
  const [cliente, cuentas, oficinas] = await Promise.all([c.uc001.obtener(id), c.uc005.cuentasVisibles(id), c.uc020.oficinas()]);
  if (!cliente) notFound();
  const expediente = puede(perfil.rol, "ver_expedientes") ? await c.uc024.expediente(cliente.id, cliente.tipo).catch(() => null) : null;

  return (
    <>
      <Encabezado
        titulo={cliente.nombre}
        uc="UC-001"
        dominio="3 · Clientes (CRM)"
        descripcion={
          <>
            {cliente.tipo === "persona" ? "Persona natural" : "Empresa"} · documento {cliente.documento} · registrado el{" "}
            {formatoFecha(cliente.created_at)}
          </>
        }
        acciones={
          <div className="flex items-center gap-2">
            <Insignia tono={tonoEstado(cliente.kyc_estado)}>KYC {cliente.kyc_estado}</Insignia>
            {puede(perfil.rol, "actualizar_kyc") && <BotonesKyc cliente={cliente} />}
          </div>
        }
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Tarjeta titulo="Datos del cliente">
          <FormEditarCliente cliente={cliente} />
        </Tarjeta>
        <div className="space-y-6">
          <Tarjeta titulo="Productos de captación">
            {cuentas.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {cuentas.map((x) => (
                  <li key={x.id} className="flex justify-between py-2">
                    <Link href={`/cuentas/${x.id}`} className="hover:underline">
                      <span className="font-mono">{x.numero}</span> · {x.tipo}
                    </Link>
                    <span className="tabular-nums">{formatoCOP(x.saldo)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Vacio>Sin cuentas.</Vacio>
            )}
            {puede(perfil.rol, "abrir_cuenta") && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <FormAbrirCuenta clientes={[{ id: cliente.id, nombre: cliente.nombre }]} oficinas={oficinas} kycAprobado={cliente.kyc_estado === "aprobado"} />
              </div>
            )}
          </Tarjeta>
          {expediente && (
            <Tarjeta
              titulo="Expediente digital (UC-024)"
              extra={
                <Link href={`/expedientes?cliente=${cliente.id}`} className="text-xs text-marca-claro hover:underline">
                  Abrir expediente →
                </Link>
              }
            >
              <Completitud c={expediente.completitud} />
            </Tarjeta>
          )}
          {puede(perfil.rol, "vincular_usuario") && (
            <Tarjeta titulo="Acceso del cliente al portal">
              <FormVincularUsuario clienteId={cliente.id} />
            </Tarjeta>
          )}
        </div>
      </div>
    </>
  );
}
