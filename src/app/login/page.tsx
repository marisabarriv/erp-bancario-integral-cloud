import type { Metadata } from "next";
import Link from "next/link";
import { supabaseConfigurado } from "@/infrastructure/config/env";
import { FormularioLogin } from "./formulario-login";

export const metadata: Metadata = { title: "Iniciar sesión" };

const USUARIOS_DEMO = [
  ["cliente@demo.test", "Cliente (Ana Gómez)"],
  ["corporativo@demo.test", "Cliente corporativo (Comercializadora Andina)"],
  ["asesor@demo.test", "Asesor comercial"],
  ["cajero@demo.test", "Cajero"],
  ["analista@demo.test", "Analista de crédito"],
  ["gerente@demo.test", "Gerente de oficina"],
  ["director@demo.test", "Director financiero"],
  ["riesgos@demo.test", "Oficial de riesgos"],
  ["seguridad@demo.test", "Oficial de seguridad"],
  ["auditor@demo.test", "Auditor interno"],
  ["admin@demo.test", "Administrador de TI"],
];

export default async function PaginaLogin({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-marca p-10 text-white lg:flex">
        <div>
          <p className="text-sm font-semibold text-blue-200">Universidad del Norte · Diseño de Software I</p>
          <h1 className="mt-6 text-4xl font-semibold tracking-tight">ERP Bancario Integral Cloud</h1>
          <p className="mt-4 max-w-md text-blue-100">
            Captación, colocación y gestión financiera con un Core Banking transaccional: cada operación queda
            <strong> registrada, validada, contabilizada y auditada</strong>.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-800">
          <span className="rounded-md bg-capa-datos px-3 py-2 font-medium">Capa 1 · Entidades</span>
          <span className="rounded-md bg-capa-aplicacion px-3 py-2 font-medium">Capa 2 · Adaptadores</span>
          <span className="rounded-md bg-capa-negocio px-3 py-2 font-medium">Capa 3 · Casos de uso</span>
          <span className="rounded-md bg-capa-tecnologia px-3 py-2 font-medium">Capa 4 · Infraestructura</span>
        </div>
      </div>

      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold text-slate-900">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-slate-600">Usa tu correo y contraseña de Supabase Auth.</p>
          {!supabaseConfigurado() && (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              Falta configurar <code>NEXT_PUBLIC_SUPABASE_URL</code> y <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
            </p>
          )}
          <FormularioLogin siguiente={typeof next === "string" ? next : ""} />

          <details className="mt-6 rounded-lg border border-slate-200 bg-white p-3 text-sm">
            <summary className="cursor-pointer font-medium text-slate-700">Usuarios de demostración</summary>
            <ul className="mt-2 space-y-1 text-slate-600">
              {USUARIOS_DEMO.map(([correo, rol]) => (
                <li key={correo} className="flex justify-between gap-2">
                  <code className="text-xs">{correo}</code>
                  <span className="text-xs text-slate-500">{rol}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">La contraseña de prueba la entrega el equipo.</p>
          </details>

          <p className="mt-6 text-center text-sm text-slate-500">
            <Link className="text-marca-claro hover:underline" href="/arquitectura">
              Ver la arquitectura del prototipo →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
