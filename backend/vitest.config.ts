import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  root: ".",
  esbuild: {
    tsconfigRaw: "{}"
  },
  test: {
    clearMocks: true,
    globals: true,
    setupFiles: ["./test/setup.ts"],
    globalSetup: ["./test/globalSetup.ts"],
    // Run hooks in order (Vitest < 2 runs them in parallel), so test/db.ts
    // empties collections before a file's own beforeEach seeds them.
    sequence: { hooks: "stack" }
  },
  resolve: {
    alias: [{ find: "~", replacement: resolve(__dirname, "src") }]
  }
});
