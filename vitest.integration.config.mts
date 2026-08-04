import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Separate from vitest.config.mts on purpose: these tests hit the real
// Supabase project (Postgres + PostgREST), not the in-memory fake. Run via
// `npm run test:integration` — never picked up by the default `npm run test`.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/integration/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});
