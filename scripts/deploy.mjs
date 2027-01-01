import {
  COMPOSER_LIMIT_MS,
  timingReporter,
  createReleaseRun,
} from "./lib/release-timing.mjs";
import { releaseTarget } from "./release-target.mjs";
import { verifySharing } from "./verify-sharing.mjs";
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
const issueToken = process.env.SHOWCASE_ISSUES_TOKEN;
delete process.env.SHOWCASE_ISSUES_TOKEN;
const git = (args) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (git(["status", "--porcelain"]))
  throw new Error("Commit reviewed source before release");
if (
  git(["branch", "--show-current"]) !== "main" ||
  git(["rev-parse", "HEAD"]) !== git(["rev-parse", "origin/main"])
)
  throw new Error("Production requires exact reviewed pushed main");
// Bind verification and upload to this candidate, never a newly read post-build SHA.
const sha = git(["rev-parse", "HEAD"]);
const root = realpathSync(".");
const remote = git(["remote", "get-url", "origin"]);
const targetConfig = readFileSync("cloudflare.config.ts");
const objectFormat = git(["rev-parse", "--show-object-format"]);
const files = git(["ls-tree", "-r", "-z", sha])
  .split("\0")
  .filter(Boolean)
  .map((entry) => {
    const match = /^(100644|100755) blob ([a-f0-9]+)\t([\s\S]+)$/.exec(entry);
    if (!match)
      throw new Error("Release source must contain regular tracked files");
    return { mode: match[1], hash: match[2], path: resolve(root, match[3]) };
  });
// Compare actual bytes with the captured Git tree, including assume-unchanged and
// skip-worktree files that status alone can miss. Config is also pinned explicitly.
const unchanged = () => {
  try {
    if (
      git(["status", "--porcelain"]) ||
      git(["branch", "--show-current"]) !== "main" ||
      git(["rev-parse", "HEAD"]) !== sha ||
      git(["rev-parse", "refs/remotes/origin/main"]) !== sha ||
      git(["remote", "get-url", "origin"]) !== remote ||
      !readFileSync("cloudflare.config.ts").equals(targetConfig)
    )
      throw new Error("Source or target identity changed");
    const migrations = readdirSync("migrations").map((name) =>
      resolve("migrations", name),
    );
    if (
      !migrations.length ||
      migrations.some(
        (path) =>
          !path.endsWith(".sql") || !files.some((file) => file.path === path),
      )
    )
      throw Error("Use only tracked forward migrations.");
    for (const file of files) {
      const stat = lstatSync(file.path);
      if (
        !stat.isFile() ||
        realpathSync(file.path) !== file.path ||
        Boolean(stat.mode & 0o111) !== (file.mode === "100755")
      )
        throw new Error("Tracked file type changed");
      const bytes = readFileSync(file.path);
      const hash = createHash(objectFormat)
        .update(`blob ${bytes.length}\0`)
        .update(bytes)
        .digest("hex");
      if (hash !== file.hash) throw new Error("Tracked source bytes changed");
    }
  } catch (cause) {
    throw new Error(
      "The reviewed workspace changed during release verification.",
      { cause },
    );
  }
};
unchanged();
const args = process.argv.slice(2);
const {
  target: destination,
  bytes: approvedTarget,
  repo,
  owner,
  checkOnly,
} = releaseTarget({
  args,
  remote,
  config: targetConfig.toString("utf8"),
  manifest: JSON.parse(readFileSync("app.manifest.json", "utf8")),
  account: process.env.CLOUDFLARE_ACCOUNT_ID,
});
const target = destination.publicOrigin;

function preflight() {
  unchanged();
  if (owner && !readFileSync(args[1]).equals(approvedTarget))
    throw Error("Owner target changed during release.");
}
if (checkOnly) {
  preflight();
  console.log(
    JSON.stringify({
      status: "owner-target-checked",
      app: "showcase",
      repo,
      revision: sha,
      worker: destination.worker,
      origin: target,
      provider: !!destination.provider,
      remoteChecked: false,
      deployed: false,
    }),
  );
  process.exit(0);
}
// Leave the event loop free to report overdue checks or uploads without
// killing an in-flight deployment or changing its arguments.
function pnpm(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("pnpm", args, {
      stdio: "inherit",
      env: {
        ...process.env,
        CLOUDFLARE_ACCOUNT_ID: destination.accountId,
        SHOWCASE_BUILD_SHA: sha,
      },
    });
    child.once("error", reject);
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else
        reject(
          new Error("pnpm " + args[0] + " failed (" + (signal ?? code) + ")"),
        );
    });
  });
}
const release = createReleaseRun({
  repo,
  project: destination.worker,
  sha,
  releasePath: "scripts/deploy.mjs",
  kind: "worker-production",
  receiptDir: owner ? ".release/owner-timing" : ".release/timing",
  targetMs: COMPOSER_LIMIT_MS,
  limitMs: COMPOSER_LIMIT_MS,
  firstEditAt: process.env.SHOWCASE_FIRST_EDIT_AT,
  github: owner ? null : timingReporter({ repo, token: issueToken }),
});
const timer = setInterval(() => {
  void release
    .checkThreshold()
    .catch(() => console.error("Could not persist the delivery timing alert."));
}, 1000);
timer.unref();
try {
  const pending = await release.flushPending();
  if (pending.remaining)
    console.error(
      "Delivery SLA alert pending. Redacted events will retry on the next run.",
    );
  await release.stage("required checks", () => pnpm(["check"]));
  // check already ran check:types. Retain the same Worker dry run as pnpm build.
  await release.stage("Worker dry run", () => pnpm(["build:worker"]));
  await release.stage("reviewed source preflight", preflight);
  await release.stage("forward D1 migrations", () =>
    pnpm([
      "exec",
      "cf",
      "d1",
      "migrations",
      "apply",
      destination.database.id,
      "--dir",
      "migrations",
      "--mode",
      "production",
    ]),
  );
  await release.stage("source after migration", preflight);
  await release.stage("Worker upload", () =>
    pnpm(["exec", "cf", "deploy", "--no-provision", "--mode", "production"]),
  );
  let verified = false;
  await release.stage("exact live identity", async () => {
    for (let attempt = 0; attempt < 12; attempt++) {
      try {
        const response = await fetch(target + "/build.json", {
          redirect: "error",
          cache: "no-store",
          headers: { "User-Agent": "Mozilla/5.0 (AppComposer verification)" },
          signal: AbortSignal.timeout(10000),
        });
        const identity = response.ok ? await response.json() : null;
        if (identity?.app === "showcase" && identity.revision === sha) {
          verified = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
  });
  if (!verified) throw new Error("Live source identity did not converge");
  // Assets can briefly 404 while a new deployment propagates to the edge. Retry the
  // sharing probe so a slow asset upload cannot look like a broken social card.
  let sharingVerified = false;
  await release.stage("live sharing card", async () => {
    for (let attempt = 0; attempt < 8; attempt++) {
      try {
        await verifySharing(target);
        sharingVerified = true;
        break;
      } catch (error) {
        if (attempt === 7) throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 2500));
    }
  });
  if (!sharingVerified) throw new Error("Live sharing card did not converge");
  console.log("Verified live showcase " + sha);

  const receipt = await release.finish({
    status: "passed",
    target,
    liveRevision: sha,
  });
  console.log(
    JSON.stringify({
      runId: receipt.runId,
      totalMs: receipt.totalMs,
      stages: receipt.stages,
      status: receipt.status,
      firstEditStatus: receipt.notes.firstEditStatus,
      alert: receipt.alert.state,
    }),
  );
} catch (error) {
  await release.fail(error, { target });
  throw error;
} finally {
  clearInterval(timer);
}
