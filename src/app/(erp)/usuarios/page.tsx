import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { ROLES } from "@/domain/entities";
import { asignarRolAccion } from "@/adapters/in/acciones/gobierno";
import { BotonEnviar, FormularioAccion } from "@/components/formulario";
import { Aviso, Encabezado, Insignia, TablaContenedor, Tarjeta } from "@/components/ui";
import { ETIQUETA_ROL, formatoFecha } from "@/adapters/presenters/formato";

export const metadata: Metadata = { title: "Usuarios y roles" };

export default async function PaginaUsuarios() {
  const perfil = await requerirPerfil("asignar_rol");
  const c = await obtenerContenedor();
  const usuarios = await c.uc015.usuarios();

  return (
    <>
      <Encabezado
        titulo="Identidades y accesos"
        uc="UC-015"
        dominio="9 · Seguridad"
        descripcion="Autenticación con Supabase Auth (JWT), roles en la tabla perfiles y Row Level Security en todas las tablas (Zero Trust, mínimo privilegio). Solo el administrador de TI y el oficial de seguridad cambian roles; el cambio queda auditado."
      />
      <div className="mb-6">
        <Aviso>
          Los usuarios se crean en Supabase → Authentication → Users (con «Auto Confirm User»). Un trigger les crea el perfil con rol
          <strong> cliente</strong>; aquí se les asigna el rol definitivo.
        </Aviso>
      </div>
      <Tarjeta titulo={`Usuarios (${usuarios.length})`}>
        <TablaContenedor>
          <table className="tabla">
            <thead>
              <tr>
                <th>Correo</th>
                <th>Rol actual</th>
                <th>Cliente vinculado</th>
                <th>Creado</th>
                <th>Cambiar rol</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.email}</td>
                  <td>
                    <Insignia tono={u.rol === "cliente" ? "gris" : "azul"}>{ETIQUETA_ROL[u.rol]}</Insignia>
                  </td>
                  <td>{u.cliente_nombre ?? <span className="text-slate-400">—</span>}</td>
                  <td className="text-slate-500">{formatoFecha(u.created_at ?? null)}</td>
                  <td>
                    {u.id === perfil.id ? (
                      <span className="text-xs text-slate-400">Tu usuario</span>
                    ) : (
                      <FormularioAccion accion={asignarRolAccion} compacto className="flex gap-1">
                        <input type="hidden" name="usuario_id" value={u.id} />
                        <select name="rol" defaultValue={u.rol} className="campo h-7 py-0 text-xs">
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ETIQUETA_ROL[r]}
                            </option>
                          ))}
                        </select>
                        <BotonEnviar tam="sm" variante="secundario">
                          Asignar
                        </BotonEnviar>
                      </FormularioAccion>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TablaContenedor>
      </Tarjeta>
    </>
  );
}
