import { defineConfig, bindings } from "cf/config";

export default defineConfig({
  worker: {
    name: "playwithfood",
    compatibilityDate: "2026-11-01",
    entrypoint: "./src/worker.js",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*", "/mcp", "/oauth/*", "/.well-known/*", "/sw.js"],
    },
    domains: ["food.io27.com"],
    observability: { enabled: true },
    env: {
      DB: bindings.d1({ id: "e8d8de98-90ec-4fec-b73b-eac28cbd9a81", name: "playwithfood" }),
      ASSETS: bindings.assets(),
    },
  },
});
