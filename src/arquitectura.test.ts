// Prueba de arquitectura: verifica la REGLA DE DEPENDENCIA de Clean Architecture.
// Capa 1 (domain) no importa nada externo; Capa 3 (application) solo importa domain.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function archivos(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? archivos(p) : /\.tsx?$/.test(n) && !/\.test\.ts$/.test(n) ? [p] : [];
  });
}

function imports(archivo: string): string[] {
  const src = readFileSync(archivo, "utf8");
  return [...src.matchAll(/(?:import|export)[^'"]*from\s+["']([^"']+)["']/g)].map((m) => m[1]);
}

const raiz = join(process.cwd(), "src");

describe("Regla de dependencia (Clean Architecture)", () => {
  it("Capa 1 · domain solo importa archivos de domain", () => {
    for (const f of archivos(join(raiz, "domain"))) {
      for (const i of imports(f)) {
        expect(i.startsWith("."), `${f} importa ${i}`).toBe(true);
      }
    }
  });

  it("Capa 3 · application solo importa domain y sus propios puertos", () => {
    for (const f of archivos(join(raiz, "application"))) {
      for (const i of imports(f)) {
        const permitido = i.startsWith("@/domain") || i.startsWith("@/application") || i.startsWith(".");
        expect(permitido, `${f} importa ${i}`).toBe(true);
      }
    }
  });

  it("Capa 2 · adapters no depende de las rutas de Next (app)", () => {
    for (const f of archivos(join(raiz, "adapters"))) {
      for (const i of imports(f)) {
        expect(i.startsWith("@/app/"), `${f} importa ${i}`).toBe(false);
      }
    }
  });
});
