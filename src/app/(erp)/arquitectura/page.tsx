import type { Metadata } from "next";
import Image from "next/image";
import { EQUIVALENCIAS_ARQUITECTURA } from "@/application/use-cases/uc016AdministrarInfraestructura";
import { COLOR_CAPA, cx, Encabezado, TablaContenedor, Tarjeta } from "@/components/ui";

export const metadata: Metadata = { title: "Arquitectura" };

const CAPAS = [
  {
    n: 4 as const,
    nombre: "Infraestructura",
    togaf: "Tecnología · verde",
    carpeta: "src/infrastructure · src/app · src/proxy.ts",
    contenido: "Clientes de Supabase (servidor y navegador), proxy de sesión, configuración, composition root y rutas de Next.js.",
  },
  {
    n: 3 as const,
    nombre: "Casos de uso",
    togaf: "Negocio · amarillo",
    carpeta: "src/application",
    contenido: "Puertos de salida (ports/) y los casos de uso UC-001 a UC-026 (use-cases/), que son los puertos de entrada. Solo importan el dominio.",
  },
  {
    n: 2 as const,
    nombre: "Adaptadores",
    togaf: "Aplicación · celeste",
    carpeta: "src/adapters · src/modules",
    contenido: "Entrada: Server Actions y Route Handlers (controladores). Salida: repositorios de Supabase que implementan los puertos. Presentadores. UI por los 9 dominios.",
  },
  {
    n: 1 as const,
    nombre: "Entidades",
    togaf: "Datos · azul claro",
    carpeta: "src/domain",
    contenido: "Entidades y reglas puras: calcularCuotaFrances, scoreCredito, esOperacionAML, validarMonto, partida doble, CDT. Cero imports de frameworks.",
  },
];

const DOMINIOS = [
  ["1", "Captación (Core Banking)", "src/modules/captacion", "cuentas, cdts", "UC-002 a UC-005"],
  ["2", "Colocación (Core Banking)", "src/modules/colocacion", "creditos, cuotas", "UC-006 a UC-009, UC-011"],
  ["3", "Clientes (CRM) · expedientes digitales", "src/modules/clientes", "clientes, documentos_cliente + Storage", "UC-001, UC-024"],
  ["4", "Riesgos (crédito, AML/fraude, operacional)", "app/(erp)/riesgos, riesgo-operacional", "alertas_riesgo, riesgos_operacionales", "UC-007, UC-013, UC-025"],
  ["5", "Gestión financiera (contabilidad, tesorería, presupuesto)", "src/modules/gestion", "asientos_contables, operaciones_tesoreria, presupuestos", "UC-012, UC-021, UC-022"],
  ["6", "Operaciones (pagos, conciliaciones)", "src/modules/operaciones", "transacciones, conciliaciones", "UC-010, UC-023"],
  ["7", "Canales digitales", "app/(erp)/canales", "canales, oficinas", "UC-020"],
  ["8", "BI y analítica (tablero y modelos predictivos)", "src/modules/bi, gestion", "vistas v_*, v_cartera_riesgo", "UC-018, UC-026"],
  ["9", "Gobierno, seguridad, auditoría e integración", "src/modules/gobierno", "perfiles, auditoria, eventos", "UC-014, UC-015, UC-016, UC-017, UC-019"],
];

const DIAGRAMAS = [
  "Vista integrada de las 4 capas",
  "Regla de dependencia entre capas",
  "Capa 1 · Entidades del dominio bancario",
  "Capa 2 · Adaptadores, puertos y sistemas externos",
  "Capa 2 · Adaptadores sobre las entidades",
  "Capa 2 · Arquitectura funcional (9 dominios)",
  "Capa 2 · Integración por eventos (Kafka)",
  "Capa 3 · Caso de uso principal",
  "Capa 3 · Catálogo UC-001 a UC-020",
  "Capa 3 · Flujo registrar → validar → contabilizar → auditar",
  "Capa 3 · Trazabilidad de casos de uso a dominios",
  "Capa 4 · Componentes de infraestructura",
  "Capa 4 · Despliegue Cloud AWS (VPC, 2 AZ)",
  "Entregables y trazabilidad con las capas",
  "Roadmap de 18 meses",
];

/** Anillos concéntricos: Capa 4 afuera, Capa 1 (Entidades) en el centro. */
function Circulos() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm">
      {CAPAS.map((c, i) => (
        <div
          key={c.n}
          className={cx("absolute rounded-full border border-slate-400/70", COLOR_CAPA[c.n])}
          style={{ inset: `${i * 12.5}%` }}
        />
      ))}
      {CAPAS.map((c, i) => (
        <p
          key={c.n}
          className="absolute inset-x-0 text-center text-[11px] font-semibold text-slate-800 sm:text-xs"
          style={{ top: i === CAPAS.length - 1 ? "47%" : `${i * 12.5 + 4}%` }}
        >
          {c.n} · {c.nombre}
        </p>
      ))}
    </div>
  );
}

export default function PaginaArquitectura() {
  return (
    <>
      <Encabezado
        titulo="Arquitectura del prototipo"
        dominio="Parte 1 ↔ Parte 2"
        descripcion="El prototipo implementa en código la arquitectura Clean de 4 capas diseñada en Enterprise Architect (parte 1), con la numeración del equipo: 1 Entidades · 2 Adaptadores · 3 Casos de uso · 4 Infraestructura."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Tarjeta titulo="Las 4 capas y la regla de dependencia" className="lg:col-span-2">
          <Circulos />
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-center text-sm">
            <p className="font-semibold text-slate-800">Infraestructura → Adaptadores → Casos de uso → Entidades</p>
            <p className="mt-1 text-xs text-slate-500">
              El código solo depende hacia el centro. Lo verifica la prueba automática <code>src/arquitectura.test.ts</code>.
            </p>
          </div>
        </Tarjeta>
        <Tarjeta titulo="Mapa de carpetas Clean ↔ capas (colores TOGAF / ArchiMate)" className="lg:col-span-3">
          <ul className="space-y-3">
            {CAPAS.map((c) => (
              <li key={c.n} className={cx("rounded-lg border border-slate-300/60 p-3", COLOR_CAPA[c.n])}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-slate-900">
                    Capa {c.n} · {c.nombre}
                  </p>
                  <span className="text-xs text-slate-600">{c.togaf}</span>
                </div>
                <code className="text-xs text-slate-700">{c.carpeta}</code>
                <p className="mt-1 text-sm text-slate-700">{c.contenido}</p>
              </li>
            ))}
          </ul>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Diagrama 01 · Arquitectura Clean del ERP Bancario Integral Cloud (parte 1)" className="mt-6">
        <a href="/diagramas/d01.png" target="_blank" rel="noreferrer">
          <Image src="/diagramas/d01.png" alt="Arquitectura Clean de 4 capas del ERP Bancario" width={1600} height={1000} className="h-auto w-full rounded-lg border border-slate-200" priority />
        </a>
      </Tarjeta>

      <Tarjeta titulo="Arquitectura (parte 1) ↔ Prototipo (parte 2)" className="mt-6">
        <TablaContenedor>
          <table className="tabla">
            <thead>
              <tr>
                <th>Arquitectura objetivo</th>
                <th>Prototipo Vercel + Supabase</th>
              </tr>
            </thead>
            <tbody>
              {EQUIVALENCIAS_ARQUITECTURA.map((e) => (
                <tr key={e.arquitectura}>
                  <td className="font-medium">{e.arquitectura}</td>
                  <td>{e.prototipo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TablaContenedor>
      </Tarjeta>

      <Tarjeta titulo="Los 9 dominios funcionales (Capa 2) en el código" className="mt-6">
        <TablaContenedor>
          <table className="tabla">
            <thead>
              <tr>
                <th>#</th>
                <th>Dominio</th>
                <th>Código</th>
                <th>Tablas</th>
                <th>Casos de uso</th>
              </tr>
            </thead>
            <tbody>
              {DOMINIOS.map(([n, d, carpeta, tablas, ucs]) => (
                <tr key={n}>
                  <td>{n}</td>
                  <td className="font-medium">{d}</td>
                  <td>
                    <code className="text-xs">{carpeta}</code>
                  </td>
                  <td className="text-xs">{tablas}</td>
                  <td className="text-xs">{ucs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TablaContenedor>
      </Tarjeta>

      <Tarjeta titulo="Los 15 diagramas de la parte 1 (Enterprise Architect)" className="mt-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DIAGRAMAS.map((titulo, i) => {
            const archivo = `/diagramas/d${String(i + 1).padStart(2, "0")}.png`;
            return (
              <a key={archivo} href={archivo} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-lg border border-slate-200 bg-white">
                <Image src={archivo} alt={titulo} width={480} height={300} className="h-40 w-full object-cover object-top transition group-hover:opacity-90" />
                <p className="border-t border-slate-100 px-3 py-2 text-xs text-slate-700">
                  <span className="font-semibold">{String(i + 1).padStart(2, "0")}</span> · {titulo}
                </p>
              </a>
            );
          })}
        </div>
      </Tarjeta>
    </>
  );
}
