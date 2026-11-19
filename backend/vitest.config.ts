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
    globalSetup: ["./test/globalSetup.ts"]
  },
  resolve: {
    alias: [{ find: "~", replacement: resolve(__dirname, "src") }]
  }
});
