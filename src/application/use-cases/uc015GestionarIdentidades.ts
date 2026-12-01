// UC-015 · Gestionar identidades y accesos (dominio 9 · Seguridad). RF-01 y RF-02.
import type { GobiernoRepository, SesionPort } from "@/application/ports";
import { ROLES, type Rol } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";

export class Uc015GestionarIdentidades {
  constructor(
    private readonly sesion: SesionPort,
    private readonly gobierno: GobiernoRepository,
  ) {}

  async iniciarSesion(email: string, password: string) {
    if (!email.trim() || !password) throw new ErrorDeNegocio("Escribe tu correo y tu contraseña");
    await this.sesion.iniciarSesion(email.trim().toLowerCase(), password);
  }

  cerrarSesion() {
    return this.sesion.cerrarSesion();
  }

  perfilActual() {
    return this.sesion.perfilActual();
  }

  usuarioActual() {
    return this.sesion.usuarioActual();
  }

  usuarios() {
    return this.gobierno.perfiles();
  }

  async asignarRol(usuarioId: string, rol: string) {
    if (!(ROLES as readonly string[]).includes(rol)) throw new ErrorDeNegocio("Rol inválido");
    const yo = await this.sesion.usuarioActual();
    if (yo?.id === usuarioId) throw new ErrorDeNegocio("No puedes cambiar tu propio rol");
    return this.gobierno.asignarRol(usuarioId, rol as Rol);
  }
}
