import type { NextConfig } from "next";

// Capa 4 · Infraestructura: configuración del framework.
// cacheComponents queda desactivado: todas las pantallas del ERP leen la sesión (cookies)
// y deben renderizarse por petición.
const nextConfig: NextConfig = {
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
