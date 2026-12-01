// UC-001 · Registrar y administrar clientes (dominio 3 · Clientes / CRM). Actor: asesor comercial.
import type { ClienteRepository, DatosCliente } from "@/application/ports";
import { ErrorDeNegocio } from "@/domain/errors";

export class Uc001GestionarClientes {
  constructor(private readonly clientes: ClienteRepository) {}

  listar(texto?: string) {
    return this.clientes.listar(texto?.trim() || undefined);
  }

  obtener(id: string) {
    return this.clientes.obtener(id);
  }

  async registrar(datos: DatosCliente): Promise<string> {
    if (!datos.documento.trim()) throw new ErrorDeNegocio("El documento es obligatorio");
    if (!datos.nombre.trim()) throw new ErrorDeNegocio("El nombre es obligatorio");
    if (!(datos.ingresos >= 0)) throw new ErrorDeNegocio("Los ingresos no pueden ser negativos");
    return this.clientes.registrar({ ...datos, documento: datos.documento.trim(), nombre: datos.nombre.trim() });
  }

  async editar(id: string, datos: Omit<DatosCliente, "tipo" | "documento">): Promise<void> {
    if (!datos.nombre.trim()) throw new ErrorDeNegocio("El nombre es obligatorio");
    if (!(datos.ingresos >= 0)) throw new ErrorDeNegocio("Los ingresos no pueden ser negativos");
    return this.clientes.actualizar(id, datos);
  }

  /** RF-04: aprobar o rechazar el KYC. Si se aprueba se publica el evento ClienteVinculado. */
  actualizarKyc(id: string, estado: "aprobado" | "rechazado") {
    return this.clientes.actualizarKyc(id, estado);
  }

  vincularUsuario(email: string, clienteId: string) {
    if (!email.includes("@")) throw new ErrorDeNegocio("Correo inválido");
    return this.clientes.vincularUsuario(email.trim().toLowerCase(), clienteId);
  }
}
