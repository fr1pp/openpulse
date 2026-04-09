import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const __dirname = fileURLToPath(new URL(".", import.meta.url));

// Does NOT include TanStackRouterVite — that plugin writes files to disk
// and is unnecessary during test runs.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [{ find: "@", replacement: path.resolve(__dirname, "./src") }],
  },
  test: {
    name: "client",
    globals: true,
    environment: "jsdom",
    alias: [{ find: "@", replacement: path.resolve(__dirname, "./src") }],
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/routeTree.gen.ts", "src/vite-env.d.ts", "src/main.tsx", "src/test/**"],
    },
  },
});
