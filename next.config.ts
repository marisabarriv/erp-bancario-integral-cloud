import type { NextConfig } from "next";

// Capa 4 · Infraestructura: configuración del framework.
// cacheComponents queda desactivado: todas las pantallas del ERP leen la sesión (cookies)
// y deben renderizarse por petición.
const nextConfig: NextConfig = {
  experimental: {
    // Expediente digital: los documentos (hasta 4 MB) se suben con una Server Action.
    serverActions: { bodySizeLimit: "5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
