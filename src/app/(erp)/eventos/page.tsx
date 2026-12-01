import type { Metadata } from "next";
import { obtenerContenedor } from "@/infrastructure/contenedor";
import { requerirPerfil } from "@/infrastructure/sesion";
import { Encabezado, Tarjeta } from "@/components/ui";
import { StreamEventos } from "@/modules/gobierno/stream-eventos";

export const metadata: Metadata = { title: "Eventos en vivo" };

export default async function PaginaEventos() {
  await requerirPerfil("ver_eventos");
  const c = await obtenerContenedor();
  const eventos = await c.uc019.eventos(50);
  return (
    <>
      <Encabezado
        titulo="Stream de eventos transaccionales"
        uc="UC-019"
        dominio="9 · Integración"
        descripcion="Los dominios publican eventos (ClienteVinculado, CuentaAbierta, TransaccionRegistrada…) en la tabla eventos y aparecen aquí sin recargar gracias a Supabase Realtime. En la arquitectura objetivo es Kafka (diagrama 07)."
      />
      <Tarjeta titulo="Eventos (los nuevos se resaltan)">
        <StreamEventos iniciales={eventos} />
      </Tarjeta>
    </>
  );
}
