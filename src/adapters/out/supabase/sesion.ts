// CAPA 2 · ADAPTADOR DE SALIDA — IAM con Supabase Auth (JWT) y la tabla perfiles.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { SesionPort } from "@/application/ports";
import type { Perfil } from "@/domain/entities";
import { ErrorDeNegocio } from "@/domain/errors";
import { exigir, mensajeAmigable } from "./errores";

export class SupabaseSesionAdapter implements SesionPort {
  constructor(private readonly db: SupabaseClient) {}

  async usuarioActual() {
    const { data } = await this.db.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
  }

  async perfilActual(): Promise<Perfil | null> {
    const usuario = await this.usuarioActual();
    if (!usuario) return null;
    const perfil = exigir(await this.db.from("perfiles").select("*").eq("id", usuario.id).maybeSingle()) as Perfil | null;
    return perfil;
  }

  async iniciarSesion(email: string, password: string): Promise<void> {
    const { error } = await this.db.auth.signInWithPassword({ email, password });
    if (error) {
      const msg = /invalid login credentials/i.test(error.message)
        ? "Correo o contraseña incorrectos"
        : /email not confirmed/i.test(error.message)
          ? "El correo no está confirmado en Supabase (marca «Auto Confirm User»)"
          : mensajeAmigable({ message: error.message });
      throw new ErrorDeNegocio(msg);
    }
  }

  async cerrarSesion(): Promise<void> {
    await this.db.auth.signOut();
  }
}
