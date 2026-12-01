"use client";
// Dominio 8 · BI y analítica: gráficas del tablero (UC-018) con Recharts.
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ETIQUETA_CANAL, ETIQUETA_CREDITO, formatoCOP } from "@/adapters/presenters/formato";
import type { Canal, OperacionesPorCanal, OperacionesPorDia, TipoCredito } from "@/domain/entities";

const COLORES = ["#1d4f91", "#0f9d8a", "#d97706", "#7c3aed"];
const compacto = new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 });
const ejeMoneda = (v: number) => `$${compacto.format(v)}`;

function SinDatos() {
  return <div className="grid h-64 place-items-center text-sm text-slate-500">Sin datos todavía.</div>;
}

export function GraficaPorDia({ datos }: { datos: OperacionesPorDia[] }) {
  if (!datos.length) return <SinDatos />;
  const filas = datos.map((d) => ({ ...d, dia: d.dia.slice(5) }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={filas} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="dia" tick={{ fontSize: 12 }} />
        <YAxis yAxisId="ops" tick={{ fontSize: 12 }} allowDecimals={false} />
        <YAxis yAxisId="monto" orientation="right" tick={{ fontSize: 12 }} tickFormatter={ejeMoneda} />
        <Tooltip formatter={(v, n) => (n === "Monto" ? formatoCOP(Number(v)) : v)} />
        <Legend />
        <Line yAxisId="ops" type="monotone" dataKey="operaciones" name="Operaciones" stroke="#1d4f91" strokeWidth={2} />
        <Line yAxisId="monto" type="monotone" dataKey="monto" name="Monto" stroke="#0f9d8a" strokeWidth={2} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function GraficaPorCanal({ datos }: { datos: OperacionesPorCanal[] }) {
  if (!datos.length) return <SinDatos />;
  const filas = datos.map((d) => ({ ...d, nombre: ETIQUETA_CANAL[d.canal as Canal] ?? d.canal }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={filas} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="nombre" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip formatter={(v, n) => (n === "Monto" ? formatoCOP(Number(v)) : v)} />
        <Bar dataKey="operaciones" name="Operaciones" radius={[4, 4, 0, 0]}>
          {filas.map((_, i) => (
            <Cell key={i} fill={COLORES[i % COLORES.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GraficaPorLinea({ datos }: { datos: { tipo: string; creditos: number; monto: number }[] }) {
  if (!datos.length) return <SinDatos />;
  const filas = datos.map((d) => ({ ...d, nombre: ETIQUETA_CREDITO[d.tipo as TipoCredito] ?? d.tipo }));
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={filas} layout="vertical" margin={{ top: 8, right: 16, left: 24, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={ejeMoneda} />
        <YAxis type="category" dataKey="nombre" tick={{ fontSize: 12 }} width={100} />
        <Tooltip formatter={(v) => formatoCOP(Number(v))} />
        <Bar dataKey="monto" name="Monto" fill="#7c3aed" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
