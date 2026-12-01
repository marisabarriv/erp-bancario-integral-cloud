// CAPA 4 · INFRAESTRUCTURA — cliente de Supabase para el navegador (Realtime del stream de eventos).
import { createBrowserClient } from "@supabase/ssr";

let cliente: ReturnType<typeof createBrowserClient> | null = null;

export function crearClienteNavegador() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)!;
  cliente ??= createBrowserClient(url, key);
  return cliente;
}
