import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  test: {
    environment: "node",
    // Integration tests hit the real Supabase project and have their own
    // config + npm script (test:integration) — never picked up here.
    exclude: ["**/node_modules/**", "tests/integration/**"],
  },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
});
