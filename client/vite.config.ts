import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const server = process.env.OPENPULSE_SERVER ?? "http://localhost:3001";

// `--mode cloudflare` also builds the Worker in cloudflare.config.ts; every other mode is the
// plain client that the Bun server serves.
export default defineConfig(({ mode }) => ({
  plugins: [
    // The router plugin has to run before React's so it sees the route files first.
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      // Tests sit beside the routes they exercise and aren't routes themselves.
      routeFileIgnorePattern: "\\.test\\.",
    }),
    react(),
    tailwindcss(),
    mode === "cloudflare" && cloudflare(),
  ],
  resolve: { tsconfigPaths: true },
  build: {
    rolldownOptions: {
      output: {
        // Libraries change less often than the app, so they cache in chunks of their own.
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /node_modules[\\/](?:\.bun[\\/][^\\/]+[\\/]node_modules[\\/])?(?:react|react-dom|scheduler)[\\/]/,
            },
            { name: "ui-sdk", test: /@ui-sdk[\\/]/ },
          ],
        },
      },
    },
  },
  server: {
    proxy: {
      "/api": { target: server, ws: true },
    },
  },
}));
