import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import type { EstadoCredito } from "@/domain/entities";
import { Encabezado, Filtros, TablaContenedor, Tarjeta } from "@/components/ui";
import { SimuladorCredito } from "@/modules/colocacion/simulador-credito";
import { TablaCreditos } from "@/modules/colocacion/componentes";
import { formatoCOP } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Créditos" };

const ESTADOS = ["todos", "solicitado", "aprobado", "desembolsado", "rechazado", "pagado"];

export default async function PaginaCreditos({ searchParams }: PageProps<"/creditos">) {
  const perfil = await requerirPerfil();
  const { estado } = await searchParams;
  const filtro = typeof estado === "string" && ESTADOS.includes(estado) ? estado : "todos";
  const c = await obtenerContenedor();
  const esCliente = perfil.rol === "cliente";
  const puedeSolicitar = puede(perfil.rol, "solicitar_credito") && (!esCliente || !!perfil.cliente_id);

  const [creditos, cuentas, clientes] = await Promise.all([
    c.uc009.listarCreditos(),
    puedeSolicitar ? c.uc005.cuentasVisibles() : Promise.resolve([]),
    puedeSolicitar && !esCliente ? c.uc001.listar() : Promise.resolve([]),
  ]);
  const visibles = filtro === "todos" ? creditos : creditos.filter((x) => x.estado === (filtro as EstadoCredito));

  return (
    <>
      <Encabezado
        titulo={esCliente ? "Mis créditos" : "Créditos"}
        uc="UC-006 · UC-007 · UC-008 · UC-009"
        dominio="2 · Colocación"
        descripcion="Hipotecario, vehicular, educativo y libre inversión. Flujo: solicitar → evaluar con score (≥ 600) → desembolsar con tabla de amortización francesa → pagar cuotas."
      />
      <div className="grid gap-6 xl:grid-cols-5">
        <Tarjeta
          titulo={`Créditos (${visibles.length})`}
          className={puedeSolicitar ? "xl:col-span-3" : "xl:col-span-5"}
          extra={<Filtros opciones={ESTADOS.map((e) => ({ valor: e, etiqueta: e }))} actual={filtro} href={(v) => `/creditos?estado=${v}`} />}
        >
          <TablaContenedor>
            <TablaCreditos creditos={visibles} conTitular={!esCliente} />
          </TablaContenedor>
        </Tarjeta>
        {puedeSolicitar && (
          <Tarjeta titulo="Solicitar crédito (UC-006)" className="xl:col-span-2">
            <SimuladorCredito
              esCliente={esCliente}
              clientes={clientes.filter((x) => x.kyc_estado === "aprobado").map((x) => ({ id: x.id, nombre: `${x.nombre} · ${x.documento}` }))}
              cuentas={cuentas
                .filter((x) => x.estado === "activa")
                .map((x) => ({ id: x.id, cliente_id: x.cliente_id, etiqueta: `${x.numero} · ${x.tipo} · ${formatoCOP(x.saldo)}` }))}
            />
          </Tarjeta>
        )}
      </div>
    </>
  );
}
