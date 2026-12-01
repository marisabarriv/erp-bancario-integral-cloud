// UC-020 · Administrar canales digitales (dominio 7 · Canales). RN-08: un canal inactivo rechaza operaciones.
import type { GobiernoRepository } from "@/application/ports";
import { CANALES, type Canal } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";

export class Uc020AdministrarCanales {
  constructor(private readonly gobierno: GobiernoRepository) {}

  listar() {
    return this.gobierno.canales();
  }

  oficinas() {
    return this.gobierno.oficinas();
  }

  cambiar(canal: string, activo: boolean) {
    if (!(CANALES as readonly string[]).includes(canal)) throw new ErrorDeNegocio("Canal inválido");
    return this.gobierno.cambiarCanal(canal as Canal, activo);
  }
}
