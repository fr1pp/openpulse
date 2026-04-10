import path from "node:path";

import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const isTest = Boolean(process.env.VITEST);

export default defineConfig({
  plugins: [
    // ORDER MATTERS: TanStack Router MUST be first
    // Excluded during test runs — the plugin writes files to disk
    ...(!isTest
      ? [
          tanstackRouter({
            target: "react",
            autoCodeSplitting: true,
          }),
        ]
      : []),
    react(),
    // Excluded during test runs — unnecessary overhead
    ...(!isTest ? [tailwindcss()] : []),
    basicSsl(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    proxy: {
      "/api": "http://localhost:3001",
      "/socket.io": {
        target: "http://localhost:3001",
        ws: true,
      },
    },
  },
});
