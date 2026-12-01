import { cerrarSesionAccion } from "@/adapters/in/acciones/sesion";
import { claseBoton } from "@/components/ui";

export default function SinPerfil() {
  return (
    <div className="grid min-h-screen place-items-center p-6">
      <div className="max-w-md rounded-xl border border-amber-200 bg-white p-6 shadow-sm">
        <h1 className="text-lg font-semibold text-slate-900">Tu usuario no tiene perfil</h1>
        <p className="mt-2 text-sm text-slate-600">
          Iniciaste sesión, pero no existe una fila en <code>perfiles</code> para tu usuario. Pasa cuando el usuario se
          creó antes de ejecutar <code>02_funciones.sql</code> (el trigger crea el perfil). Bórralo y créalo de nuevo en
          Supabase, o inserta su perfil manualmente.
        </p>
        <form action={cerrarSesionAccion} className="mt-4">
          <button className={claseBoton("secundario")}>Cerrar sesión</button>
        </form>
      </div>
    </div>
  );
}
