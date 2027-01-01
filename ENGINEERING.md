# Develop Linkarooie

Use Node 26.13.1, pnpm 12.31.0 and the committed lockfile (`pnpm install --frozen-lockfile`). TypeScript 6.0.3, cf 1.4.0, its Wrangler 4.177.0 bundler and Prettier 3.10.3 are pinned. No Bun or GitHub Actions are required.

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Check and emit readable browser/publisher assets, then run the app with its actual source identity and manifest. |
| `pnpm source:write` | Strictly check Worker and browser source; regenerate committed JavaScript and publisher declaration. |
| `pnpm check:types` | Check separate Worker and DOM environments and reject stale generated output. |
| `pnpm lint` | TypeScript unused-local/parameter checks; this scoped semantic lint is not an ESLint claim. |
| `pnpm format:check` / `pnpm format` | Check or format the explicit maintained-source/gate list in `scripts/format-source.mjs`. |
| `pnpm test` | Behavior, guarded edit/recovery, provider revocation and sharing regressions with fictional fixtures. |
| `pnpm build` | Type/parity gate and a production-mode cf build and deployment dry run with exact identity defines. |
| `pnpm check` | Types, generated parity, semantic lint, formatting and tests. |
| `pnpm run deploy` | Exact clean pushed main, full check/build, source recheck, upload and live source/sharing verification. |

`src/browser` owns collection search/group reconciliation, tag disclosure keyboard controls, owner login/settings, card edit/preview/reorder/recovery, achievements, tags, profile-settings review/apply and the opt-in usage toggles. The checked `achievement-date.mts`, `profile-settings-fields.mts` and `profile-tag-fields.mts` implementations generate both their readable `public/brand/*.mjs` runtime modules and declarations consumed by the Worker. A declaration cannot silently assert a different implementation. `src/publisher.mts` likewise emits its implementation and declaration together. The two-line `profile-share.js` compatibility entry only imports the maintained shared sharing controller.

The public profile loads `profile-share.js`. Its TypeScript source enables success events on profile controls before loading Composer’s local sharing module. A successful action forwards only the method to `linkarooie:share`. The Worker includes `usage-beacon.js` only when the owner enables usage counts. Set `PLAYWRIGHT_MODULE` to a local Playwright installation and run `node tests/profile-share.browser.mjs` to check both settings on the standalone and mounted profiles.

`scripts/source-map.json` explicitly maps every committed output. Checks compile in memory and never rewrite source. DOM-only declarations are not runtime assets and are discarded; shared data-helper/publisher declarations are committed and checked for drift. Edit typed source, run `pnpm source:write`, and commit reviewed source and output together.

The Worker program uses Workers globals and the browser program uses DOM globals, without combining their incompatible environments. Existing Worker SQL row/configuration `any` shapes remain a documented legacy boundary; this slice does not claim to validate every database result at runtime. New maintained browser/publisher modules use strict checking. The small pre-paint theme bootstrap remains a nonce-bearing server-rendered literal. DOM contracts are app-owned markup, with field helpers enforcing expected native control types. Response data enters through unknown/record checks before use; existing guarded revisions and conflict recovery remain in place. Shared launcher/sharing/performance code and the licensed web-vitals bundle retain their explicit upstream maintenance/provenance boundary. Each app commits and releases its own assets; no Composer runtime dependency or automatic update is added.

The deployment script captures the reviewed SHA/config/source before checking and building, then rechecks main/HEAD/origin-main, clean status, config and all tracked file bytes/types immediately before upload, including assume-unchanged/skip-worktree edits. It uses `cloudflare.config.ts` in production mode. The Wrangler bundler reads `wrangler.config.ts` for public assets, the captured SHA and the app manifest. Local browser and build evidence does not establish production, physical-device or platform-unfurl acceptance.

Linkarooie owns its D1 profile configuration, authored cards, independent card presentation, tags and achievements. It consumes Guestbook's contract-1 `/api/items` and `/api/items/:id` through its reviewed provider binding/origin. Guestbook owns contribution records, private media and approval/revocation: featuring a moment here never grants permission to upload, approve or retain a private source item. Each public request rechecks linked items; unavailable/private items stay hidden. No resource identifiers, binding targets, provider schemas or Composer source pins change in this source-maintenance slice.

`src/card-view.ts` owns the browser-safe linked-content and mounted-destination
view decisions shared by the Worker resolver/collection and reviewed consumers.
It accepts only an already validated current provider item. A reviewed consumer
may copy this MIT source at an exact application revision with its own isolated
transport; no app record, account, credential or remote dependency is copied.

Profile-card adoption is authored in `src/share-card.ts`; `src/browser/share-card-studio.ts` extends the existing owner mutation lock and draft protection. Shared bounded raster inspection and complete PNG validation are authored in `src/browser/share-image.mts`, generating the browser/Worker/Node-readable module and declaration. Source emission processes these shared declarations before Worker checking. `scripts/prepare-share-card.mjs` stages only inspected encoded output for the existing committed-assets release route; it has no deployment or owner activation authority. The public fictional example is authored in `src/launch-kit-example.ts` with reproducible recipe and exact image facts in `docs/examples/`.

## Standalone release timing

`pnpm check:types` checks the release clock against Node types in
`tsconfig.delivery.json`. It emits no files. The fake-clock tests cover
reporting failures, including a missing issue for a comment-only reporter.
A failed alert stays queued until the reporter can deliver it.

For the maintained operator site, use `pnpm run deploy` on clean, reviewed, pushed main. The standalone Worker
runs all of `pnpm check`, then the same Worker dry run as `pnpm build`.
The release avoids repeating the type and generated-file checks. On f1c5aae the
full check took 9.185 seconds, build took 1.626 seconds and a separate repeat of
the type check took 0.876 seconds. These baseline measurements exclude upload.
The mounted app has its own release path.

One monotonic clock covers qualification, Worker packaging, source recheck,
forward migrations, upload, exact public revision and the sharing card. The private
`.release/timing/receipt-<runId>.json` records each stage and the slowest stage.
Set SHOWCASE_FIRST_EDIT_AT to the UTC time of the first edit. Routine releases must finish in under 120 seconds. A slow
verified deployment keeps serving and the receipt records the missed target.
A missing or mismatched revision cannot pass.

Use a repository-only Issues writer in `SHOWCASE_ISSUES_TOKEN` for comments on [#50](https://github.com/loftwah/app-composer-showcase/issues/50). The reporter checks the run ID before retrying and leaves failed alerts pending. It cannot open an issue or use the release login. Pending alerts stay
under `.release/timing/` and retry at the next release. Run
`pnpm release:watchdog` after a hard interruption to inspect receipts and
retry pending writes. A stale receipt with no final evidence remains unfinished.
The command installs no scheduler and performs no deployments.

The local copy of [the portfolio timing contract](https://github.com/loftwah/app-composer/issues/624)
follows Carry / forward’s in-progress reporting. Run
`node --test tests/release-timing.test.mjs` for the fake-clock and failure cases.


## Local database and release

Run `pnpm db:local` to apply the four forward SQL files under `migrations/` to local simulation. This script always passes `--local`. cf selects D1 by database ID and otherwise defaults to remote. Forks must replace the ID in both the script and `cloudflare.config.ts` before use. Existing Wrangler local data stays under `.wrangler/`. The new local state starts separately under `.cloudflare/state/`. Never copy production records to a fixture.

Run `pnpm generate-types` to check both configs and local generated declarations. Only `pnpm run deploy` runs the guarded release. Both release paths apply forward migrations by D1 ID after the dry run, then check source again before upload. A failed migration stops upload. Neither path sets secrets. Roll back code by reverting the change on main and releasing that revision. Keep the schema and creator data intact.

## Release an owned copy

The owner or authorised agent checks the chosen account, repository, Worker, HTTPS domain, dedicated D1 and Composer editor first. Keep the upstream repository in `app.manifest.json` for attribution. Record the upstream commit separately from your new main commit and the Worker version. Save a separate JSON record outside the checkout. Use actual reviewed values in place of this fictional example.

```json
{
  "version": 1,
  "app": "showcase",
  "repository": "https://github.com/fictional/river",
  "accountId": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "worker": "river-profile",
  "publicOrigin": "https://profile.river.test",
  "composerOrigin": "https://admin.river.test",
  "database": { "name": "river-profile-db", "id": "a472435a-2cc0-4aae-a334-cddba03451cb" },
  "provider": { "worker": "river-book", "publicOrigin": "https://book.river.test" }
}
```

1. Set the matching literal values in `cloudflare.config.ts`. Use the public hostname for the single domain, the same HTTPS origin for `PUBLIC_ORIGIN` and `PROFILE_ORIGIN`, and the Composer origin for `COMPOSER_ISSUER` and the existing editor path in `OWNER_STUDIO_URL`. Set `workersDev` and `previewUrls` to false. Bind `DB` by name and ID. For a paired release, match the Guestbook Worker in `ITEM_PROVIDER` and its origin in `PROVIDER_ORIGIN`. For links alone omit `provider`, `ITEM_PROVIDER` and all three `PROVIDER_*` bindings.
2. Review and push main to the chosen GitHub origin. Run `pnpm run deploy --check-owner-target /path/to/file.json` from the clean checkout. This compares the record to the local origin, origin/main, manifest and configuration without contacting a provider. It cannot confirm ownership, live permissions or installed credentials.
3. With the account, app-owned storage and existing credential connection confirmed, run `pnpm run deploy --owner-target /path/to/file.json` for the authorised release. It verifies the owned build and sharing image. Check the actual visitor page and editor connection. Private timing receipts stay in `.release/owner-timing/`. This flow does not create GitHub issues or provision missing bindings.

If the target changes, review it again. Do not reuse the operator’s settings or switch off the guard. Keep the database intact if a release stops.

## Check a profile edit

Run `node --experimental-strip-types --test tests/profile.test.mjs tests/sharing-release.test.mjs tests/scoped-sources.test.mjs` to check a link edit, a sharing card or a featured Guestbook photo with fictional data. The checks cover stale edits, mismatched titles and removal of a photo when its source stops sharing it. Keep the full release checks before publishing.
