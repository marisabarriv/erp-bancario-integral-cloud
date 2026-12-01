import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { claseBoton, Encabezado, TablaContenedor, Tarjeta } from "@/components/ui";
import { FormRegistrarCliente, TablaClientes } from "@/modules/clientes/componentes";

export const metadata: Metadata = { title: "Clientes" };

export default async function PaginaClientes({ searchParams }: PageProps<"/clientes">) {
  const perfil = await requerirPerfil("registrar_cliente");
  const { q } = await searchParams;
  const texto = typeof q === "string" ? q : "";
  const c = await obtenerContenedor();
  const clientes = await c.uc001.listar(texto);

  return (
    <>
      <Encabezado
        titulo="Clientes y vinculación (KYC)"
        uc="UC-001"
        dominio="3 · Clientes (CRM)"
        descripcion="Registro de personas naturales y empresas con documento único. Al aprobar el KYC se publica el evento ClienteVinculado; sin KYC aprobado no se pueden abrir productos (RN-02)."
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta
          titulo={`Clientes (${clientes.length})`}
          className="xl:col-span-2"
          extra={
            <form className="flex gap-2">
              <input name="q" defaultValue={texto} placeholder="Buscar nombre o documento" className="campo h-8 w-56 py-1" />
              <button className={claseBoton("secundario", "sm")}>Buscar</button>
            </form>
          }
        >
          <TablaContenedor>
            <TablaClientes clientes={clientes} puedeKyc={puede(perfil.rol, "actualizar_kyc")} />
          </TablaContenedor>
        </Tarjeta>
        <Tarjeta titulo="Registrar cliente">
          <FormRegistrarCliente />
        </Tarjeta>
      </div>
    </>
  );
}
