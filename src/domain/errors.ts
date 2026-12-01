// CAPA 1 · ENTIDADES — error de regla de negocio (lo lanzan las reglas y los casos de uso).
export class ErrorDeNegocio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = "ErrorDeNegocio";
  }
}
