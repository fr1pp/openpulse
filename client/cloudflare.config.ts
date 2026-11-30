import { bindings, defineConfig, exports } from "cf/config";

// openpulse.site: the built client as static assets, and the API as one Durable Object.
const name = "openpulse";

export default defineConfig({
  worker: {
    name,
    entrypoint: "../server/worker/index.ts",
    compatibilityDate: "2026-11-30",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*"],
    },
    env: {
      JWT_SECRET: bindings.secret(),
      WARD: bindings.durableObject({ worker: name, exportName: "Ward" }),
    },
    exports: { Ward: exports.durableObject({ storage: "sqlite" }) },
    domains: ["openpulse.site"],
    observability: { enabled: true },
  },
});
