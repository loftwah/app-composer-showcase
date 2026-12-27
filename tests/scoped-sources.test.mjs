import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import worker from "../src/worker.ts";

const origin = "https://collection.example.test",
  providerOrigin = "https://guestbook.example.test";
const source = (resource) => ({
  kind: "guestbook.resource",
  version: 1,
  resource,
  configuration: 1,
});
const a = source("00000000-0000-4000-8000-000000000001"),
  b = source("00000000-0000-4000-8000-000000000002");
function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec("PRAGMA foreign_keys=ON");
  sqlite.exec(
    readFileSync(new URL("../migrations/0001.sql", import.meta.url), "utf8"),
  );
  sqlite.exec(
    readFileSync(
      new URL("../migrations/0002_scoped_sources.sql", import.meta.url),
      "utf8",
    ),
  );
  const faults = { lostInsert: false, failedReconciliation: false };
  const statement = (sql, params = []) => ({
    bind(...values) {
      return statement(sql, values);
    },
    async first() {
      const result = sqlite.prepare(sql).get(...params) ?? null;
      if (faults.lostInsert && sql.startsWith("INSERT INTO cards")) {
        faults.lostInsert = false;
        faults.insertLost = true;
        throw Error("Committed INSERT acknowledgement lost");
      }
      if (
        faults.failedReconciliation &&
        faults.insertLost &&
        sql.startsWith("SELECT id,status FROM cards")
      )
        throw Error("Reconciliation unavailable");
      return result;
    },
    async all() {
      return { results: sqlite.prepare(sql).all(...params) };
    },
    async run() {
      const result = sqlite.prepare(sql).run(...params);
      return { success: true, meta: { changes: Number(result.changes) } };
    },
  });
  const DB = {
    prepare: statement,
    async batch(list) {
      sqlite.exec("BEGIN");
      try {
        const results = [];
        for (const item of list) results.push(await item.run());
        sqlite.exec("COMMIT");
        return results;
      } catch (cause) {
        sqlite.exec("ROLLBACK");
        throw cause;
      }
    },
  };
  const calls = [];
  const state = {
    eligible: true,
    mutate: (value) => value,
    redirect: false,
    fail: false,
  };
  const item = (scope, id = "same-item") => ({
    contract: 1,
    provider: "guestbook",
    ...(scope ? { resource: scope.resource } : {}),
    id,
    title:
      scope?.resource === a.resource ? "Fictional Trail" : "Fictional Launch",
    description: "A fictional approved contribution",
    visibility: state.eligible ? "public" : "private",
    url:
      providerOrigin +
      (scope ? `/r/${scope.resource}/c/${scope.configuration}` : "") +
      "/item/" +
      id,
    image:
      providerOrigin + (scope ? `/r/${scope.resource}` : "") + "/media/" + id,
  });
  const env = {
    DB,
    OWNER_API_TOKEN: "fictional-owner",
    PUBLIC_ORIGIN: origin,
    PROVIDER_ORIGIN: providerOrigin,
    PROVIDER_ID: "guestbook",
    PROVIDER_MOUNT: "/guestbook",
    ITEM_PROVIDER: {
      async fetch(request) {
        calls.push(request);
        if (state.fail) throw Error("Fictional provider unavailable");
        if (state.redirect)
          return new Response(null, {
            status: 302,
            headers: { Location: "https://unapproved.example.test/" },
          });
        const url = new URL(request.url);
        const match = url.pathname.match(
          /^\/r\/([^/]+)\/c\/(\d+)\/(api\/items)(?:\/([^/]+))?$/,
        );
        let scope, id;
        if (match) {
          scope = { ...a, resource: match[1], configuration: Number(match[2]) };
          id = match[4];
          if (
            ![a.resource, b.resource].includes(scope.resource) ||
            scope.configuration !== 1
          )
            return new Response(null, { status: 404 });
        } else if (url.pathname === "/api/items") {
        } else if (url.pathname.startsWith("/api/items/"))
          id = url.pathname.slice("/api/items/".length);
        else return new Response(null, { status: 404 });
        const value = id
          ? item(scope, id)
          : {
              contract: 1,
              provider: "guestbook",
              ...(scope ? { resource: scope.resource } : {}),
              items: [item(scope)],
            };
        return Response.json(state.mutate(value));
      },
    },
  };
  globalThis.BUILD_SHA = "f".repeat(40);
  globalThis.MANIFEST = { contract: 1, id: "showcase" };
  const request = (path, body, auth = true, writeOrigin = origin, proof = {}) =>
    worker.fetch(
      new Request(origin + path, {
        method: body === undefined ? "GET" : "POST",
        headers: {
          ...(auth ? { Authorization: "Bearer fictional-owner" } : {}),
          Origin: writeOrigin,
          "Content-Type": "application/json",
          "X-Composer-Source": "f".repeat(40),
          "X-Composer-Target":
            origin + (path.startsWith("/showcase/") ? "/showcase" : ""),
          ...proof,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
      env,
      { waitUntil() {} },
    );
  const collect = (scope = a, id = "same-item") =>
    request("/api/cards", { item: id, status: "published", source: scope });
  return {
    sqlite,
    faults,
    env,
    state,
    calls,
    item,
    request,
    collect,
    close() {
      assert.deepEqual(sqlite.prepare("PRAGMA foreign_key_check").all(), []);
      sqlite.close();
    },
  };
}

test("forward migration preserves authored/legacy records and settings while separating resource/configuration identity", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys=ON");
    db.exec(
      readFileSync(new URL("../migrations/0001.sql", import.meta.url), "utf8"),
    );
    db.prepare("INSERT INTO cards VALUES(?,?,?,?,?,?,?,?)").run(
      "legacy",
      "Keep title",
      "Keep description",
      null,
      "guestbook",
      "same-item",
      0,
      "published",
    );
    db.prepare("INSERT INTO settings VALUES(?,?)").run(
      "config",
      '{"ownerExtension":"preserve"}',
    );
    const prior = db.prepare("SELECT * FROM cards").all();
    db.exec(
      readFileSync(
        new URL("../migrations/0002_scoped_sources.sql", import.meta.url),
        "utf8",
      ),
    );
    assert.deepEqual(
      db
        .prepare(
          "SELECT id,title,description,url,provider,item_id,position,status FROM cards",
        )
        .all(),
      prior,
    );
    assert.equal(
      db.prepare("SELECT value FROM settings").get().value,
      '{"ownerExtension":"preserve"}',
    );
    for (const [id, resource, configuration] of [
      ["a", a.resource, 1],
      ["b", b.resource, 1],
      ["a2", a.resource, 2],
    ])
      db.prepare("INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?,?)").run(
        id,
        "",
        "",
        null,
        "guestbook",
        "same-item",
        1,
        "published",
        resource,
        configuration,
      );
    assert.throws(
      () =>
        db
          .prepare("INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?,?)")
          .run(
            "collision",
            "",
            "",
            null,
            "guestbook",
            "same-item",
            1,
            "published",
            a.resource,
            1,
          ),
      /UNIQUE/,
    );
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    db.close();
  }
});

test("owner explicitly collects two independently scoped sources, with stable card IDs and no copied metadata", async () => {
  const f = fixture();
  try {
    for (const scope of [a, b]) {
      const response = await f.request(
        "/api/provider?source=" + encodeURIComponent(JSON.stringify(scope)),
      );
      assert.equal(response.status, 200);
      const value = await response.json();
      assert.deepEqual(value.source, scope);
      assert.equal(value.items[0].resource, scope.resource);
    }
    const one = await f.collect(a),
      two = await f.collect(b);
    assert.equal(one.status, 201);
    assert.equal(two.status, 201);
    const first = await one.json(),
      second = await two.json();
    assert.notEqual(first.id, second.id);
    const cards = (
      await (await f.request("/api/cards", undefined, false)).json()
    ).cards;
    assert.equal(cards.length, 2);
    assert.deepEqual(
      cards.map((card) => card.source.resource),
      [a.resource, b.resource],
    );
    assert(
      cards.every((card) =>
        card.image.includes("/r/" + card.source.resource + "/media/"),
      ),
    );
    assert.deepEqual(
      f.sqlite
        .prepare("SELECT title,description,url FROM cards")
        .all()
        .map((row) => ({ ...row })),
      [
        { title: "", description: "", url: null },
        { title: "", description: "", url: null },
      ],
    );
    const retry = await f.collect(a);
    assert.equal(retry.status, 200);
    assert.deepEqual(await retry.json(), {
      id: first.id,
      status: "published",
      outcome: "unchanged",
      source: a,
    });
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      2,
    );
    for (const call of f.calls) {
      assert.equal(call.redirect, "manual");
      assert.equal(call.headers.get("Authorization"), null);
      assert.equal(new URL(call.url).origin, providerOrigin);
    }
  } finally {
    f.close();
  }
});

test("only absent source selects legacy; malformed, duplicate and unsupported selection never fetch a fallback", async () => {
  const f = fixture();
  try {
    for (const value of [
      null,
      {},
      [],
      { ...a, version: 2 },
      { ...a, configuration: 0 },
      { ...a, configuration: 1.5 },
      { ...a, resource: "../private" },
      { ...a, target: "https://unapproved.example.test" },
    ]) {
      assert.equal((await f.collect(value)).status, 400);
      assert.equal(
        (
          await f.request(
            "/api/provider?source=" + encodeURIComponent(JSON.stringify(value)),
          )
        ).status,
        400,
      );
    }
    for (const query of [
      "source=" +
        encodeURIComponent(JSON.stringify(a)) +
        "&source=" +
        encodeURIComponent(JSON.stringify(b)),
      "source=" + encodeURIComponent(JSON.stringify(a)) + "&target=x",
      "source=" + "a".repeat(513),
      "resource=" + a.resource,
    ])
      assert.equal((await f.request("/api/provider?" + query)).status, 400);
    assert.equal(
      (
        await f.request("/api/cards", {
          item: "same-item",
          resource: a.resource,
          status: "published",
        })
      ).status,
      400,
    );
    assert.equal(f.calls.length, 0);
    assert.equal(
      (
        await f.request("/api/cards", {
          item: "same-item",
          status: "published",
        })
      ).status,
      201,
    );
    assert.equal(new URL(f.calls.at(-1).url).pathname, "/api/items/same-item");
  } finally {
    f.close();
  }
});

test("foreign resources, configuration paths, item IDs and redirect URLs fail closed before collection", async () => {
  const f = fixture();
  try {
    for (const patch of [
      { resource: b.resource },
      { id: "another-item" },
      { provider: "other" },
      { url: providerOrigin + `/r/${a.resource}/c/2/item/same-item` },
      { url: providerOrigin + "/item/same-item" },
      { image: providerOrigin + `/r/${b.resource}/media/same-item` },
      { image: "https://private.example.test/media/same-item" },
      { url: "https://user:secret@guestbook.example.test/item/same-item" },
      { title: { html: "unsafe" } },
      { visibility: "private" },
    ]) {
      f.state.mutate = (value) => ({ ...value, ...patch });
      assert.equal((await f.collect()).status, 409);
    }
    f.state.mutate = (value) => value;
    assert.equal((await f.collect({ ...a, configuration: 2 })).status, 409);
    f.state.redirect = true;
    assert.equal((await f.collect()).status, 409);
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      0,
    );
  } finally {
    f.close();
  }
});

test("revocation removes all public content and export metadata while retaining explicit source identity", async () => {
  const f = fixture();
  try {
    const saved = await (await f.collect()).json();
    f.sqlite
      .prepare("UPDATE cards SET title=?,description=?,url=? WHERE id=?")
      .run(
        "Stale private title",
        "Stale private description",
        "https://stale.example.test/",
        saved.id,
      );
    const available = (await (await f.request("/api/export")).json()).cards[0];
    assert.equal(available.sourceState, "available");
    assert.equal(available.title, "Fictional Trail");
    f.state.eligible = false;
    assert.deepEqual(
      (await (await f.request("/api/cards", undefined, false)).json()).cards,
      [],
    );
    const html = await (await f.request("/", undefined, false)).text();
    assert.doesNotMatch(html, /Stale private|Fictional Trail/);
    const exported = (await (await f.request("/api/export")).json()).cards[0];
    assert.equal(exported.sourceState, "unavailable");
    assert.equal(exported.source_resource, a.resource);
    for (const field of ["title", "description", "url", "image"])
      assert.equal(Object.hasOwn(exported, field), false);
    assert.equal(
      (await f.request("/api/cards", { id: saved.id, status: "published" }))
        .status,
      409,
    );
    f.state.fail = true;
    assert.equal(
      (await (await f.request("/api/export")).json()).cards[0].sourceState,
      "unavailable",
    );
    f.state.fail = false;
    f.state.eligible = true;
    const restored = (
      await (await f.request("/api/cards", undefined, false)).json()
    ).cards[0];
    assert.equal(restored.id, saved.id);
    assert.equal(restored.title, "Fictional Trail");
  } finally {
    f.close();
  }
});

test("partially corrupted stored selection never revives a legacy item or copied content", async () => {
  const f = fixture();
  try {
    const saved = await (await f.collect()).json();
    f.calls.length = 0;
    f.sqlite
      .prepare("UPDATE cards SET source_configuration=NULL,title=? WHERE id=?")
      .run("Do not expose", saved.id);
    assert.deepEqual(
      (await (await f.request("/api/cards", undefined, false)).json()).cards,
      [],
    );
    const card = (await (await f.request("/api/export")).json()).cards[0];
    assert.equal(card.sourceState, "unavailable");
    assert.equal(Object.hasOwn(card, "title"), false);
    assert.equal(f.calls.length, 0);
  } finally {
    f.close();
  }
});

test("owner and write-origin checks precede scoped reads and mutations; unavailable app never creates a card", async () => {
  const f = fixture();
  try {
    assert.equal(
      (
        await f.request(
          "/api/provider?source=" + encodeURIComponent(JSON.stringify(a)),
          undefined,
          false,
        )
      ).status,
      401,
    );
    assert.equal(
      (await f.request("/api/cards", { source: a, item: "same-item" }, false))
        .status,
      401,
    );
    assert.equal(f.calls.length, 0);
    f.env.OWNER_API_TOKEN = "";
    assert.equal(
      (
        await f.request(
          "/api/cards",
          { source: a, item: "same-item" },
          true,
          "https://other.example.test",
        )
      ).status,
      401,
    );
    f.env.OWNER_API_TOKEN = "fictional-owner";
    f.state.fail = true;
    assert.equal((await f.collect()).status, 409);
    assert.equal(
      (
        await f.request(
          "/api/provider?source=" + encodeURIComponent(JSON.stringify(a)),
        )
      ).status,
      503,
    );
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      0,
    );
  } finally {
    f.close();
  }
});

test("a committed collection INSERT with a lost acknowledgement reconciles the original stable ID", async () => {
  const f = fixture();
  try {
    f.faults.lostInsert = true;
    const response = await f.collect();
    assert.equal(response.status, 200);
    const receipt = await response.json();
    assert.equal(receipt.outcome, "applied");
    assert.equal(f.sqlite.prepare("SELECT id FROM cards").get().id, receipt.id);
    assert.equal((await (await f.collect()).json()).id, receipt.id);
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      1,
    );
  } finally {
    f.close();
  }
});

test("an unavailable reconciliation reports unknown and a later explicit export confirms the one committed card", async () => {
  const f = fixture();
  try {
    f.faults.lostInsert = true;
    f.faults.failedReconciliation = true;
    const response = await f.collect();
    assert.equal(response.status, 503);
    const unknown = await response.json();
    assert.equal(unknown.outcome, "unknown");
    assert.match(unknown.message, /may already be collected.*Check/);
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      1,
    );
    f.faults.failedReconciliation = false;
    const saved = (await (await f.request("/api/export")).json()).cards[0];
    assert.equal(saved.id, unknown.id);
    assert.equal(saved.sourceState, "available");
    assert.deepEqual(saved.source, a);
    assert.equal((await (await f.collect()).json()).id, unknown.id);
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      1,
    );
  } finally {
    f.close();
  }
});

test("concurrent collection requests share one source key and never overwrite another card", async () => {
  const f = fixture();
  try {
    const responses = await Promise.all(
      Array.from({ length: 8 }, () => f.collect()),
    );
    const receipts = await Promise.all(
      responses.map(async (response) => {
        assert([200, 201].includes(response.status));
        return response.json();
      }),
    );
    assert.equal(new Set(receipts.map((row) => row.id)).size, 1);
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) AS n FROM cards").get().n,
      1,
    );
  } finally {
    f.close();
  }
});

test("scoped writes bind the running source and actual mounted/standalone target; legacy writes remain compatible", async () => {
  const f = fixture();
  try {
    const body = { item: "same-item", status: "published", source: a };
    for (const path of ["/api/cards", "/showcase/api/cards"]) {
      const target =
        origin + (path.startsWith("/showcase/") ? "/showcase" : "");
      for (const proof of [
        { "X-Composer-Source": "" },
        { "X-Composer-Source": "e".repeat(40) },
        { "X-Composer-Target": "" },
        { "X-Composer-Target": target + "/other" },
        { "X-Composer-Target": "https://other.example.test" },
        { "X-Composer-Target": target + "?target=trusted" },
      ]) {
        const response = await f.request(path, body, true, origin, proof);
        assert.equal(response.status, 409);
        assert.equal((await response.json()).outcome, "refused");
      }
      assert.equal(
        f.calls.length,
        0,
        "identity refusal happens before provider dispatch",
      );
    }
    const verified = await f.request("/build.json");
    const oldSource = (await verified.json()).revision;
    globalThis.BUILD_SHA = "e".repeat(40);
    assert.equal(
      (
        await f.request("/api/cards", body, true, origin, {
          "X-Composer-Source": oldSource,
        })
      ).status,
      409,
    );
    assert.equal(
      f.calls.length,
      0,
      "redeploy after verification refuses the old source",
    );
    assert.equal(
      (
        await f.request("/showcase/api/cards", body, true, origin, {
          "X-Composer-Source": "e".repeat(40),
        })
      ).status,
      201,
    );
    assert.equal(
      (
        await f.request("/api/cards", body, true, origin, {
          "X-Composer-Source": "e".repeat(40),
        })
      ).status,
      200,
    );
    const legacy = await f.request(
      "/api/cards",
      { item: "legacy-item", status: "published" },
      true,
      origin,
      { "X-Composer-Source": "", "X-Composer-Target": "" },
    );
    assert.equal(legacy.status, 201);
  } finally {
    f.close();
  }
});

test("public cards share one live list per source and preserve curated order", async (t) => {
  const f = fixture();
  t.after(() => f.close());
  const insert = f.sqlite.prepare(
    "INSERT INTO cards(id,title,provider,item_id,source_resource,source_configuration,position,status) VALUES(?,'stale','guestbook',?,?,?,?,'published')",
  );
  for (let i = 0; i < 32; i++) {
    insert.run("a" + i, "photo-" + i, a.resource, 1, 2 * i);
    insert.run("b" + i, "photo-" + i, b.resource, 1, 2 * i + 1);
  }
  f.state.mutate = (value) => {
    if (!value.items) return value;
    const scope = value.resource === a.resource ? a : b;
    value.items = Array.from({ length: 32 }, (_, i) =>
      f.item(scope, "photo-" + (31 - i)),
    );
    return value;
  };
  const read = async () => {
    f.calls.length = 0;
    const response = await f.request("/showcase/api/cards", undefined, false);
    assert.equal(response.status, 200);
    return (await response.json()).cards;
  };
  const cards = await read();
  assert.equal(f.calls.length, 2);
  assert.deepEqual(
    f.calls.map((req) => new URL(req.url).pathname),
    [a, b].map((scope) => "/r/" + scope.resource + "/c/1/api/items"),
  );
  for (const call of f.calls) {
    assert.deepEqual(
      call.headers.get("Guestbook-Item-Ids")?.split(","),
      Array.from({ length: 32 }, (_, i) => "photo-" + i),
    );
  }
  assert.equal(cards.length, 64);
  for (const [i, card] of cards.entries()) {
    const scope = i % 2 ? b : a;
    assert.equal(card.item_id, "photo-" + Math.floor(i / 2));
    assert.equal(card.url, f.item(scope, card.item_id).url);
  }

  // One source omits three IDs. Only the exact lookup with a fresh public
  // result can restore a card. The other source has the same IDs.
  const complete = f.state.mutate;
  f.state.mutate = (value) => {
    if (value.resource !== a.resource) return complete(value);
    if (value.items) {
      const list = complete(value);
      return { ...list, items: list.items.slice(3) };
    }
    if (value.id === "photo-31") throw Error("Dropped lookup");
    if (value.id === "photo-30") return { ...value, visibility: "private" };
    return value;
  };
  const partial = await read();
  assert.deepEqual(
    partial,
    cards.filter((card) => !["a30", "a31"].includes(card.id)),
  );
  assert.equal(f.calls.length, 5);
  f.state.mutate = complete;
  assert.deepEqual(await read(), cards);
  assert.equal(f.calls.length, 2);

  // A complete selection can rule out two IDs. Overlap, duplicates,
  // missing IDs and unrelated IDs cannot suppress the exact fallback.
  for (const unavailableIds of [
    ["photo-30", "photo-31"],
    ["photo-31", "photo-31"],
    ["photo-30"],
    ["photo-30", "photo-1"],
    ["photo-31", "foreign"],
    "wrong-type",
  ]) {
    f.state.mutate = (value) => {
      if (!value.items || value.resource !== a.resource) return complete(value);
      const list = complete(value);
      return { ...list, items: list.items.slice(2), unavailableIds };
    };
    const confirmed =
      unavailableIds[0] === "photo-30" && unavailableIds[1] === "photo-31";
    assert.deepEqual(await read(), confirmed ? partial : cards);
    assert.equal(f.calls.length, confirmed ? 2 : 4);
  }

  // A truncated list needs exact reads. Corrupt and inactive selections
  // cannot borrow a matching ID from an active configuration.
  f.sqlite.exec(
    "UPDATE cards SET source_configuration=2 WHERE id='a0'; UPDATE cards SET source_configuration=NULL WHERE id='a1'",
  );
  f.state.mutate = (value) =>
    value.items ? { ...value, items: [f.item(b, "photo-31")] } : value;
  const truncated = await read();
  assert.equal(truncated.length, 62);
  assert.ok(truncated.every((card) => !["a0", "a1"].includes(card.id)));
  assert.equal(f.calls.length, 63);
  assert.ok(
    f.calls.every((req) => new URL(req.url).pathname.startsWith("/r/")),
  );

  // A duplicate invalidates the whole list. An exact read still has to
  // confirm approval, even for an item visible on the previous request.
  f.state.mutate = (value) =>
    value.items
      ? { ...value, items: [f.item(b, "photo-31"), f.item(b, "photo-31")] }
      : { ...value, visibility: "private" };
  assert.deepEqual(await read(), []);
  assert.equal(f.calls.length, 64);
  f.state.fail = true;
  assert.deepEqual(await read(), []);
});

test("owner export batches only scoped cards and preserves every unavailable reference", async (t) => {
  const f = fixture();
  t.after(() => f.close());
  const insert = f.sqlite.prepare(
    "INSERT INTO cards(id,title,provider,item_id,source_resource,source_configuration,position,status) VALUES(?,'stale','guestbook',?,?,?,?,'published')",
  );
  for (let i = 0; i < 32; i++) insert.run("a" + i, "p" + i, a.resource, 1, i);
  insert.run("legacy", "p0", null, null, 32);
  insert.run("other", "p0", b.resource, 1, 33);
  const read = async () => {
    f.calls.length = 0;
    const response = await f.request("/showcase/api/export");
    assert.equal(response.status, 200);
    const { cards } = await response.json();
    assert.equal(cards.length, 34);
    assert.equal(cards[32].title, "stale");
    assert.equal(cards[32].sourceState, undefined);
    assert.equal(cards[33].title, "Fictional Launch");
    return cards;
  };
  const ids = Array.from({ length: 32 }, (_, i) => "p" + i);
  f.state.mutate = (value) =>
    value.items
      ? {
          ...value,
          items: ids
            .slice(1)
            .reverse()
            .map((id) => f.item(a, id)),
          unavailableIds: ["p0"],
        }
      : value;
  const cards = await read();
  assert.equal(f.calls.length, 2);
  assert.equal(cards[0].sourceState, "unavailable");
  assert.equal(cards[0].source_resource, a.resource);
  for (const key of ["title", "description", "image", "url"])
    assert(!Object.hasOwn(cards[0], key));
  assert.equal(cards[1].sourceState, "available");
  assert.deepEqual(
    cards.slice(0, 32).map((c) => c.item_id),
    ids,
  );
  f.state.mutate = (value) =>
    value.items ? { ...value, items: [f.item(a, "p0")] } : value;
  const partial = await read();
  assert.equal(f.calls.length, 33);
  assert.equal(partial[31].title, "Fictional Trail");
  const fetch = f.env.ITEM_PROVIDER.fetch;
  let signal;
  f.env.ITEM_PROVIDER.fetch = async (req) => {
    if (!req.url.endsWith("/api/items")) return fetch(req);
    signal = req.signal;
    return new Promise(() => {});
  };
  const stalled = await read();
  assert(signal.aborted);
  assert.deepEqual(stalled, partial);
});

for (const base of ["", "/showcase"]) {
  test(`new links and Guestbook cards follow surviving cards after removal at ${base || "/"}`, async () => {
    const f = fixture();
    try {
      const add = async (fields) => {
        const response = await f.request(base + "/api/cards", {
          ...fields,
          status: "published",
        });
        assert.equal(response.status, 201);
        return (await response.json()).id;
      };
      const link = (title) =>
        add({ title, url: "https://example.test/" + title });
      const ids = [];
      for (const title of ["Pier", "Ferry", "Map", "Tides"])
        ids.push(await link(title));
      for (const id of ids.splice(0, 2))
        assert.equal(
          (await f.request(base + "/api/cards", { id, delete: true })).status,
          200,
        );
      ids.push(await link("Lanterns"));
      ids.push(await add({ item: "same-item", source: a }));
      ids.push(await add({ item: "legacy" }));
      const read = async (owner) => {
        const path = owner ? "/api/export" : "/api/cards";
        const response = await f.request(base + path, undefined, owner);
        assert.equal(response.status, 200);
        return (await response.json()).cards.map((card) => card.id);
      };
      assert.deepEqual(await read(true), ids);
      assert.deepEqual(await read(false), ids);
      const updated = [...ids].reverse();
      const move = await f.request(base + "/api/reorder", {
        ids: updated,
        expectedOrder: ids,
      });
      assert.equal(move.status, 200);
      assert.deepEqual(await read(false), updated);
      f.state.eligible = false;
      assert.deepEqual(await read(false), updated.slice(2));
    } finally {
      f.close();
    }
  });
}

test("the picker distinguishes matching titles and offers only approved originals", async () => {
  const f = fixture();
  try {
    const path =
      "/showcase/owner?source=" + encodeURIComponent(JSON.stringify(a));
    f.state.mutate = (reply) =>
      reply.items
        ? {
            ...reply,
            items: [
              reply.items[0],
              { ...f.item(a, "other"), description: "<b>other ferry</b>" },
            ],
          }
        : reply;
    const html = await (await f.request(path)).text();
    assert.match(html, /1\. Fictional Trail/);
    assert.match(html, /2\. Fictional Trail/);
    assert.ok(
      html.includes('href="/guestbook/r/' + a.resource + '/c/1/item/other"'),
    );
    assert.ok(
      html.includes(
        'src="' + providerOrigin + "/r/" + a.resource + '/media/other"',
      ),
    );
    assert.ok(html.includes("&lt;b&gt;other ferry&lt;/b&gt;"));
    assert.doesNotMatch(
      await (await f.request(path, undefined, false)).text(),
      /Fictional Trail|media\/other/,
    );
    f.state.eligible = false;
    assert.doesNotMatch(
      await (await f.request(path)).text(),
      /Feature publicly|media\/other/,
    );
    f.state.mutate = (reply) => (reply.items ? { ...reply, items: [] } : reply);
    const empty = await (await f.request(path)).text();
    assert.match(empty, /No approved moments yet/);
    assert.doesNotMatch(empty, /Feature publicly/);
  } finally {
    f.close();
  }
});
