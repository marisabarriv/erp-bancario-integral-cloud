// Marco de la aplicación: barra lateral con el menú según el rol y cabecera con el usuario.
import Link from "next/link";
import type { ReactNode } from "react";
import type { Perfil } from "@/domain/entities";
import { puede } from "@/domain/rules/autorizacion";
import { ETIQUETA_ROL } from "@/adapters/presenters/formato";
import { cerrarSesionAccion } from "@/adapters/in/acciones/sesion";
import { MENU, type GrupoMenu } from "./menu";
import { MenuLateral, MenuMovil } from "./navegacion";
import { claseBoton } from "./ui";

const PUBLICAS = new Set(["/arquitectura", "/infraestructura"]);

export function menuPara(perfil: Perfil | null): GrupoMenu[] {
  return MENU.map((g) => ({
    ...g,
    entradas: g.entradas.filter((e) => (perfil ? !e.permiso || puede(perfil.rol, e.permiso) : PUBLICAS.has(e.href))),
  })).filter((g) => g.entradas.length > 0);
}

function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 text-white">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/15 text-sm font-bold">EB</span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold">ERP Bancario</span>
        <span className="block text-[11px] text-blue-200/80">Integral Cloud</span>
      </span>
    </Link>
  );
}

export function Marco({ perfil, children }: { perfil: Perfil | null; children: ReactNode }) {
  const grupos = menuPara(perfil);
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-marca lg:flex">
        <div className="flex h-16 items-center px-5">
          <Logo />
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-6">
          <MenuLateral grupos={grupos} />
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 bg-marca px-4 lg:bg-white/85 lg:px-8 lg:shadow-[0_1px_0_#e2e8f0] lg:backdrop-blur">
        <div className="flex items-center gap-3 lg:hidden">
          <Logo />
        </div>
        <div className="hidden text-sm text-slate-500 lg:block">Prototipo · Diseño de Software I · Universidad del Norte</div>
        <div className="flex items-center gap-3">
          {perfil ? (
            <>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-white lg:text-slate-800">{perfil.email}</p>
                <p className="text-xs text-blue-200 lg:text-slate-500">{ETIQUETA_ROL[perfil.rol]}</p>
              </div>
              <form action={cerrarSesionAccion}>
                <button className={claseBoton("secundario", "sm")}>Salir</button>
              </form>
            </>
          ) : (
            <Link href="/login" className={claseBoton("secundario", "sm")}>
              Iniciar sesión
            </Link>
          )}
          <MenuMovil grupos={grupos} />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</main>
    </div>
  );
}
