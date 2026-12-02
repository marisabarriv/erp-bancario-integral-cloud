// UC-024 · Gestionar expediente digital (dominio 3 · Clientes): carga de documentos KYC al
// almacenamiento de objetos, revisión y completitud según el tipo de cliente.
import type { ExpedienteRepository } from "@/application/ports";
import { TIPOS_DOCUMENTO, type ArchivoAdjunto, type TipoCliente, type TipoDocumento } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { completitudExpediente, validarArchivoExpediente } from "@/domain/rules";

export class Uc024GestionarExpediente {
  constructor(private readonly expedientes: ExpedienteRepository) {}

  async expediente(clienteId: string, tipoCliente: TipoCliente) {
    const documentos = await this.expedientes.documentos(clienteId);
    return { documentos, completitud: completitudExpediente(tipoCliente, documentos) };
  }

  bandejaRevision() {
    return this.expedientes.pendientes();
  }

  cargar(clienteId: string, tipo: string, archivo: ArchivoAdjunto | null) {
    if (!TIPOS_DOCUMENTO.includes(tipo as TipoDocumento)) throw new ErrorDeNegocio("Elige el tipo de documento");
    if (!archivo) throw new ErrorDeNegocio("Adjunta el archivo");
    const motivo = validarArchivoExpediente(archivo.tipoMime, archivo.tamano);
    if (motivo) throw new ErrorDeNegocio(motivo);
    return this.expedientes.cargar(clienteId, tipo as TipoDocumento, archivo);
  }

  revisar(documentoId: string, estado: string, nota: string | null) {
    if (estado !== "verificado" && estado !== "rechazado") throw new ErrorDeNegocio("Decisión inválida");
    if (estado === "rechazado" && !nota?.trim()) throw new ErrorDeNegocio("Indica el motivo del rechazo");
    return this.expedientes.revisar(documentoId, estado, nota?.trim() || null);
  }

  urlDescarga(ruta: string) {
    return this.expedientes.urlTemporal(ruta);
  }
}
