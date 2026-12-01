"use client";
// Stepper del caso de uso principal: REGISTRAR → VALIDAR → CONTABILIZAR → AUDITAR (diagrama 10 de la parte 1).
import { useEffect, useState } from "react";
import type { EstadoTransaccion } from "@/domain/entities";
import { estadoDePasos, PASOS_FLUJO, type EstadoPaso } from "@/domain/rules/operaciones";
import { cx } from "@/components/ui";

const DESCRIPCION: Record<(typeof PASOS_FLUJO)[number], string> = {
  registrar: "Transacción creada con su canal",
  validar: "Reglas de negocio, AML y fraude",
  contabilizar: "Saldo + asientos por partida doble",
  auditar: "Bitácora y evento publicado",
};

const ESTILO: Record<EstadoPaso, string> = {
  ok: "border-emerald-500 bg-emerald-500 text-white",
  fallo: "border-red-500 bg-red-500 text-white",
  omitido: "border-slate-300 bg-white text-slate-400",
};

export function FlujoOperacion({ estado, motivo, marca }: { estado: EstadoTransaccion; motivo?: string; marca?: number }) {
  const pasos = estadoDePasos(estado);
  const [visibles, setVisibles] = useState(0);

  // El contenedor se vuelve a montar con cada resultado (key = marca), así que la animación arranca en 0.
  useEffect(() => {
    const t = setInterval(() => setVisibles((v) => (v >= PASOS_FLUJO.length ? v : v + 1)), 350);
    return () => clearInterval(t);
  }, [marca]);

  return (
    <ol className="grid gap-3 sm:grid-cols-4">
      {PASOS_FLUJO.map((paso, i) => {
        const mostrado = i < visibles;
        const e = mostrado ? pasos[paso] : "omitido";
        return (
          <li key={paso} className={cx("relative rounded-lg border p-3 transition", mostrado ? "bg-white" : "bg-slate-50 opacity-60")}>
            <div className="flex items-center gap-2">
              <span className={cx("grid h-7 w-7 place-items-center rounded-full border-2 text-xs font-bold transition", ESTILO[e])}>
                {e === "ok" ? "✓" : e === "fallo" ? "✕" : i + 1}
              </span>
              <span className="text-sm font-semibold tracking-wide text-slate-800 uppercase">{paso}</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">{DESCRIPCION[paso]}</p>
            {mostrado && paso === "validar" && e === "fallo" && motivo && <p className="mt-1 text-xs font-medium text-red-600">{motivo}</p>}
            {mostrado && paso === "contabilizar" && e === "omitido" && <p className="mt-1 text-xs text-slate-500">No se movió el saldo</p>}
            {mostrado && paso === "auditar" && estado === "rechazada" && <p className="mt-1 text-xs text-slate-500">El rechazo quedó auditado</p>}
          </li>
        );
      })}
    </ol>
  );
}
