"use client";
import { claseBoton } from "@/components/ui";

export default function ErrorErp({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white p-6 shadow-sm">
      <h1 className="text-lg font-semibold text-slate-900">No se pudo cargar esta pantalla</h1>
      <p className="mt-2 text-sm text-slate-600">{error.message || "Error inesperado."}</p>
      <p className="mt-2 text-xs text-slate-500">
        Si es la primera vez, revisa que los scripts SQL de <code>docs/sql</code> (01 a 05) estén ejecutados en Supabase.
      </p>
      <button onClick={reset} className={`${claseBoton("secundario")} mt-4`}>
        Reintentar
      </button>
    </div>
  );
}
