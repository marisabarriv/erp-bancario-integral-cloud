// Componentes visuales compartidos (sin estado). Parte del framework de UI (Capa 4).
import Link from "next/link";
import type { ReactNode } from "react";
import type { Tono } from "@/adapters/presenters/formato";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

const TONOS: Record<Tono, string> = {
  verde: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rojo: "bg-red-50 text-red-700 ring-red-600/20",
  ambar: "bg-amber-50 text-amber-800 ring-amber-600/20",
  azul: "bg-blue-50 text-blue-700 ring-blue-600/20",
  gris: "bg-slate-100 text-slate-600 ring-slate-500/20",
  violeta: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

export function Insignia({ tono = "gris", children }: { tono?: Tono; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap", TONOS[tono])}>
      {children}
    </span>
  );
}

/** Insignia con el color TOGAF de la capa (une la parte 1 y la parte 2). */
export const COLOR_CAPA = {
  1: "bg-capa-datos",
  2: "bg-capa-aplicacion",
  3: "bg-capa-negocio",
  4: "bg-capa-tecnologia",
} as const;

export function InsigniaCapa({ capa, children }: { capa: 1 | 2 | 3 | 4; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-md border border-slate-300/70 px-2 py-0.5 text-[11px] font-semibold text-slate-700", COLOR_CAPA[capa])}>
      {children}
    </span>
  );
}

export function Encabezado({
  titulo,
  descripcion,
  uc,
  dominio,
  acciones,
}: {
  titulo: string;
  descripcion?: ReactNode;
  uc?: string;
  dominio?: string;
  acciones?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {uc && <InsigniaCapa capa={3}>{uc}</InsigniaCapa>}
          {dominio && <InsigniaCapa capa={2}>Dominio {dominio}</InsigniaCapa>}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{titulo}</h1>
        {descripcion && <p className="mt-1 max-w-3xl text-sm text-slate-600">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2">{acciones}</div>}
    </div>
  );
}

export function Tarjeta({ titulo, children, className, extra }: { titulo?: ReactNode; children: ReactNode; className?: string; extra?: ReactNode }) {
  return (
    <section className={cx("min-w-0 rounded-xl border border-slate-200 bg-white shadow-sm", className)}>
      {titulo && (
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-800">{titulo}</h2>
          {extra}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function TablaContenedor({ children }: { children: ReactNode }) {
  return <div className="-mx-4 -mb-4 overflow-x-auto">{children}</div>;
}

export function Indicador({ titulo, valor, detalle, tono = "azul" }: { titulo: string; valor: ReactNode; detalle?: ReactNode; tono?: Tono }) {
  const barra: Record<Tono, string> = {
    azul: "bg-blue-600",
    verde: "bg-emerald-600",
    rojo: "bg-red-600",
    ambar: "bg-amber-500",
    gris: "bg-slate-400",
    violeta: "bg-violet-600",
  };
  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className={cx("absolute inset-y-0 left-0 w-1", barra[tono])} />
      <p className="text-xs font-medium text-slate-500">{titulo}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight text-slate-900 tabular-nums">{valor}</p>
      {detalle && <p className="mt-0.5 text-xs text-slate-500">{detalle}</p>}
    </div>
  );
}

export function Aviso({ tono = "azul", children }: { tono?: Tono; children: ReactNode }) {
  const estilos: Record<Tono, string> = {
    azul: "border-blue-200 bg-blue-50 text-blue-900",
    verde: "border-emerald-200 bg-emerald-50 text-emerald-900",
    rojo: "border-red-200 bg-red-50 text-red-900",
    ambar: "border-amber-200 bg-amber-50 text-amber-900",
    gris: "border-slate-200 bg-slate-50 text-slate-700",
    violeta: "border-violet-200 bg-violet-50 text-violet-900",
  };
  return <div className={cx("rounded-lg border px-4 py-3 text-sm", estilos[tono])}>{children}</div>;
}

export const claseBoton = (variante: "primario" | "secundario" | "peligro" | "exito" = "primario", tam: "md" | "sm" = "md") =>
  cx(
    "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60",
    tam === "md" ? "px-4 py-2 text-sm" : "px-2.5 py-1 text-xs",
    variante === "primario" && "bg-marca text-white hover:bg-marca-claro",
    variante === "secundario" && "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
    variante === "peligro" && "bg-red-600 text-white hover:bg-red-700",
    variante === "exito" && "bg-emerald-600 text-white hover:bg-emerald-700",
  );

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

export function Paginacion({ pagina, total, tamano, href }: { pagina: number; total: number; tamano: number; href: (p: number) => string }) {
  const paginas = Math.max(1, Math.ceil(total / tamano));
  return (
    <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
      <span>
        {total} registros · página {pagina} de {paginas}
      </span>
      <div className="flex gap-2">
        {pagina > 1 ? (
          <Link className={claseBoton("secundario", "sm")} href={href(pagina - 1)}>
            ← Anterior
          </Link>
        ) : null}
        {pagina < paginas ? (
          <Link className={claseBoton("secundario", "sm")} href={href(pagina + 1)}>
            Siguiente →
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function Campo({ etiqueta, children, ayuda, className }: { etiqueta: string; children: ReactNode; ayuda?: ReactNode; className?: string }) {
  return (
    <label className={cx("block", className)}>
      <span className="etiqueta">{etiqueta}</span>
      {children}
      {ayuda && <span className="mt-1 block text-xs text-slate-500">{ayuda}</span>}
    </label>
  );
}

export function Filtros({ opciones, actual, href }: { opciones: { valor: string; etiqueta: string }[]; actual: string; href: (v: string) => string }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {opciones.map((o) => (
        <Link
          key={o.valor}
          href={href(o.valor)}
          className={cx(
            "rounded-md px-3 py-1 text-xs font-medium",
            o.valor === actual ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900",
          )}
        >
          {o.etiqueta}
        </Link>
      ))}
    </div>
  );
}
