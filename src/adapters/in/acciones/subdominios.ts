"use server";
// CAPA 2 · CONTROLADOR (Server Actions) — UC-021 tesorería, UC-022 presupuesto, UC-023 conciliaciones,
// UC-024 expediente digital y UC-025 riesgo operacional.
import { redirect } from "next/navigation";
import type { CategoriaRiesgoOp } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { obtenerSesion } from "@/infrastructure/sesion";
import { ejecutarAccion, numero, texto, textoONulo, type EstadoAccion } from "./estado";
import { formatoCOP } from "@/adapters/presenters/formato";

const porcentaje = (fd: FormData, k: string) => numero(fd, k) / 100;

// ---------- UC-021 Tesorería ----------
export async function invertirExcedentesAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc021.invertir(texto(fd, "instrumento"), numero(fd, "monto"), porcentaje(fd, "tasa"), numero(fd, "plazo")),
    "Inversión registrada y contabilizada (1302 Inversiones / 1105 Caja)",
    ["/tesoreria", "/contabilidad", "/conciliaciones"],
  );
}

export async function redimirInversionAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc021.redimir(texto(fd, "operacion_id")),
    (r) => `Inversión redimida. Rendimiento causado: ${formatoCOP(r)}`,
    ["/tesoreria", "/contabilidad", "/conciliaciones"],
  );
}

// ---------- UC-022 Presupuesto ----------
export async function definirPresupuestoAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc022.definir(texto(fd, "periodo"), texto(fd, "cuenta"), texto(fd, "rubro"), numero(fd, "monto")),
    "Presupuesto guardado",
    ["/presupuesto"],
  );
}

// ---------- UC-023 Conciliaciones ----------
export async function ejecutarConciliacionAccion(): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(() => c.uc023.ejecutar(), "Conciliación ejecutada", ["/conciliaciones"]);
}

// ---------- UC-024 Expediente digital ----------
export async function cargarDocumentoAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    async () => {
      const { perfil } = await obtenerSesion();
      let clienteId = texto(fd, "cliente_id");
      if (perfil?.rol === "cliente") {
        // El cliente solo carga a su propio expediente, aunque manipule el formulario.
        if (!perfil.cliente_id) throw new ErrorDeNegocio("Tu usuario aún no está vinculado a un cliente");
        clienteId = perfil.cliente_id;
      }
      const f = fd.get("archivo");
      const archivo =
        f instanceof File && f.size > 0 ? { nombre: f.name, tipoMime: f.type, tamano: f.size, datos: f } : null;
      return c.uc024.cargar(clienteId, texto(fd, "tipo"), archivo);
    },
    "Documento cargado al expediente. Queda pendiente de revisión.",
    ["/expedientes"],
  );
}

export async function revisarDocumentoAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  const decision = texto(fd, "decision");
  return ejecutarAccion(
    () => c.uc024.revisar(texto(fd, "documento_id"), decision, textoONulo(fd, "nota")),
    decision === "verificado" ? "Documento verificado" : "Documento rechazado",
    ["/expedientes"],
  );
}

/** Descarga: genera una URL firmada de 2 minutos al archivo privado y redirige. */
export async function descargarDocumentoAccion(fd: FormData) {
  const c = await obtenerContenedor();
  const url = await c.uc024.urlDescarga(texto(fd, "ruta"));
  if (!url) throw new ErrorDeNegocio("No se pudo abrir el archivo");
  redirect(url);
}

// ---------- UC-025 Riesgo operacional ----------
export async function reportarRiesgoOperacionalAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () =>
      c.uc025.reportar({
        categoria: texto(fd, "categoria") as CategoriaRiesgoOp,
        proceso: texto(fd, "proceso"),
        descripcion: texto(fd, "descripcion"),
        probabilidad: numero(fd, "probabilidad"),
        impacto: numero(fd, "impacto"),
        perdidaEstimada: texto(fd, "perdida") ? numero(fd, "perdida") : 0,
      }),
    "Evento de riesgo operacional reportado",
    ["/riesgo-operacional"],
  );
}

export async function gestionarRiesgoOperacionalAccion(_prev: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const c = await obtenerContenedor();
  return ejecutarAccion(
    () => c.uc025.gestionar(texto(fd, "riesgo_id"), texto(fd, "estado"), textoONulo(fd, "plan")),
    "Riesgo actualizado",
    ["/riesgo-operacional"],
  );
}
