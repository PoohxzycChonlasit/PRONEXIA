import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypeScript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextCoreWebVitals,
  ...nextTypeScript,
  globalIgnores([
    "**/.next/**",
    "apps/frontend/.next-fe-closure-001/**",
    "apps/frontend/.next-h03/**",
    "apps/frontend/.next-layered-home/**",
    "apps/frontend/.next-layered-home-previous/**",
    "**/dist/**",
    "**/generated/**",
    "**/coverage/**",
    "**/node_modules/**",
    "**/next-env.d.ts",
  ]),
]);
