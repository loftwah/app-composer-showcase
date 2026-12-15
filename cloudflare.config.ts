import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  accountId: "1003dc1d93af0ebea56b2f1252f89627",
  worker: {
    name: "composer-showcase",
    compatibilityDate: "2026-10-13",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/worker.ts",
    workersDev: true,
    previewUrls: false,
    observability: {
      enabled: true,
      headSamplingRate: 0.1,
    },
    assets: {
      runWorkerFirst: true,
    },
    domains: ["showcase.loftwah.com"],
    env: {
      PUBLIC_ORIGIN: bindings.text("https://showcase.loftwah.com"),
      COMPOSER_ISSUER: bindings.text("https://composer.loftwah.com"),
      PROFILE_ORIGIN: bindings.text("https://showcase.loftwah.com"),
      PROVIDER_ORIGIN: bindings.text("https://guestbook.loftwah.com"),
      PROVIDER_ID: bindings.text("guestbook"),
      PROVIDER_MOUNT: bindings.text("/guestbook"),
      OWNER_STUDIO_URL: bindings.text(
        "https://composer.loftwah.com/_emdash/admin/plugins/composer-miniapps/apps?app=showcase",
      ),
      // cf d1 migrations uses --dir migrations with the database ID.
      DB: bindings.d1({
        name: "composer-showcase",
        id: "c366203f-d880-4afc-a78e-d3e607146469",
      }),
      ITEM_PROVIDER: bindings.worker({
        worker: "composer-guestbook",
      }),
      ASSETS: bindings.assets(),
    },
  },
});
