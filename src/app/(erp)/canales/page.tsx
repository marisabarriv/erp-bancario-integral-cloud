import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { cambiarCanalAccion } from "@/adapters/in/acciones/gobierno";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Encabezado, Insignia, Tarjeta } from "@/components/ui";
import { ETIQUETA_CANAL } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Canales" };

export default async function PaginaCanales() {
  await requerirPerfil("administrar_canales");
  const c = await obtenerContenedor();
  const canales = await c.uc020.listar();

  return (
    <>
      <Encabezado
        titulo="Canales digitales"
        uc="UC-020"
        dominio="7 · Canales"
        descripcion="Oficinas, portal web, aplicaciones móviles y canales corporativos. Un canal inactivo rechaza las operaciones con el motivo «Canal … inactivo» (RN-08)."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {canales.map((k) => (
          <Tarjeta key={k.canal}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-lg font-semibold">{ETIQUETA_CANAL[k.canal]}</p>
                <p className="mt-1 text-sm text-slate-500">{k.descripcion}</p>
              </div>
              <Insignia tono={k.activo ? "verde" : "rojo"}>{k.activo ? "activo" : "inactivo"}</Insignia>
            </div>
            <FormularioAccion accion={cambiarCanalAccion} className="mt-4">
              <input type="hidden" name="canal" value={k.canal} />
              <input type="hidden" name="activo" value={k.activo ? "false" : "true"} />
              <BotonEnviar variante={k.activo ? "peligro" : "exito"} tam="sm">
                {k.activo ? "Desactivar" : "Activar"}
              </BotonEnviar>
            </FormularioAccion>
          </Tarjeta>
        ))}
      </div>
    </>
  );
}
