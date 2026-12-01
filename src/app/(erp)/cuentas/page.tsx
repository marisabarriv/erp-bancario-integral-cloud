import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { Aviso, Encabezado, Indicador, TablaContenedor, Tarjeta } from "@/components/ui";
import { FormAbrirCuenta, TablaCuentas } from "@/modules/captacion/componentes";
import { formatoCOP } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Cuentas" };

export default async function PaginaCuentas() {
  const perfil = await requerirPerfil();
  const c = await obtenerContenedor();
  const esCliente = perfil.rol === "cliente";
  const puedeAbrir = puede(perfil.rol, "abrir_cuenta") && (!esCliente || !!perfil.cliente_id);
  const [cuentas, oficinas, clientes] = await Promise.all([
    c.uc005.cuentasVisibles(),
    c.uc020.oficinas(),
    puedeAbrir && !esCliente ? c.uc001.listar() : Promise.resolve([]),
  ]);
  const ahorro = cuentas.filter((x) => x.tipo === "ahorro").reduce((s, x) => s + x.saldo, 0);
  const corriente = cuentas.filter((x) => x.tipo === "corriente").reduce((s, x) => s + x.saldo, 0);

  return (
    <>
      <Encabezado
        titulo={esCliente ? "Mis cuentas" : "Cuentas de ahorro y corrientes"}
        uc="UC-002 · UC-003 · UC-005"
        dominio="1 · Captación"
        descripcion="Apertura de cuentas con número único (evento CuentaAbierta) y consulta de saldos y movimientos. El cliente solo ve sus propias cuentas (RLS)."
      />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Indicador titulo="Cuentas" valor={cuentas.length} tono="gris" />
        <Indicador titulo="Saldo en ahorro" valor={formatoCOP(ahorro)} tono="azul" />
        <Indicador titulo="Saldo en corriente" valor={formatoCOP(corriente)} tono="violeta" />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Cuentas" className={puedeAbrir ? "xl:col-span-2" : "xl:col-span-3"}>
          <TablaContenedor>
            <TablaCuentas cuentas={cuentas} conTitular={!esCliente} />
          </TablaContenedor>
        </Tarjeta>
        {puedeAbrir ? (
          <Tarjeta titulo="Abrir cuenta">
            <FormAbrirCuenta
              esCliente={esCliente}
              oficinas={oficinas}
              clientes={clientes.filter((x) => x.kyc_estado === "aprobado").map((x) => ({ id: x.id, nombre: `${x.nombre} · ${x.documento}` }))}
            />
          </Tarjeta>
        ) : esCliente && !perfil.cliente_id ? (
          <Aviso tono="ambar">Tu usuario no está vinculado a un cliente.</Aviso>
        ) : null}
      </div>
    </>
  );
}
