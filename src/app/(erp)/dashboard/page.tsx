import type { Metadata } from "next";
import Link from "next/link";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { menuPara } from "@/components/marco";
import { Aviso, claseBoton, Encabezado, Indicador, Insignia, TablaContenedor, Tarjeta, Vacio } from "@/components/ui";
import { TablaTransacciones } from "@/modules/operaciones/tabla-transacciones";
import { ETIQUETA_CREDITO, ETIQUETA_ROL, formatoCOP, formatoFecha, formatoNumero, tonoEstado } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Inicio" };

export default async function Dashboard({ searchParams }: PageProps<"/dashboard">) {
  const perfil = await requerirPerfil();
  const { denegado } = await searchParams;
  const c = await obtenerContenedor();
  const aviso = denegado ? (
    <div className="mb-4">
      <Aviso tono="ambar">Tu rol ({ETIQUETA_ROL[perfil.rol]}) no tiene acceso a esa pantalla.</Aviso>
    </div>
  ) : null;

  // ---------- Vista del cliente ----------
  if (perfil.rol === "cliente") {
    if (!perfil.cliente_id) {
      return (
        <>
          <Encabezado titulo={`Hola, ${perfil.nombre}`} descripcion="Portal del cliente" />
          <Aviso tono="ambar">Tu usuario todavía no está vinculado a un cliente. Pídele a un asesor que lo vincule (UC-001).</Aviso>
        </>
      );
    }
    const [cuentas, creditos, cdts] = await Promise.all([c.uc005.cuentasVisibles(), c.uc009.listarCreditos(), c.uc004.listar()]);
    const total = cuentas.reduce((s, x) => s + x.saldo, 0);
    return (
      <>
        {aviso}
        <Encabezado
          titulo={`Hola, ${cuentas[0]?.titular ?? perfil.nombre}`}
          descripcion="Tus productos financieros (solo ves tu información: Row Level Security)."
          acciones={
            <>
              <Link href="/operaciones" className={claseBoton()}>
                Hacer una operación
              </Link>
              <Link href="/creditos" className={claseBoton("secundario")}>
                Solicitar crédito
              </Link>
            </>
          }
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Indicador titulo="Saldo total en cuentas" valor={formatoCOP(total)} detalle={`${cuentas.length} cuentas`} tono="azul" />
          <Indicador titulo="CDT vigentes" valor={formatoCOP(cdts.reduce((s, x) => s + x.monto, 0))} detalle={`${cdts.length} CDT`} tono="verde" />
          <Indicador titulo="Créditos" valor={creditos.length} detalle={`${creditos.filter((x) => x.estado === "desembolsado").length} desembolsados`} tono="violeta" />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Tarjeta titulo="Mis cuentas">
            {cuentas.length ? (
              <ul className="divide-y divide-slate-100">
                {cuentas.map((x) => (
                  <li key={x.id} className="flex items-center justify-between py-2 text-sm">
                    <Link href={`/cuentas/${x.id}`} className="hover:underline">
                      <span className="font-mono">{x.numero}</span> <span className="text-slate-500">· {x.tipo}</span>
                    </Link>
                    <span className="font-medium tabular-nums">{formatoCOP(x.saldo)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Vacio>Aún no tienes cuentas.</Vacio>
            )}
          </Tarjeta>
          <Tarjeta titulo="Mis créditos">
            {creditos.length ? (
              <ul className="divide-y divide-slate-100">
                {creditos.map((x) => (
                  <li key={x.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <Link href={`/creditos/${x.id}`} className="hover:underline">
                      {ETIQUETA_CREDITO[x.tipo]} · {formatoCOP(x.monto)} · {x.plazo_meses} meses
                    </Link>
                    <Insignia tono={tonoEstado(x.estado)}>{x.estado}</Insignia>
                  </li>
                ))}
              </ul>
            ) : (
              <Vacio>No tienes créditos.</Vacio>
            )}
          </Tarjeta>
          {cdts.length > 0 && (
            <Tarjeta titulo="Mis CDT" className="lg:col-span-2">
              <ul className="divide-y divide-slate-100 text-sm">
                {cdts.map((x) => (
                  <li key={x.id} className="flex flex-wrap justify-between gap-2 py-2">
                    <span>
                      {formatoCOP(x.monto)} a {x.plazo_dias} días
                    </span>
                    <span className="text-slate-500">
                      Vence {formatoFecha(x.fecha_vencimiento)} · interés {formatoCOP(x.interes_estimado)}
                    </span>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}
        </div>
      </>
    );
  }

  // ---------- Vista del personal del banco ----------
  const [kpis, recientes] = await Promise.all([c.uc018.kpis(), c.uc010.recientes(8)]);
  const accesos = menuPara(perfil)
    .flatMap((g) => g.entradas)
    .filter((e) => e.href !== "/dashboard");

  return (
    <>
      {aviso}
      <Encabezado titulo={`Hola, ${perfil.nombre}`} descripcion={`${ETIQUETA_ROL[perfil.rol]} · indicadores del banco (vista v_kpis).`} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Captación en cuentas" valor={formatoCOP(kpis.captacion_cuentas)} tono="azul" />
        <Indicador titulo="Captación en CDT" valor={formatoCOP(kpis.captacion_cdt)} tono="verde" />
        <Indicador titulo="Cartera vigente (capital)" valor={formatoCOP(kpis.cartera_vigente)} tono="violeta" />
        <Indicador titulo="Clientes" valor={formatoNumero(kpis.clientes)} tono="gris" />
        <Indicador titulo="Operaciones contabilizadas" valor={formatoNumero(kpis.operaciones_ok)} tono="verde" />
        <Indicador titulo="Operaciones rechazadas" valor={formatoNumero(kpis.operaciones_rechazadas)} tono="rojo" />
        <Indicador titulo="Alertas abiertas (AML / fraude)" valor={formatoNumero(kpis.alertas_abiertas)} tono="ambar" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Tarjeta titulo="Últimas transacciones" className="xl:col-span-2">
          <TablaContenedor>
            <TablaTransacciones filas={recientes} conCuenta />
          </TablaContenedor>
        </Tarjeta>
        <Tarjeta titulo="Accesos de tu rol">
          <ul className="space-y-1.5">
            {accesos.map((e) => (
              <li key={e.href}>
                <Link href={e.href} className="flex justify-between rounded-md px-2 py-1.5 text-sm hover:bg-slate-50">
                  <span>{e.etiqueta}</span>
                  <span className="text-xs text-slate-400">{e.uc}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>
    </>
  );
}
