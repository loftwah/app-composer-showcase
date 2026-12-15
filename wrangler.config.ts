import { defineWranglerConfig } from "wrangler/experimental-config";
import manifest from "./app.manifest.json" with { type: "json" };

declare const process: { env: Record<string, string | undefined> };
export default defineWranglerConfig({
  assetsDirectory: "./public",
  define: {
    BUILD_SHA: JSON.stringify(process.env.SHOWCASE_BUILD_SHA || "local"),
    MANIFEST: JSON.stringify(manifest),
  },
});
