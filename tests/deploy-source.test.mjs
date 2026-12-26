import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { releaseTarget } from "../scripts/release-target.mjs";
const standard = {
  version: 1,
  app: "showcase",
  repository: "https://github.com/loftwah/app-composer-showcase",
  worker: "composer-showcase",
  accountId: "1003dc1d93af0ebea56b2f1252f89627",
  publicOrigin: "https://showcase.loftwah.com",
  composerOrigin: "https://composer.loftwah.com",
  database: {
    name: "composer-showcase",
    id: "c366203f-d880-4afc-a78e-d3e607146469",
  },
  provider: {
    worker: "composer-guestbook",
    publicOrigin: "https://guestbook.loftwah.com",
  },
};
const owned = {
  version: 1,
  app: "showcase",
  repository: "https://github.com/fictional/river",
  worker: "river-profile",
  accountId: "a".repeat(32),
  publicOrigin: "https://profile.river.test",
  composerOrigin: "https://admin.river.test",
  database: {
    name: "river-profile-db",
    id: "a472435a-2cc0-4aae-a334-cddba03451cb",
  },
  provider: { worker: "river-book", publicOrigin: "https://book.river.test" },
};
function declaration(t) {
  return `import { bindings, defineConfig } from "cf/config";
 export default defineConfig({
 accountId:"${t.accountId}", worker:{ name:"${t.worker}", compatibilityDate:"2026-10-13", compatibilityFlags:["nodejs_compat"],entrypoint:"./src/worker.ts",workersDev:${t === standard},previewUrls:false,observability:{enabled:true,headSamplingRate:0.1},assets:{runWorkerFirst:true},domains:["${new URL(t.publicOrigin).hostname}"],env:{
 PUBLIC_ORIGIN:bindings.text("${t.publicOrigin}"), PROFILE_ORIGIN:bindings.text("${t.publicOrigin}"),
 COMPOSER_ISSUER:bindings.text("${t.composerOrigin}"),OWNER_STUDIO_URL:bindings.text("${t.composerOrigin}/_emdash/admin/plugins/composer-miniapps/apps?app=showcase"),
 ${t.provider ? `PROVIDER_ORIGIN:bindings.text("${t.provider.publicOrigin}"),PROVIDER_ID:bindings.text("guestbook"),PROVIDER_MOUNT:bindings.text("/guestbook"),ITEM_PROVIDER:bindings.worker({worker:"${t.provider.worker}"}),` : ""}
 DB:bindings.d1({name:"${t.database.name}",id:"${t.database.id}"}),ASSETS:bindings.assets()
 }}});
 `;
}
function releaseFixture(action, initialAction = "", target = standard) {
  const root = mkdtempSync(join(tmpdir(), "showcase-release-source-"));
  const workspace = join(root, "workspace");
  const bin = join(root, "bin");
  const marker = join(root, "uploaded.json");
  mkdirSync(workspace);
  mkdirSync(bin);
  const git = (args) =>
    execFileSync("git", args, {
      cwd: workspace,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  try {
    const file = join(root, "target.json");
    writeFileSync(file, JSON.stringify(target));
    symlinkSync(
      new URL("../node_modules", import.meta.url),
      join(root, "node_modules"),
      "dir",
    );
    mkdirSync(join(workspace, "migrations"));
    writeFileSync(join(workspace, "migrations/0001.sql"), "SELECT 1;");
    copyFileSync(
      new URL("../scripts/release-target.mjs", import.meta.url),
      join(workspace, "release-target.mjs"),
    );
    copyFileSync(
      new URL("../scripts/deploy.mjs", import.meta.url),
      join(workspace, "deploy.mjs"),
    );
    writeFileSync(
      join(workspace, "verify-sharing.mjs"),
      `import {execFileSync} from "node:child_process";
       globalThis.fetch=async(url,opts)=>{
         console.log("identity",url,opts.redirect);
         return Response.json({app:"showcase",revision:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim()});
       };
       export async function verifySharing(url){console.log("sharing",url)}`,
    );
    writeFileSync(
      join(workspace, "app.manifest.json"),
      JSON.stringify({
        id: "showcase",
        contract: 1,
        repository: standard.repository,
      }),
    );
    writeFileSync(join(workspace, "package.json"), '{"type":"module"}');
    writeFileSync(join(workspace, ".gitignore"), "dist/\n.release/\n");
    mkdirSync(join(workspace, "lib"));
    copyFileSync(
      new URL("../scripts/lib/release-timing.mjs", import.meta.url),
      join(workspace, "lib", "release-timing.mjs"),
    );
    writeFileSync(join(workspace, "cloudflare.config.ts"), declaration(target));
    writeFileSync(
      join(workspace, "worker.ts"),
      "// Fictional release fixture only.\n",
    );
    mkdirSync(join(workspace, "public"));
    writeFileSync(
      join(workspace, "public/example.json"),
      '{"name":"Fictional Mira"}',
    );
    git(["init", "-b", "main"]);
    git(["config", "user.name", "Fictional fixture"]);
    git(["config", "user.email", "fixture@example.test"]);
    git(["remote", "add", "origin", target.repository + ".git"]);
    git(["add", "."]);
    git(["commit", "-m", "Fictional fixture base"]);
    const base = git(["rev-parse", "HEAD"]);
    git(["commit", "--allow-empty", "-m", "Fictional reviewed candidate"]);
    const sha = git(["rev-parse", "HEAD"]);
    git(["update-ref", "refs/remotes/origin/main", sha]);
    // Run the actual deploy script and Git; only check/build/provider IO is replaced.
    writeFileSync(
      join(bin, "pnpm"),
      `#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
import {appendFileSync,writeFileSync} from 'node:fs';
const git=args=>execFileSync('git',args,{stdio:'ignore'});
const action=process.env.RELEASE_FIXTURE_ACTION;
if(process.argv[2]==='check') { console.log('fixture:check'); process.exit(0); }
if(process.argv[2]==='build:worker') {
  console.log('fixture:build');
  if(action==='owner-drift') appendFileSync(process.env.TARGET_FILE,' ');
  if(action==='source') appendFileSync('worker.ts','// Changed during build.\\n');
  if(action==='hidden-target') { git(['update-index','--assume-unchanged','cloudflare.config.ts']); appendFileSync('cloudflare.config.ts',' '); }
  if(action==='hidden-asset') { git(['update-index','--assume-unchanged','public/example.json']); appendFileSync('public/example.json',' '); }
  if(action==='skip-asset') { git(['update-index','--skip-worktree','public/example.json']); appendFileSync('public/example.json',' '); }
  if(action==='head') git(['reset','--hard',process.env.RELEASE_FIXTURE_BASE]);
  if(action==='origin') git(['update-ref','refs/remotes/origin/main',process.env.RELEASE_FIXTURE_BASE]);
  if(action==='branch') git(['switch','-c','other']);
  if(action==='advance') { git(['commit','--allow-empty','-m','Unreviewed movement']); const sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(); git(['update-ref','refs/remotes/origin/main',sha]); }
  process.exit(0);
}
if(process.argv[4]==='d1'){
 console.log('migrate', ...process.argv.slice(4));
 if(action==='migration-fail')process.exit(13);
 if(action==='migration-drift')appendFileSync('worker.ts',' ');
 process.exit(0);
}
writeFileSync(process.env.RELEASE_FIXTURE_MARKER,JSON.stringify([...process.argv.slice(2),process.env.SHOWCASE_BUILD_SHA]));
if(action==='success')process.exit(0);
console.error('FICTIONAL_UPLOAD_BOUNDARY');
process.exit(19);
`,
      { mode: 0o755 },
    );
    if (initialAction) {
      git(["update-index", "--assume-unchanged", initialAction]);
      writeFileSync(
        join(workspace, initialAction),
        "// Initially hidden edit.\n",
      );
    }
    const result = spawnSync(
      process.execPath,
      [
        "deploy.mjs",
        ...(target === standard
          ? []
          : [
              action === "check-only"
                ? "--check-owner-target"
                : "--owner-target",
              file,
            ]),
      ],
      {
        cwd: workspace,
        env: {
          PATH: bin + ":" + process.env.PATH,
          HOME: root,
          TARGET_FILE: file,
          RELEASE_FIXTURE_ACTION: action,
          RELEASE_FIXTURE_BASE: base,
          RELEASE_FIXTURE_MARKER: marker,
        },
        encoding: "utf8",
        timeout: 20000,
      },
    );
    return {
      ...result,
      sha,
      exitCode: result.status,
      receipts: existsSync(join(workspace, ".release")),
      uploaded: existsSync(marker)
        ? JSON.parse(readFileSync(marker, "utf8"))
        : null,
      status: git(["status", "--porcelain"]),
    };
  } finally {
    rmSync(root, { recursive: true });
  }
}

for (const action of [
  "source",
  "hidden-target",
  "hidden-asset",
  "skip-asset",
  "head",
  "origin",
  "branch",
  "advance",
]) {
  test(`release refuses ${action} movement during build before provider upload`, () => {
    const result = releaseFixture(action);
    assert.match(result.stdout, /fixture:check\nfixture:build/);
    assert.equal(result.uploaded, null, result.stderr);
    assert.match(result.stderr, /reviewed workspace changed/i);
    if (action.startsWith("hidden-") || action === "skip-asset")
      assert.equal(result.status, "");
  });
}

test("release refuses initially hidden source before verification or provider upload", () => {
  const result = releaseFixture("", "worker.ts");
  assert.equal(result.status, "");
  assert.equal(result.stdout, "");
  assert.equal(result.uploaded, null, result.stderr);
  assert.match(result.stderr, /reviewed workspace changed/i);
});

test("unchanged reviewed source reaches only the fictional upload boundary with its original SHA and config", () => {
  const result = releaseFixture("");
  assert.match(result.stdout, /fixture:check\nfixture:build/);
  assert.match(result.stderr, /FICTIONAL_UPLOAD_BOUNDARY/);
  assert.deepEqual(result.uploaded, [
    "exec",
    "cf",
    "deploy",
    "--no-provision",
    "--mode",
    "production",
    result.sha,
  ]);
});

test("owner target check runs locally without release commands or receipts", () => {
  const result = releaseFixture("check-only", "", owned);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.equal(result.receipts, false);
  const verdict = JSON.parse(result.stdout);
  assert.equal(verdict.status, "owner-target-checked");
  assert.equal(verdict.origin, owned.publicOrigin);
  assert.equal(verdict.revision, result.sha);
  assert.equal(verdict.remoteChecked, false);
});
for (const target of [standard, owned]) {
  test(
    target.worker +
      " migrates the reviewed D1 then verifies its own origin and sharing",
    () => {
      const result = releaseFixture("success", "", target);
      assert.equal(result.exitCode, 0, result.stderr);
      assert(
        result.stdout.includes(
          "migrate d1 migrations apply " +
            target.database.id +
            " --dir migrations --mode production",
        ),
      );
      assert(
        result.stdout.includes(
          "identity " + target.publicOrigin + "/build.json error",
        ),
      );
      assert(result.stdout.includes("sharing " + target.publicOrigin));
      assert.equal(result.uploaded.at(-1), result.sha);
    },
  );
  for (const failure of ["migration-fail", "migration-drift"]) {
    test(target.worker + " stops before upload on " + failure, () => {
      const result = releaseFixture(failure, "", target);
      assert.notEqual(result.exitCode, 0);
      assert.match(result.stdout, /migrate d1 migrations apply/);
      assert.equal(result.uploaded, null);
    });
  }
}

test("owner record changes stop before migration", () => {
  const result = releaseFixture("owner-drift", "", owned);
  assert.match(result.stderr, /Owner target changed/);
  assert.doesNotMatch(result.stdout, /migrate/);
  assert.equal(result.uploaded, null);
});

test("only exact, distinct destinations can pass the local release guard", () => {
  const root = mkdtempSync(join(tmpdir(), "showcase-owner-"));
  try {
    const file = join(root, "target.json");
    const args = ["--owner-target", file];
    const input = {
      args,
      remote: owned.repository,
      manifest: {
        id: "showcase",
        contract: 1,
        repository: standard.repository,
      },
      config: declaration(owned),
    };
    const review = (record, changes = {}) => {
      writeFileSync(file, JSON.stringify(record));
      return releaseTarget({ ...input, ...changes });
    };
    writeFileSync(
      file,
      JSON.stringify(owned).replace('{"version":', '{"version":5,"version":'),
    );
    assert.throws(() => releaseTarget(input), /unique JSON fields/);
    const { provider, ...links } = owned;
    assert.equal(
      review(links, { config: declaration(links) }).target.worker,
      links.worker,
    );
    assert.throws(() => review(links));
    for (const change of [
      { account: "b".repeat(32) },
      { remote: standard.repository },
      { args: [] },
      { args: [...args, "extra"] },
      { args: ["--bad-option", file] },
      { remote: owned.repository + "-elsewhere" },
    ])
      assert.throws(() => review(owned, change));
    for (const [from, to] of [
      [owned.worker, "river-copy"],
      [owned.database.id, standard.database.id],
      [owned.accountId, standard.accountId],
      [owned.provider.worker, "other-service"],
      [owned.provider.publicOrigin, standard.provider.publicOrigin],
      ["PROFILE_ORIGIN", "PROFILE_ALIAS"],
      ["runWorkerFirst:true", "runWorkerFirst:false"],
      ["bindings.assets()", '["bindings.assets"]'],
      ["workersDev:false", "workersDev:true"],
      ["bindings.text", "process.env.TEST || bindings.text"],
    ])
      assert.throws(
        () => review(owned, { config: input.config.replace(from, to) }),
        from,
      );
    for (const patch of [
      { worker: standard.worker },
      { worker: "" },
      { accountId: "invalid" },
      { database: standard.database },
      { repository: standard.repository },
      { publicOrigin: "https://someone.invalid" },
      { publicOrigin: "https://user:pass@river.test" },
      { publicOrigin: "https://river.test/path" },
      { publicOrigin: standard.publicOrigin },
      { publicOrigin: owned.provider.publicOrigin },
      { provider: { ...provider, worker: owned.worker } },
      { extra: "unreviewed" },
      { version: 2 },
      { app: "guestbook" },
    ]) {
      const candidate = { ...owned, ...patch };
      assert.throws(() =>
        review(candidate, {
          remote: candidate.repository,
          config: declaration(candidate),
        }),
      );
    }
  } finally {
    rmSync(root, { recursive: true });
  }
});
