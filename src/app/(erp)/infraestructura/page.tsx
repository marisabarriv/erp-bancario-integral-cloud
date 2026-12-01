import type { Metadata } from "next";
import { COMPONENTES_INFRAESTRUCTURA } from "@/application/use-cases/uc016AdministrarInfraestructura";
import { TABLAS_EXPORTABLES } from "@/application/use-cases/uc017GestionarRespaldo";
import { obtenerSesion } from "@/infrastructure/sesion";
import { puede } from "@/domain/rules/autorizacion";
import { Aviso, claseBoton, Encabezado, InsigniaCapa, TablaContenedor, Tarjeta } from "@/components/ui";

export const metadata: Metadata = { title: "Infraestructura" };

export default async function PaginaInfraestructura() {
  const { perfil } = await obtenerSesion();
  const puedeExportar = puede(perfil?.rol, "administrar_infraestructura");

  return (
    <>
      <Encabezado
        titulo="Infraestructura Cloud, respaldo y observabilidad"
        uc="UC-016 · UC-017"
        dominio="Capa 4 · Infraestructura"
        descripcion="Alcance simulado: muestra cómo resuelve el prototipo cada componente de infraestructura que pide el enunciado y su equivalente en la arquitectura objetivo sobre AWS (diagramas 12 y 13 de la parte 1)."
      />

      <Tarjeta titulo="Los 12 componentes de la especificación" className="mb-6">
        <TablaContenedor>
          <table className="tabla">
            <thead>
              <tr>
                <th>Sección</th>
                <th>Componentes</th>
                <th>Arquitectura objetivo (AWS)</th>
                <th>Prototipo (Vercel + Supabase)</th>
              </tr>
            </thead>
            <tbody>
              {COMPONENTES_INFRAESTRUCTURA.map((c) => (
                <tr key={c.seccion}>
                  <td>
                    <InsigniaCapa capa={4}>{c.seccion}</InsigniaCapa>
                    <p className="mt-1 text-xs text-slate-500">{c.caracteristica}</p>
                  </td>
                  <td className="text-xs">{c.componentes}</td>
                  <td className="text-xs">{c.arquitecturaAws}</td>
                  <td className="text-sm">{c.prototipo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TablaContenedor>
      </Tarjeta>

      <div className="grid gap-6 lg:grid-cols-3">
        <Tarjeta titulo="Despliegue del prototipo">
          <ol className="space-y-3 text-sm">
            <li>
              <p className="font-medium">Vercel</p>
              <p className="text-slate-600">Next.js en la red edge con autoescalado; cada push a GitHub despliega. Ambientes Production y Preview.</p>
            </li>
            <li>
              <p className="font-medium">Supabase PostgreSQL</p>
              <p className="text-slate-600">Core Banking en funciones PL/pgSQL ACID; Row Level Security en las 13 tablas.</p>
            </li>
            <li>
              <p className="font-medium">Supabase Auth</p>
              <p className="text-slate-600">IAM con JWT; el rol de cada usuario vive en la tabla perfiles.</p>
            </li>
            <li>
              <p className="font-medium">Supabase Realtime</p>
              <p className="text-slate-600">Publica los INSERT de la tabla eventos (Event Streaming).</p>
            </li>
          </ol>
        </Tarjeta>

        <Tarjeta titulo="Respaldo y recuperación (UC-017)">
          <div className="space-y-3 text-sm text-slate-700">
            <p>
              <strong>Backups administrados:</strong> Supabase respalda la base de datos de forma automática según el plan del proyecto, y ofrece
              recuperación a un punto en el tiempo (PITR) como complemento.
            </p>
            <p>
              <strong>Recuperación:</strong> restaurar un backup desde el panel de Supabase (Database → Backups) y volver a desplegar el último commit
              en Vercel.
            </p>
            <p>
              <strong>Exportación de datos:</strong> copia en CSV de las tablas del negocio, solo para el administrador de TI.
            </p>
          </div>
          {puedeExportar ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {TABLAS_EXPORTABLES.map((t) => (
                <a key={t} href={`/api/exportar?tipo=${t}`} className={claseBoton("secundario", "sm")}>
                  {t}.csv
                </a>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <Aviso tono="gris">La exportación está disponible para el rol administrador de TI.</Aviso>
            </div>
          )}
        </Tarjeta>

        <Tarjeta titulo="Observabilidad">
          <ul className="space-y-3 text-sm text-slate-700">
            <li>
              <strong>Logs de Vercel:</strong> peticiones y errores de las funciones del servidor (Server Actions y rutas).
            </li>
            <li>
              <strong>Logs de Supabase:</strong> API (PostgREST), Auth, Realtime y Postgres.
            </li>
            <li>
              <strong>Trazabilidad de negocio:</strong> bitácora <code>auditoria</code> y stream <code>eventos</code> (UC-019).
            </li>
            <li>
              <strong>Arquitectura objetivo:</strong> SIEM con logs, métricas y trazas centralizados.
            </li>
          </ul>
        </Tarjeta>
      </div>
    </>
  );
}
