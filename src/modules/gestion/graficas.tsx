"use client";
// Dominios 5 y 8: gráficas de tesorería (brecha de liquidez), presupuesto y modelos predictivos (Recharts).
import { Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatoCOP } from "@/adapters/presenters/formato";

const compacto = new Intl.NumberFormat("es-CO", { notation: "compact", maximumFractionDigits: 1 });
const ejeMoneda = (v: number) => `$${compacto.format(v)}`;
const tooltipCop = (v: unknown) => formatoCOP(Number(v));

function SinDatos() {
  return <div className="grid h-64 place-items-center text-sm text-slate-500">Sin datos todavía.</div>;
}

export function GraficaBrecha({ datos }: { datos: { etiqueta: string; entradas: number; salidas: number; acumulada: number }[] }) {
  if (!datos.length) return <SinDatos />;
  const filas = datos.map((d) => ({ ...d, salidas: -d.salidas }));
  return (
    <ResponsiveContainer width="100%" height={280}>
      <ComposedChart data={filas} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="etiqueta" tick={{ fontSize: 11 }} />
        <YAxis tick={{ fontSize: 12 }} tickFormatter={ejeMoneda} />
        <Tooltip formatter={tooltipCop} />
        <Legend />
        <Bar dataKey="entradas" name="Entradas" fill="#0f9d8a" radius={[4, 4, 0, 0]} />
        <Bar dataKey="salidas" name="Salidas" fill="#d97706" radius={[0, 0, 4, 4]} />
        <Line type="monotone" dataKey="acumulada" name="Brecha acumulada" stroke="#1d4f91" strokeWidth={2} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function GraficaPresupuesto({ datos }: { datos: { rubro: string; monto_planeado: number; monto_ejecutado: number }[] }) {
  if (!datos.length) return <SinDatos />;
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={datos} margin={{ top: 8, right: 12, left: 28, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="rubro" tick={{ fontSize: 10 }} interval={0} angle={-25} textAnchor="end" height={70} />
        <YAxis tick={{ fontSize: 12 }} tickFormatter={ejeMoneda} />
        <Tooltip formatter={tooltipCop} />
        <Legend />
        <Bar dataKey="monto_planeado" name="Planeado" fill="#94a3b8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="monto_ejecutado" name="Ejecutado" fill="#1d4f91" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GraficaRecaudo({ datos }: { datos: { mes: string; programado: number; esperado: number }[] }) {
  if (!datos.some((d) => d.programado > 0)) return <SinDatos />;
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={datos} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} tickFormatter={ejeMoneda} />
        <Tooltip formatter={tooltipCop} />
        <Legend />
        <Bar dataKey="programado" name="Programado (contractual)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
        <Bar dataKey="esperado" name="Esperado (ajustado por PD)" fill="#0f9d8a" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function GraficaPronostico({ datos }: { datos: { punto: string; real: number | null; pronostico: number | null }[] }) {
  if (!datos.length) return <SinDatos />;
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={datos} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="punto" tick={{ fontSize: 12 }} />
        <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
        <Tooltip />
        <Legend />
        <Bar dataKey="real" name="Operaciones reales" fill="#1d4f91" radius={[4, 4, 0, 0]} />
        <Line type="monotone" dataKey="pronostico" name="Pronóstico (regresión)" stroke="#d97706" strokeWidth={2} strokeDasharray="5 4" />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
