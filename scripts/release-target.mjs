// Read the reviewed, literal cf/config declaration without executing project
// code. Conditional bindings could resolve differently in the upload process.
import ts from "typescript";
import { isDeepStrictEqual } from "node:util";
import { readFileSync, lstatSync } from "node:fs";

const operator = {
  version: 1,
  app: "showcase",
  repository: "https://github.com/loftwah/app-composer-showcase",
  accountId: "1003dc1d93af0ebea56b2f1252f89627",
  worker: "composer-showcase",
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
function requireTarget(valid, field) {
  if (!valid)
    throw Error(
      "Check the reviewed Linkarooie " +
        field +
        ". No target fallback is allowed.",
    );
}
const binding = Symbol("cf/config binding");
function staticConfig(source) {
  const file = ts.createSourceFile(
    "cloudflare.config.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const [imports, config] = file.statements;
  requireTarget(
    !file.parseDiagnostics.length &&
      file.statements.length === 2 &&
      ts.isImportDeclaration(imports) &&
      imports.getText().replace(/\s+/g, "") ===
        'import{bindings,defineConfig}from"cf/config";' &&
      ts.isExportAssignment(config) &&
      !config.isExportEquals &&
      ts.isCallExpression(config.expression) &&
      config.expression.expression.getText() === "defineConfig" &&
      config.expression.arguments.length === 1,
    "static cf/config declaration",
  );
  function literal(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const value = {};
      for (const property of node.properties) {
        requireTarget(
          ts.isPropertyAssignment(property) &&
            ts.isIdentifier(property.name) &&
            !(property.name.text in value),
          "literal binding keys",
        );
        value[property.name.text] = literal(property.initializer);
      }
      return value;
    }
    if (ts.isArrayLiteralExpression(node)) return node.elements.map(literal);
    if (ts.isStringLiteral(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    if (ts.isCallExpression(node)) {
      const name = node.expression.getText();
      requireTarget(
        /^bindings\.(text|worker|assets|d1)$/.test(name) &&
          node.arguments.length === (name === "bindings.assets" ? 0 : 1),
        "binding constructor",
      );
      return [binding, name, ...node.arguments.map(literal)];
    }
    throw Error("Use only literal values in cloudflare.config.ts.");
  }
  return literal(config.expression.arguments[0]);
}

const name = (value) =>
  typeof value === "string" && /^[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(value);
const origin = (value) =>
  typeof value === "string" &&
  value.length <= 261 &&
  /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
    value,
  ) &&
  new URL(value).origin === value;
const object = (value, keys) =>
  value &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  Object.keys(value).every((k) => keys.includes(k));
function ownerTarget(path) {
  const stat = lstatSync(path);
  requireTarget(stat.isFile() && stat.size <= 8192, "target file");
  const bytes = readFileSync(path);
  let target;
  try {
    target = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw Error("Supply a valid Linkarooie target JSON file.");
  }
  const checkKeys = (node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const keys = node.properties.map((property) => property.name?.text);
      requireTarget(keys.length === new Set(keys).size, "unique JSON fields");
    }
    ts.forEachChild(node, checkKeys);
  };
  checkKeys(ts.parseJsonText("target.json", bytes.toString("utf8")));
  requireTarget(
    object(target, Object.keys(operator)) &&
      target.version === 1 &&
      target.app === "showcase",
    "target version and fields",
  );
  requireTarget(
    typeof target.repository === "string" &&
      /^https:\/\/github\.com\/[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}$/.test(
        target.repository,
      ) &&
      !target.repository.endsWith(".git") &&
      !/^https:\/\/github\.com\/loftwah\/(?:app-composer|creator-hub)-(?:guestbook|showcase)$/i.test(
        target.repository,
      ),
    "repository",
  );
  requireTarget(
    typeof target.accountId === "string" &&
      /^[a-f0-9]{32}$/.test(target.accountId) &&
      !/^0+$/.test(target.accountId),
    "account",
  );
  const reserved = [
    "composer-showcase",
    "composer-guestbook",
    "creator-hub-showcase",
    "creator-hub-guestbook",
  ];
  requireTarget(
    name(target.worker) && !reserved.includes(target.worker),
    "Worker",
  );
  const db = target.database;
  requireTarget(
    object(db, ["name", "id"]) &&
      name(db.name) &&
      !reserved.includes(db.name) &&
      typeof db.id === "string" &&
      /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(db.id) &&
      ![
        "00000000-0000-0000-0000-000000000000",
        operator.database.id,
        "1b7862f8-35ca-46cc-a37d-e21142f81e21",
        "b31c7d10-0776-4c7f-98b0-609134fed6f8",
        "cd5cb61e-0d09-49b6-8929-b22847546001",
      ].includes(db.id),
    "app-owned D1 database",
  );
  const origins = [target.publicOrigin, target.composerOrigin];
  if ("provider" in target) {
    const provider = target.provider;
    requireTarget(
      object(provider, ["worker", "publicOrigin"]) &&
        name(provider.worker) &&
        provider.worker !== target.worker &&
        !reserved.includes(provider.worker),
      "Guestbook service",
    );
    origins.push(provider.publicOrigin);
  }
  requireTarget(
    origins.every(
      (value) =>
        origin(value) &&
        !/(?:^|\.)(?:loftwah\.com|workers\.dev|example\.(?:com|net|org)|invalid|localhost|local|example)$/.test(
          new URL(value).hostname,
        ),
    ) && new Set(origins).size === origins.length,
    "distinct HTTPS origins",
  );
  return { target, bytes };
}

export function releaseTarget({ args, remote, config, manifest, account }) {
  if (args.length)
    requireTarget(
      args.length === 2 &&
        ["--owner-target", "--check-owner-target"].includes(args[0]) &&
        typeof args[1] === "string" &&
        args[1] &&
        !args[1].startsWith("-"),
      "owner target arguments",
    );
  const { target, bytes } = args.length
    ? ownerTarget(args[1])
    : { target: operator };
  const {
    repository,
    worker,
    accountId,
    publicOrigin,
    composerOrigin,
    database,
    provider,
  } = target;
  const repo = repository.slice("https://github.com/".length);
  requireTarget(
    [
      repository,
      repository + ".git",
      "git@github.com:" + repo + ".git",
    ].includes(remote),
    "origin repository",
  );
  requireTarget(
    manifest.id === "showcase" &&
      manifest.repository === operator.repository &&
      manifest.contract === 1,
    "upstream manifest",
  );
  requireTarget(!account || account === accountId, "Cloudflare account");
  const text = (value) => [binding, "bindings.text", value];
  const env = {
    PUBLIC_ORIGIN: text(publicOrigin),
    PROFILE_ORIGIN: text(publicOrigin),
    COMPOSER_ISSUER: text(composerOrigin),
    OWNER_STUDIO_URL: text(
      composerOrigin +
        "/_emdash/admin/plugins/composer-miniapps/apps?app=showcase",
    ),
    ...(provider
      ? {
          PROVIDER_ORIGIN: text(provider.publicOrigin),
          PROVIDER_ID: text("guestbook"),
          PROVIDER_MOUNT: text("/guestbook"),
          ITEM_PROVIDER: [
            binding,
            "bindings.worker",
            { worker: provider.worker },
          ],
        }
      : {}),
    DB: [binding, "bindings.d1", database],
    ASSETS: [binding, "bindings.assets"],
  };
  const actual = staticConfig(config);
  requireTarget(
    isDeepStrictEqual(actual, {
      accountId,
      worker: {
        name: worker,
        compatibilityDate: "2026-10-13",
        compatibilityFlags: ["nodejs_compat"],
        entrypoint: "./src/worker.ts",
        workersDev: !args.length,
        previewUrls: false,
        observability: { enabled: true, headSamplingRate: 0.1 },
        assets: { runWorkerFirst: true },
        domains: [new URL(publicOrigin).hostname],
        env,
      },
    }),
    "Worker, domain and bindings",
  );
  return {
    target,
    bytes,
    repo,
    owner: !!args.length,
    checkOnly: args[0] === "--check-owner-target",
  };
}
