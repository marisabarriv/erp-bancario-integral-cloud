import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { claseBoton, Encabezado, Indicador, Insignia, Paginacion, TablaContenedor, Tarjeta } from "@/components/ui";
import { TablaTransacciones } from "@/modules/operaciones/tabla-transacciones";
import { formatoCOP, formatoFecha, formatoPorcentaje, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Movimientos" };

export default async function PaginaCuenta({ params, searchParams }: PageProps<"/cuentas/[id]">) {
  await requerirPerfil();
  const { id } = await params;
  const { p } = await searchParams;
  const pagina = Math.max(1, Number(p) || 1);
  const c = await obtenerContenedor();
  const cuenta = await c.uc005.cuenta(id);
  if (!cuenta) notFound(); // RLS: un cliente no puede ver cuentas ajenas
  const movimientos = await c.uc005.movimientos(id, pagina);

  return (
    <>
      <Encabezado
        titulo={`Cuenta ${cuenta.numero}`}
        uc="UC-005"
        dominio="1 · Captación"
        descripcion={`${cuenta.titular ?? ""} · cuenta ${cuenta.tipo} abierta el ${formatoFecha(cuenta.created_at)}`}
        acciones={
          <>
            <Insignia tono={tonoEstado(cuenta.estado)}>{cuenta.estado}</Insignia>
            <Link href="/cuentas" className={claseBoton("secundario", "sm")}>
              ← Cuentas
            </Link>
          </>
        }
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo="Saldo disponible" valor={formatoCOP(cuenta.saldo)} tono="azul" />
        <Indicador titulo="Tasa efectiva anual" valor={formatoPorcentaje(Number(cuenta.tasa_ea))} tono="verde" />
        <Indicador titulo="Movimientos" valor={movimientos.total} tono="gris" />
      </div>
      <Tarjeta titulo="Movimientos (20 por página)">
        <TablaContenedor>
          <TablaTransacciones filas={movimientos.filas} />
          <Paginacion pagina={pagina} total={movimientos.total} tamano={movimientos.tamano} href={(n) => `/cuentas/${id}?p=${n}`} />
        </TablaContenedor>
      </Tarjeta>
    </>
  );
}
