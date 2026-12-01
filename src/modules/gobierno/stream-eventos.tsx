"use client";
// Dominio 9 · Integración: stream de eventos EN VIVO con Supabase Realtime (equivalente de Kafka).
import { useEffect, useState } from "react";
import type { EventoDominio } from "@/domain/entities";
import { crearClienteNavegador } from "@/infrastructure/supabase/browser";
import { ETIQUETA_DOMINIO, formatoFechaHora } from "@/adapters/presenters/formato";
import { cx, Insignia } from "@/components/ui";

const CONSUMIDORES: Record<string, string> = {
  ClienteVinculado: "Fraude y AML, Data Lake",
  CuentaAbierta: "Contabilidad, Auditoría",
  CDTConstituido: "Contabilidad, Tesorería",
  CreditoAprobado: "Tesorería, Auditoría",
  CreditoDesembolsado: "Contabilidad, Tesorería",
  TransaccionRegistrada: "Fraude y AML, Conciliaciones, Auditoría, Data Lake",
  PagoRecaudoRegistrado: "Contabilidad, Conciliaciones",
};

export function StreamEventos({ iniciales }: { iniciales: EventoDominio[] }) {
  const [eventos, setEventos] = useState(iniciales);
  const [nuevos, setNuevos] = useState<Set<number>>(new Set());
  const [estado, setEstado] = useState<"conectando" | "en vivo" | "desconectado">("conectando");

  useEffect(() => {
    const supabase = crearClienteNavegador();
    const canal = supabase
      .channel("eventos-erp")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "eventos" }, (payload: { new: unknown }) => {
        const ev = payload.new as EventoDominio;
        setEventos((prev) => [ev, ...prev].slice(0, 100));
        setNuevos((prev) => new Set(prev).add(ev.id));
      })
      .subscribe((s: string) => setEstado(s === "SUBSCRIBED" ? "en vivo" : s === "CHANNEL_ERROR" || s === "CLOSED" || s === "TIMED_OUT" ? "desconectado" : "conectando"));
    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  return (
    <div>
      <div className="mb-3 flex items-center gap-2 text-sm">
        <span className={cx("h-2.5 w-2.5 rounded-full", estado === "en vivo" ? "animate-pulse bg-emerald-500" : estado === "conectando" ? "bg-amber-400" : "bg-red-500")} />
        <span className="font-medium capitalize">{estado}</span>
        <span className="text-slate-500">· suscripción a INSERT en la tabla eventos (patrón outbox)</span>
      </div>
      <div className="-mx-4 -mb-4 overflow-x-auto">
        <table className="tabla">
          <thead>
            <tr>
              <th>#</th>
              <th>Fecha</th>
              <th>Evento</th>
              <th>Dominio productor</th>
              <th>Consumidores (arquitectura)</th>
              <th>Payload</th>
            </tr>
          </thead>
          <tbody>
            {eventos.map((e) => (
              <tr key={e.id} className={nuevos.has(e.id) ? "aparecer" : undefined}>
                <td className="text-xs text-slate-400 tabular-nums">{e.id}</td>
                <td className="whitespace-nowrap text-slate-500">{formatoFechaHora(e.created_at)}</td>
                <td>
                  <Insignia tono={nuevos.has(e.id) ? "verde" : "azul"}>{e.tipo}</Insignia>
                </td>
                <td>{ETIQUETA_DOMINIO[e.dominio] ?? e.dominio}</td>
                <td className="text-xs text-slate-500">{CONSUMIDORES[e.tipo] ?? "—"}</td>
                <td className="max-w-xs truncate font-mono text-xs text-slate-600">{JSON.stringify(e.payload)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
