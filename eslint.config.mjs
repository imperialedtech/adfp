import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const supabaseOnlyInRepositories = {
  group: ["@supabase/*"],
  message:
    "Only src/server/repositories (and src/server/auth) may import Supabase. Call a service instead.",
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Architecture boundaries (see docs/technical-plan.md, section 4).
  {
    // Screens and components: no direct data access, no partner adapters.
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            supabaseOnlyInRepositories,
            {
              group: ["@/server/repositories", "@/server/repositories/*", "@/server/adapters", "@/server/adapters/*"],
              message: "Screens call src/server/services only, never repositories or adapters.",
            },
          ],
        },
      ],
    },
  },
  {
    // Services hold business rules and must stay free of the database client.
    files: ["src/server/services/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [supabaseOnlyInRepositories] }],
    },
  },
  {
    // Domain is pure TypeScript: no framework, no database, no app code.
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/*", "@supabase/*", "next", "next/*", "react", "react/*"],
              message: "src/domain must stay pure. Use relative imports only.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "design/**", "node_modules/**"]),
]);

export default eslintConfig;
