"use client";
import { useActionState } from "react";
import { iniciarSesionAccion } from "@/adapters/in/acciones/sesion";
import { BotonEnviar, MensajeAccion } from "@/components/formulario";

export function FormularioLogin({ siguiente }: { siguiente: string }) {
  const [estado, accion] = useActionState(iniciarSesionAccion, null);
  return (
    <form action={accion} className="mt-6 space-y-4">
      <input type="hidden" name="next" value={siguiente} />
      <label className="block">
        <span className="etiqueta">Correo</span>
        <input name="email" type="email" required autoComplete="username" className="campo" placeholder="cajero@demo.test" />
      </label>
      <label className="block">
        <span className="etiqueta">Contraseña</span>
        <input name="password" type="password" required autoComplete="current-password" className="campo" />
      </label>
      <BotonEnviar className="w-full">Entrar</BotonEnviar>
      <MensajeAccion estado={estado} />
    </form>
  );
}
