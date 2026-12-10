import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    environment: "node",
    // Integration tests hit the real Supabase project and have their own
    // config + npm script (test:integration) — never picked up here.
    exclude: ["**/node_modules/**", "tests/integration/**"],
  },
  // The app compiles with jsx: "preserve", because Next runs its own JSX
  // transform. Vitest has no such step, so the language test — which renders
  // the real components to a string — needs the automatic runtime here.
  oxc: { jsx: { runtime: "automatic" } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});
