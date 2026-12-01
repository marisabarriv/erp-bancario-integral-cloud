"use client";
// Menú lateral (escritorio) y desplegable (móvil); resalta la ruta activa.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { GrupoMenu } from "./menu";
import { cx } from "./ui";

function Lista({ grupos, alNavegar }: { grupos: GrupoMenu[]; alNavegar?: () => void }) {
  const ruta = usePathname();
  return (
    <nav className="space-y-4">
      {grupos.map((g) => (
        <div key={g.grupo}>
          <p className="mb-1 px-3 text-[11px] font-semibold tracking-wide text-blue-200/70 uppercase">{g.grupo}</p>
          <ul className="space-y-0.5">
            {g.entradas.map((e) => {
              const activa = ruta === e.href || ruta.startsWith(e.href + "/");
              return (
                <li key={e.href}>
                  <Link
                    href={e.href}
                    onClick={alNavegar}
                    className={cx(
                      "flex items-center justify-between gap-2 rounded-md px-3 py-1.5 text-sm",
                      activa ? "bg-white/15 font-medium text-white" : "text-blue-50/85 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <span className="truncate">{e.etiqueta}</span>
                    <span className="shrink-0 text-[10px] text-blue-200/60">{e.uc}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

export function MenuLateral({ grupos }: { grupos: GrupoMenu[] }) {
  return <Lista grupos={grupos} />;
}

export function MenuMovil({ grupos }: { grupos: GrupoMenu[] }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        className="rounded-md border border-white/20 px-3 py-1.5 text-sm text-white"
        aria-expanded={abierto}
      >
        {abierto ? "Cerrar" : "Menú"}
      </button>
      {abierto && (
        <div className="absolute inset-x-0 top-14 z-40 max-h-[80vh] overflow-y-auto bg-marca p-4 shadow-xl">
          <Lista grupos={grupos} alNavegar={() => setAbierto(false)} />
        </div>
      )}
    </div>
  );
}
