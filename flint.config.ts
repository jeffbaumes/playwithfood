import { bindings, defineConfig } from "@anbcodes/flint/config";

export default defineConfig({
  worker: {
    name: "playwithfood",
    entrypoint: "./src/worker.js",
    assets: {
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*", "/mcp", "/oauth/*", "/.well-known/*", "/sw.js"],
    },
    domains: ["food.io27.com"],
    env: {
      DB: bindings.d1({ name: "playwithfood" }),
      ASSETS: bindings.assets(),
    },
  },
});
