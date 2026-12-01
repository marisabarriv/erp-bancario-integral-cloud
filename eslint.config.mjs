import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Regla de dependencia de Clean Architecture (se revisa en cada `npm run lint`).
  {
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "next", "next/*", "react", "react-dom", "@supabase/*", "recharts"],
              message: "Capa 1 (domain) no puede depender de otras capas ni de frameworks.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/adapters/*", "@/infrastructure/*", "@/modules/*", "@/components/*", "@/app/*", "next", "next/*", "react", "@supabase/*"],
              message: "Capa 3 (application) solo puede depender de la Capa 1 (domain).",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
