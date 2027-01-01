// MIT. Deliberate formatting scope: checked browser/publisher source and local gates.
import { check, format, resolveConfig } from "prettier";
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const files = [
  "src/publisher.mts",
  "src/share-card.ts",
  "src/member-profiles.ts",
  "src/profile-identity.ts",
  "src/collection-restore.ts",
  "src/owner-restore.ts",
  "tests/collection-restore.test.mjs",
  "tests/collection-restore.browser.mjs",
  "tests/profile-share.browser.mjs",
  "tests/restore-fixture.mjs",
  "tests/member-profiles.test.mjs",
  "src/launch-kit-example.ts",
  "tests/share-card.test.mjs",
  "tests/share-card-prepare.test.mjs",
  "src/share-card-view.ts",
  "scripts/prepare-share-card.mjs",
  "src/card-view.ts",
  "tests/card-view.test.mjs",
  "src/item-provider.ts",
  "src/resource-collection.ts",
  "tests/scoped-sources.test.mjs",
  ...readdirSync(resolve(root, "src/browser"), { recursive: true })
    .filter((file) => /\.(ts|mts)$/.test(file))
    .map((file) => "src/browser/" + file),
  "scripts/deploy.mjs",
  "scripts/release-target.mjs",
  "scripts/run-worker.mjs",
  "tests/deploy-source.test.mjs",
  "scripts/build-source.mjs",
  "scripts/format-source.mjs",
  "scripts/source-map.json",
  "tsconfig.json",
  "tsconfig.publisher.json",
  "tsconfig.browser.json",
  "tsconfig.delivery.json",
  "cloudflare.config.ts",
  "wrangler.config.ts",
  "package.json",
];
let failed = false;
for (const file of files) {
  const path = resolve(root, file),
    source = readFileSync(path, "utf8"),
    options = { ...(await resolveConfig(path)), filepath: path };
  if (process.argv[2] === "--write")
    writeFileSync(path, await format(source, options));
  else if (!(await check(source, options))) {
    console.error("Format: " + file);
    failed = true;
  }
}
if (failed) process.exitCode = 1;
