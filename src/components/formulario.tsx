"use client";
// Formulario genérico conectado a una Server Action (controlador de la Capa 2).
import { useActionState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { EstadoAccion } from "@/adapters/in/acciones/estado";
import { claseBoton, cx } from "./ui";

type Accion = (prev: EstadoAccion, fd: FormData) => Promise<EstadoAccion>;

export function BotonEnviar({
  children,
  variante = "primario",
  tam = "md",
  name,
  value,
  className,
}: {
  children: ReactNode;
  variante?: "primario" | "secundario" | "peligro" | "exito";
  tam?: "md" | "sm";
  name?: string;
  value?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={cx(claseBoton(variante, tam), className)}>
      {pending ? "Procesando…" : children}
    </button>
  );
}

export function MensajeAccion({ estado }: { estado: EstadoAccion }) {
  if (!estado) return null;
  if (estado.error)
    return (
      <p key={estado.marca} role="alert" className="aparecer mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
        {estado.error}
      </p>
    );
  if (estado.mensaje)
    return (
      <p key={estado.marca} role="status" className={cx("aparecer mt-2 rounded-md px-3 py-2 text-sm", estado.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
        {estado.mensaje}
      </p>
    );
  return null;
}

/** Envuelve campos y botones; muestra el resultado o el error de la acción. */
export function FormularioAccion({
  accion,
  children,
  className,
  compacto = false,
}: {
  accion: Accion;
  children: ReactNode;
  className?: string;
  compacto?: boolean;
}) {
  const [estado, formAction] = useActionState(accion, null);
  return (
    <form action={formAction} className={className}>
      {children}
      {compacto ? (
        estado?.error ? (
          <p key={estado.marca} role="alert" className="aparecer mt-1 text-xs text-red-600">
            {estado.error}
          </p>
        ) : null
      ) : (
        <MensajeAccion estado={estado} />
      )}
    </form>
  );
}
