// CAPA 2 · PRESENTADOR — serializa filas a CSV (separador ";" para abrir directo en Excel en español).

function celda(v: unknown): string {
  if (v === null || v === undefined) return "";
  const s = typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function aCsv(filas: Record<string, unknown>[], columnas?: string[]): string {
  const cols = columnas ?? (filas[0] ? Object.keys(filas[0]) : []);
  const lineas = [cols.join(";"), ...filas.map((f) => cols.map((c) => celda(f[c])).join(";"))];
  return "﻿" + lineas.join("\r\n");
}
