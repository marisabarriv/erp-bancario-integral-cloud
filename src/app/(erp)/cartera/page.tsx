import type { Metadata } from "next";
import Link from "next/link";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import type { FiltroCartera } from "@/application/ports";
import { Encabezado, Filtros, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { ETIQUETA_CREDITO, formatoCOP, formatoFecha, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Cartera" };

const OPCIONES: { valor: FiltroCartera; etiqueta: string }[] = [
  { valor: "pendiente", etiqueta: "Pendientes" },
  { valor: "vencida", etiqueta: "Vencidas" },
  { valor: "pagada", etiqueta: "Pagadas" },
  { valor: "todas", etiqueta: "Todas" },
];

export default async function PaginaCartera({ searchParams }: PageProps<"/cartera">) {
  await requerirPerfil("ver_cartera");
  const { estado } = await searchParams;
  const filtro = (OPCIONES.find((o) => o.valor === estado)?.valor ?? "pendiente") as FiltroCartera;
  const c = await obtenerContenedor();
  const { filas, totalCapital, vencidas } = await c.uc011.consultar(filtro);

  return (
    <>
      <Encabezado
        titulo="Cartera y cobranza"
        uc="UC-011"
        dominio="2 · Colocación"
        descripcion="Cuotas pendientes, vencidas o pagadas por cliente. Una cuota vencida es una cuota pendiente con fecha de vencimiento anterior a hoy."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo="Cuotas en la vista" valor={filas.length} tono="gris" />
        <Indicador titulo="Capital de las cuotas" valor={formatoCOP(totalCapital)} tono="violeta" />
        <Indicador titulo="Cuotas vencidas" valor={vencidas} tono={vencidas ? "rojo" : "verde"} />
      </div>
      <Tarjeta titulo="Cuotas" extra={<Filtros opciones={OPCIONES} actual={filtro} href={(v) => `/cartera?estado=${v}`} />}>
        {filas.length ? (
          <TablaContenedor>
            <table className="tabla">
              <thead>
                <tr>
                  <th>Cliente</th>
                  <th>Línea</th>
                  <th>Cuota</th>
                  <th>Vence</th>
                  <th className="text-right">Capital</th>
                  <th className="text-right">Interés</th>
                  <th className="text-right">Valor</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((q) => (
                  <tr key={q.id}>
                    <td>
                      {q.titular}
                      <p className="text-xs text-slate-500">{q.documento}</p>
                    </td>
                    <td>
                      <Link href={`/creditos/${q.credito_id}`} className="text-marca-claro hover:underline">
                        {ETIQUETA_CREDITO[q.credito_tipo]}
                      </Link>
                    </td>
                    <td className="tabular-nums">#{q.numero}</td>
                    <td>{formatoFecha(q.fecha_vencimiento)}</td>
                    <td className="text-right tabular-nums">{formatoCOP(q.capital)}</td>
                    <td className="text-right tabular-nums text-slate-600">{formatoCOP(q.interes)}</td>
                    <td className="text-right font-medium tabular-nums">{formatoCOP(q.valor)}</td>
                    <td>{q.vencida ? <Insignia tono="rojo">vencida</Insignia> : <Insignia tono={tonoEstado(q.estado)}>{q.estado}</Insignia>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TablaContenedor>
        ) : (
          <Vacio>No hay cuotas en este estado.</Vacio>
        )}
      </Tarjeta>
    </>
  );
}
