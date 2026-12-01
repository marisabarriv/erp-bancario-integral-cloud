import type { ReactNode } from "react";
import { Marco } from "@/components/marco";
import { obtenerSesion } from "@/infrastructure/sesion";

export default async function LayoutErp({ children }: { children: ReactNode }) {
  const { perfil } = await obtenerSesion();
  return <Marco perfil={perfil}>{children}</Marco>;
}
