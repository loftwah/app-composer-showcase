import worker from "../src/worker.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import {
  memberProfileBridge,
  publicMemberProfile,
} from "../src/member-profiles.ts";
const receipt = JSON.parse(
  readFileSync(
    new URL("../docs/examples/river-publication.json", import.meta.url),
    "utf8",
  ),
);
const png = readFileSync(
  new URL("../public" + receipt.image.path, import.meta.url),
);
const issuer = "https://composer.test",
  origin = "https://showcase.test",
  token = "fictional-bridge-token",
  source = "a".repeat(40);
function fixture() {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of [
    "0001.sql",
    "0002_scoped_sources.sql",
    "0003_member_profiles.sql",
  ])
    sqlite.exec(
      readFileSync(new URL("../migrations/" + file, import.meta.url), "utf8"),
    );
  const owner = JSON.stringify({
    title: "Existing owner",
    intro: "Owner bio",
    theme: "midnight",
    layout: "profile",
    shareImage: "https://art.test/owner.jpg",
    privateExtension: "OWNER PRIVATE",
  });
  sqlite.prepare("INSERT INTO settings VALUES(?,?)").run("config", owner);
  sqlite
    .prepare(
      "INSERT INTO cards(id,title,description,url,position,status) VALUES('owner-link','Owner','private owner card','https://example.test/',0,'draft')",
    )
    .run();
  let beforeWrite;
  const statement = (sql, values = []) => ({
    bind: (...next) => statement(sql, next),
    async first() {
      if (sql.startsWith("UPDATE member_profiles")) await beforeWrite?.();
      return sqlite.prepare(sql).get(...values) ?? null;
    },
    async all() {
      return { results: sqlite.prepare(sql).all(...values) };
    },
    async run() {
      return {
        success: true,
        meta: { changes: sqlite.prepare(sql).run(...values).changes },
      };
    },
  });
  const env = {
    DB: { prepare: statement },
    PUBLIC_ORIGIN: origin,
    PROFILE_ORIGIN: origin,
    PROVIDER_ORIGIN: "https://guestbook.test",
    PROVIDER_ID: "guestbook",
    PROVIDER_MOUNT: "/guestbook",
    COMPOSER_ISSUER: issuer,
    COMPOSER_PROFILE_BRIDGE_TOKEN: token,
    ASSETS: {
      async fetch() {
        return new Response(png, { headers: { "content-type": "image/png" } });
      },
    },
    ITEM_PROVIDER: {
      async fetch() {
        return Response.json({ contract: 1, provider: "guestbook", items: [] });
      },
    },
  };
  const request = (actor, operation, extra = {}, options = {}) =>
    new Request(origin + (options.base ?? "") + "/api/member-profiles", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "X-Composer-Source": source,
        "X-Composer-Target": origin + (options.base ?? ""),
        ...options.headers,
      },
      body: JSON.stringify({
        version: 1,
        actor: { issuer, subject: actor },
        operation,
        ...extra,
      }),
    });
  const call = async (actor, operation, extra = {}, options = {}) => {
    const response = await memberProfileBridge(
      request(actor, operation, extra, options),
      options.env ?? env,
      options.base ?? "",
      source,
    );
    return { status: response.status, body: await response.json() };
  };
  const update = (actor, state, operation, command) =>
    call(actor, operation, {
      resource: state.resource,
      expectedRevision: state.revision,
      ...(command === undefined ? {} : { command }),
    });
  return {
    sqlite,
    env,
    owner,
    call,
    update,
    request,
    onWrite(fn) {
      beforeWrite = fn;
    },
    close() {
      sqlite.close();
    },
  };
}
const config = (name, handle) => ({
  title: name,
  handle,
  intro: "Fictional independent profile",
  theme: "daylight",
  layout: "profile",
  website: "https://example.org/",
});
test("two distinct stable authenticated profiles preserve owner tables; drafts never enter public pages and handle changes never transfer ownership", async () => {
  const f = fixture();
  try {
    let a = (await f.call("account-A", "create")).body,
      b = (await f.call("account-B", "create")).body;
    assert.notEqual(a.resource, b.resource);
    assert.notEqual(a.shareCard.profile.id, b.shareCard.profile.id);
    assert.equal(
      (await f.call("account-A", "create")).body.resource,
      a.resource,
    );
    a = (
      await f.update("account-A", a, "config", config("River Morgan", "river"))
    ).body;
    b = (
      await f.update("account-B", b, "config", {
        ...config("Sam Finch", "sam"),
        theme: "midnight",
        intro: "A different fictional creator",
      })
    ).body;
    a = (
      await f.update("account-A", a, "cards", {
        action: "create",
        title: "Music workshop",
        description: "Public project",
        url: "https://example.org/music",
        status: "published",
      })
    ).body;
    a = (
      await f.update("account-A", a, "cards", {
        action: "create",
        title: "PRIVATE DRAFT SENTINEL",
        url: "https://private.example.org/",
        status: "draft",
      })
    ).body;
    a = (await f.update("account-A", a, "publish")).body;
    b = (await f.update("account-B", b, "publish")).body;
    for (const [actor, other] of [
      ["account-A", b],
      ["account-B", a],
    ])
      for (const operation of [
        "read",
        "config",
        "export",
        "share-card",
        "publish",
        "hide",
      ])
        assert.equal(
          (
            await f.call(actor, operation, {
              resource: other.resource,
              expectedRevision: other.revision,
              command: { title: "Forged" },
            })
          ).status,
          404,
        );
    const pub = await publicMemberProfile(
        new Request(origin + "/p/river/"),
        f.env,
        "",
        "/p/river/",
      ),
      markup = await pub.text();
    assert.equal(pub.status, 200);
    assert.match(markup, /River Morgan/);
    assert.match(markup, /Music workshop/);
    assert.doesNotMatch(
      markup,
      /PRIVATE|account-A|owner_subject|owner_issuer|Sam Finch/,
    );
    assert.match(
      markup,
      /rel="canonical" href="https:\/\/showcase.test\/p\/river\/"/,
    );
    a = (
      await f.update("account-A", a, "config", {
        title: "UNPUBLISHED NAME",
        handle: "river-new",
      })
    ).body;
    assert.doesNotMatch(
      await (
        await publicMemberProfile(
          new Request(origin + "/p/river/"),
          f.env,
          "",
          "/p/river/",
        )
      ).text(),
      /UNPUBLISHED NAME/,
    );
    a = (await f.update("account-A", a, "publish")).body;
    assert.equal(
      (
        await publicMemberProfile(
          new Request(origin + "/p/river/"),
          f.env,
          "",
          "/p/river/",
        )
      ).status,
      404,
    );
    assert.equal(a.resource, (await f.call("account-A", "read")).body.resource);
    assert.equal(
      (await f.call("account-B", "read", { resource: a.resource })).status,
      404,
    );
    assert.equal(
      f.sqlite.prepare("SELECT value FROM settings WHERE id='config'").get()
        .value,
      f.owner,
    );
    assert.equal(f.sqlite.prepare("SELECT COUNT(*) n FROM cards").get().n, 1);
  } finally {
    f.close();
  }
});
test("bridge refuses wrong secret, owner credential, stale source, target and foreign issuer before any writes; standalone disabled", async () => {
  const f = fixture();
  try {
    for (const headers of [
      { Authorization: "Bearer owner-token" },
      { Authorization: "Bearer wrong" },
      { "X-Composer-Source": "b".repeat(40) },
      { "X-Composer-Target": "https://foreign.test" },
    ])
      assert.ok(
        [403, 409].includes(
          (await f.call("account-A", "create", {}, { headers })).status,
        ),
      );
    assert.equal(
      (
        await f.call("account-A", "create", {
          actor: { issuer: "https://foreign.test", subject: "account-A" },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await f.call(
          "account-A",
          "create",
          {},
          { env: { ...f.env, COMPOSER_PROFILE_BRIDGE_TOKEN: undefined } },
        )
      ).status,
      404,
    );
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) n FROM member_profiles").get().n,
      0,
    );
  } finally {
    f.close();
  }
});
test("real SQLite CAS rejects interleaved save, duplicate handle and stale publication without losing drafts", async () => {
  const f = fixture();
  try {
    let a = (await f.call("account-A", "create")).body,
      b = (await f.call("account-B", "create")).body;
    a = (await f.update("account-A", a, "config", config("River", "river")))
      .body;
    a = (await f.update("account-A", a, "publish")).body;
    b = (await f.update("account-B", b, "config", config("Sam", "river"))).body;
    assert.equal((await f.update("account-B", b, "publish")).status, 409);
    let once = true;
    f.onWrite(async () => {
      if (!once) return;
      once = false;
      f.sqlite
        .prepare("UPDATE member_profiles SET revision=revision+1 WHERE id=?")
        .run(a.resource);
    });
    assert.equal(
      (await f.update("account-A", a, "config", { intro: "Do not overwrite" }))
        .status,
      409,
    );
    assert.equal(
      (await f.call("account-A", "read")).body.draft.config.intro,
      "Fictional independent profile",
    );
    assert.equal((await f.update("account-A", a, "hide")).status, 409);
  } finally {
    f.close();
  }
});
test("per-profile achievements, tags, presentation, private export, publication, adopted exact card and guarded rollback work in SQLite", async () => {
  const f = fixture();
  try {
    let a = (await f.call("account-A", "create")).body;
    a = (
      await f.update("account-A", a, "config", {
        ...config(receipt.text.name, receipt.text.handle),
        intro: receipt.text.description,
      })
    ).body;
    a = (
      await f.update("account-A", a, "cards", {
        action: "create",
        title: "Fictional writing",
        url: "https://example.org/writing",
        status: "published",
      })
    ).body;
    a = (
      await f.update("account-A", a, "presentation", {
        id: a.draft.cards[0].id,
        pinned: true,
        icon: "book",
        group: "Writing",
      })
    ).body;
    a = (
      await f.update("account-A", a, "achievements", {
        action: "create",
        expectedRevision: 0,
        item: {
          title: "Private milestone",
          description: "PRIVATE MILESTONE",
          date: "2026",
          url: "",
          icon: "star",
          status: "draft",
        },
      })
    ).body;
    const cardReceipt = {
      format: "linkarooie.share-card",
      version: 1,
      image: receipt.image,
      preset: receipt.preset,
      renderer: receipt.renderer,
      text: {
        name: receipt.text.name,
        handle: receipt.text.handle,
        description: receipt.text.description,
      },
      profile: {
        id: a.shareCard.profile.id,
        revision: a.shareCard.profile.revision,
      },
    };
    const adopted = await f.update("account-A", a, "share-card", {
      action: "adopt",
      expectedRevision: a.shareCard.profile.revision,
      receipt: cardReceipt,
    });
    assert.equal(adopted.status, 200, JSON.stringify(adopted.body));
    a = adopted.body;
    assert.equal(a.shareCard.approved.sha256, receipt.image.sha256);
    globalThis.BUILD_SHA = source;
    const scoped = "/p/" + receipt.text.handle + receipt.image.path;
    const request = (path, method = "GET") =>
      worker.fetch(new Request(origin + path, { method }), f.env);
    assert.equal((await request(scoped)).status, 404);
    a = (await f.update("account-A", a, "publish")).body;
    for (const base of ["", "/showcase"]) {
      const page = await publicMemberProfile(
          new Request(origin + base + "/p/" + a.handle + "/"),
          f.env,
          base,
          "/p/" + a.handle + "/",
        ),
        markup = await page.text();
      assert.match(
        markup,
        new RegExp(origin + base + scoped.replaceAll(".", "\\.")),
      );
      assert.match(markup, /og:image:type" content="image\/png/);
      assert.doesNotMatch(
        markup,
        /PRIVATE MILESTONE|Private milestone|owner_subject/,
      );
      const data = await (
        await publicMemberProfile(
          new Request(origin + base + "/p/" + a.handle + "/api/profile"),
          f.env,
          base,
          "/p/" + a.handle + "/api/profile",
        )
      ).json();
      assert.equal(data.profile.cards.length, 1);
      assert.equal(data.profile.achievements.length, 0);
      assert.equal(data.profile.config.shareImage, origin + base + scoped);
      const card = await request(base + scoped);
      assert.equal(card.headers.get("cache-control"), "no-store");
      assert.equal(card.headers.get("content-type"), "image/png");
      assert.deepEqual(Buffer.from(await card.arrayBuffer()), png);
      const head = await request(base + scoped, "HEAD");
      assert.equal(head.status, 200);
      assert.equal(await head.text(), "");
      assert.equal(
        (await request(base + "/p/other" + receipt.image.path)).status,
        404,
      );
      assert.equal(
        (
          await request(
            base + scoped.replace(receipt.image.sha256, "a".repeat(64)),
          )
        ).status,
        404,
      );
    }
    a = (await f.update("account-A", a, "hide")).body;
    assert.equal((await request(scoped)).status, 404);
    assert.equal((await request("/showcase" + scoped, "HEAD")).status, 404);
    a = (await f.update("account-A", a, "publish")).body;
    const before = a.shareCard.profile.shareImage;
    a = (
      await f.update("account-A", a, "share-card", {
        action: "rollback",
        expectedRevision: a.shareCard.profile.revision,
      })
    ).body;
    assert.notEqual(a.shareCard.profile.shareImage, before);
    assert.equal((await request(scoped)).status, 200);
    a = (await f.update("account-A", a, "publish")).body;
    assert.equal(a.shareCard.approved, null);
    assert.equal((await request(scoped)).status, 404);
    const exported = await f.call("account-A", "export", {
      resource: a.resource,
    });
    assert.match(JSON.stringify(exported.body), /PRIVATE MILESTONE/);
    assert.doesNotMatch(
      JSON.stringify(exported.body),
      /OWNER PRIVATE|owner_subject|account-A/,
    );
  } finally {
    f.close();
  }
});
test("missing-profile write is refused; own settings export/review stays read-only and does not widen the file scope", async () => {
  const f = fixture();
  try {
    assert.deepEqual((await f.call("nobody", "read")).body, {
      ok: true,
      version: 1,
      profile: null,
    });
    assert.equal(
      (
        await f.call("nobody", "config", {
          expectedRevision: 1,
          command: config("No implicit profile", "none"),
        })
      ).status,
      404,
    );
    let a = (await f.call("account-A", "create")).body;
    a = (await f.update("account-A", a, "config", config("River", "river")))
      .body;
    const response = await f.call("account-A", "profile-settings", {
      resource: a.resource,
      command: { action: "export" },
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.revision, a.revision);
    assert.equal(
      response.body.result.file.format,
      "linkarooie.profile-settings",
    );
    assert.equal(response.body.result.file.config.title, "River");
    assert.doesNotMatch(
      JSON.stringify(response.body.result.file),
      /cards|owner|shareImage|_shareCard/,
    );
    const reviewed = await f.update("account-A", a, "profile-settings", {
      action: "review",
      file: response.body.result.file,
    });
    assert.equal(reviewed.status, 200);
    assert.equal(reviewed.body.revision, a.revision);
    assert.equal(reviewed.body.result.saved, false);
  } finally {
    f.close();
  }
});
test("unavailable asset, another-profile receipt and stale card cannot replace an approved manual image", async () => {
  const f = fixture();
  try {
    let a = (await f.call("account-A", "create")).body,
      b = (await f.call("account-B", "create")).body;
    a = (
      await f.update("account-A", a, "config", {
        ...config(receipt.text.name, receipt.text.handle),
        intro: receipt.text.description,
        shareImage: "https://art.test/approved.jpg",
      })
    ).body;
    const card = {
      format: "linkarooie.share-card",
      version: 1,
      profile: {
        id: a.shareCard.profile.id,
        revision: a.shareCard.profile.revision,
      },
      text: {
        name: receipt.text.name,
        handle: receipt.text.handle,
        description: receipt.text.description,
      },
      image: receipt.image,
      preset: receipt.preset,
      renderer: receipt.renderer,
    };
    const command = {
      action: "adopt",
      expectedRevision: a.shareCard.profile.revision,
      receipt: card,
    };
    assert.equal(
      (await f.update("account-B", b, "share-card", command)).status,
      400,
    );
    const savedAssets = f.env.ASSETS;
    f.env.ASSETS = {
      async fetch() {
        return new Response("missing", { status: 404 });
      },
    };
    assert.equal(
      (await f.update("account-A", a, "share-card", command)).status,
      409,
    );
    assert.equal(
      (await f.call("account-A", "read")).body.shareCard.profile.shareImage,
      "https://art.test/approved.jpg",
    );
    f.env.ASSETS = savedAssets;
    a = (await f.update("account-A", a, "share-card", command)).body;
    const old = a;
    a = (
      await f.update("account-A", a, "config", {
        intro: "Newer saved profile text",
      })
    ).body;
    assert.equal(a.shareCard.stale, true);
    assert.equal(
      (
        await f.update("account-A", a, "share-card", {
          action: "rollback",
          expectedRevision: old.shareCard.profile.revision,
        })
      ).status,
      409,
    );
    a = (
      await f.update("account-A", a, "share-card", {
        action: "rollback",
        expectedRevision: a.shareCard.profile.revision,
      })
    ).body;
    assert.equal(
      a.shareCard.profile.shareImage,
      "https://art.test/approved.jpg",
    );
  } finally {
    f.close();
  }
});
test("malformed saved document stays intact and never appears as a public or private profile", async () => {
  const f = fixture();
  try {
    const a = (await f.call("account-A", "create")).body;
    const damaged = JSON.stringify({
      version: 1,
      settings: { config: '{"private":"DO NOT EXPOSE"}' },
      cards: [],
      presentation: {},
      invitation: null,
    });
    f.sqlite
      .prepare(
        "UPDATE member_profiles SET draft=?,published=?,handle=?,visibility=? WHERE id=?",
      )
      .run(damaged, damaged, "river", "published", a.resource);
    const current = await f.call("account-A", "read");
    assert.equal(current.status, 503);
    assert.doesNotMatch(JSON.stringify(current.body), /DO NOT EXPOSE/);
    await assert.rejects(
      publicMemberProfile(
        new Request(origin + "/p/river/"),
        f.env,
        "",
        "/p/river/",
      ),
      (error) => error.status === 503,
    );
    assert.equal(
      f.sqlite
        .prepare("SELECT draft FROM member_profiles WHERE id=?")
        .get(a.resource).draft,
      damaged,
    );
  } finally {
    f.close();
  }
});
test("published source references obey next-request Guestbook revocation and private tags remain unpublished", async () => {
  const f = fixture();
  try {
    const selected = {
      kind: "guestbook.resource",
      version: 1,
      resource: "fictional-book",
      configuration: 1,
    };
    let eligible = true;
    f.env.ITEM_PROVIDER = {
      async fetch(request) {
        assert.match(
          new URL(request.url).pathname,
          /\/r\/fictional-book\/c\/1\/api\/items\/note-1/,
        );
        return Response.json({
          contract: 1,
          provider: "guestbook",
          resource: "fictional-book",
          id: "note-1",
          title: "Source-controlled postcard",
          description: "Only while approved",
          visibility: eligible ? "public" : "private",
          url: "https://guestbook.test/r/fictional-book/c/1/item/note-1",
          image: "https://guestbook.test/r/fictional-book/media/note-1",
        });
      },
    };
    let a = (await f.call("account-A", "create")).body;
    a = (await f.update("account-A", a, "config", config("River", "river")))
      .body;
    a = (
      await f.update("account-A", a, "cards", {
        action: "create",
        source: selected,
        item: "note-1",
        status: "published",
      })
    ).body;
    const tag = {
      label: "PRIVATE TAG SENTINEL",
      description: "",
      citationLabel: "",
      citationURL: "",
      relatedLabel: "",
      relatedURL: "",
      status: "draft",
    };
    a = (
      await f.update("account-A", a, "tags", {
        action: "create",
        expectedRevision: 0,
        item: tag,
      })
    ).body;
    a = (await f.update("account-A", a, "publish")).body;
    const read = () =>
      publicMemberProfile(
        new Request(origin + "/p/river/"),
        f.env,
        "",
        "/p/river/",
      );
    let markup = await (await read()).text();
    assert.match(markup, /Source-controlled postcard/);
    assert.doesNotMatch(markup, /PRIVATE TAG SENTINEL/);
    assert.equal(
      (
        await f.update("account-A", a, "cards", {
          action: "edit",
          id: a.draft.cards[0].id,
          title: "Forged provider text",
          url: "https://example.org/",
        })
      ).status,
      400,
    );
    const linked = (
      await f.call("account-A", "export", { resource: a.resource })
    ).body;
    linked.config.title = "Restored title";
    const recover = {
      file: linked,
      mode: "replace",
      action: "review",
      omitUnavailable: false,
    };
    const draft = (
      await f.update("account-A", a, "restore-collection", recover)
    ).body.result;
    assert.equal(draft.ready, true);
    assert.doesNotMatch(
      JSON.stringify(draft),
      /Source-controlled postcard|Only while approved/,
    );
    const foreign = (await f.call("account-B", "create")).body;
    const other = (
      await f.update("account-B", foreign, "restore-collection", recover)
    ).body.result;
    assert.equal(other.ready, false);
    assert.equal(other.held.length, 1);
    eligible = false;
    assert.equal(
      (
        await f.update("account-A", a, "restore-collection", {
          ...recover,
          action: "apply",
          expected: draft.token,
        })
      ).status,
      409,
    );
    markup = await (await read()).text();
    assert.doesNotMatch(
      markup,
      /Source-controlled postcard|Only while approved|note-1/,
    );
    const exported = await f.call("account-A", "export", {
      resource: a.resource,
    });
    assert.equal(exported.body.cards[0].sourceState, "unavailable");
    assert.doesNotMatch(
      JSON.stringify(exported.body.cards[0]),
      /Source-controlled postcard|Only while approved/,
    );
    assert.equal(
      f.sqlite.prepare("SELECT COUNT(*) n FROM member_profiles").get().n,
      2,
    );
  } finally {
    f.close();
  }
});

test("portable collection reconstructs two isolated drafts, keeps IDs, handles conflicts and leaves the old publication intact", async () => {
  const f = fixture();
  try {
    let a = (await f.call("A", "create")).body,
      b = (await f.call("B", "create")).body;
    a = (await f.update("A", a, "config", config("Fictional author", "author")))
      .body;
    b = (await f.update("B", b, "config", config("Previous name", "previous")))
      .body;
    b = (await f.update("B", b, "publish")).body;
    a = (
      await f.update("A", a, "cards", {
        action: "create",
        title: "Trail",
        url: "https://trail.example/",
        status: "hidden",
      })
    ).body;
    a = (
      await f.update("A", a, "presentation", {
        id: a.draft.cards[0].id,
        icon: "book",
        group: "Writing",
        pinned: true,
      })
    ).body;
    a = (
      await f.update("A", a, "achievements", {
        action: "create",
        expectedRevision: 0,
        item: {
          title: "Small grant",
          description: "First year",
          date: "2025",
          url: "",
          icon: "star",
          status: "draft",
        },
      })
    ).body;
    a = (
      await f.update("A", a, "tags", {
        action: "create",
        expectedRevision: 0,
        item: {
          label: "History",
          description: "About local places",
          citationLabel: "Library",
          citationURL: "https://library.example/",
          relatedLabel: "",
          relatedURL: "",
          status: "draft",
        },
      })
    ).body;
    const file = (await f.call("A", "export", { resource: a.resource })).body;
    const review = {
      action: "review",
      file,
      mode: "replace",
      omitUnavailable: false,
    };
    const run = (profile, command) =>
      f.update("B", profile, "restore-collection", command);
    assert.equal((await run(a, review)).status, 404);
    let result = await run(b, review);
    assert.equal(result.status, 200, JSON.stringify(result.body));
    assert.equal(result.body.revision, b.revision);
    assert.equal(result.body.result.tags, 1);
    assert.equal(result.body.result.milestones, 1);
    const apply = {
      ...review,
      action: "apply",
      expected: result.body.result.token,
    };
    assert.equal((await run(b, { ...apply, mode: "merge" })).status, 409);
    const forged = structuredClone(file);
    forged.cards[0].url = "javascript:alert(1)";
    assert.equal((await run(b, { ...review, file: forged })).status, 400);
    const edit = (
      await f.update("B", b, "config", { title: "Concurrent edit" })
    ).body;
    assert.equal((await run(b, apply)).status, 409);
    assert.equal((await run(edit, apply)).status, 409);
    result = await run(edit, review);
    const saved = await run(edit, {
      ...apply,
      expected: result.body.result.token,
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.body));
    const restored = saved.body;
    assert.equal(restored.resource, b.resource);
    assert.equal(restored.publishedRevision, b.publishedRevision);
    for (const key of ["cards", "presentation", "config"])
      assert.deepEqual(restored.draft[key], a.draft[key]);
    for (const key of ["tags", "achievements"])
      assert.deepEqual(restored.draft[key].items, a.draft[key].items);
    const existing = await publicMemberProfile(
      new Request(origin + "/p/previous/"),
      f.env,
      "",
      "/p/previous/",
    );
    assert.match(await existing.text(), /Previous name/);
    const merged = await run(restored, { ...review, mode: "merge" });
    assert.equal(merged.body.result.retained.length, 3);
    assert.equal(merged.body.result.ready, false);
    assert.equal((await f.call("A", "read")).body.revision, a.revision);
  } finally {
    f.close();
  }
});

test("full-sized creator collection binds review to grant revisions and accepts a fresh scope only after review", async () => {
  const f = fixture();
  try {
    const user = "large-user",
      empty = (await f.call(user, "create")).body;
    const file = (await f.call(user, "export", { resource: empty.resource }))
      .body;
    assert.equal(file.coverage.mediaIncluded, false);
    file.cards = Array.from({ length: 64 }, (_, i) => ({
      id: crypto.randomUUID(),
      title: "t".repeat(100),
      description: "本".repeat(240),
      url: "https://example.org/" + i + "a".repeat(2010),
      position: i,
      provider: null,
      item_id: null,
      status: "hidden",
    }));
    file.presentation = Object.fromEntries(
      file.cards.map((c) => [
        c.id,
        { icon: "book", pinned: false, group: "Writing" },
      ]),
    );
    assert(Buffer.byteLength(JSON.stringify(file)) > 192 * 1024);
    const run = (scope, expected) =>
      f.call(
        user,
        "restore-collection",
        {
          resource: empty.resource,
          expectedRevision: empty.revision,
          command: {
            action: expected ? "apply" : "review",
            mode: "replace",
            file,
            omitUnavailable: false,
            ...(expected ? { expected } : {}),
          },
        },
        { headers: { "X-Composer-Restore-Scope": scope } },
      );
    const r = await run("old");
    assert.equal(r.status, 200, r.body.error);
    assert.equal((await run("new", r.body.result.token)).status, 409);
    const fresh = await run("new");
    const save = await run("new", fresh.body.result.token);
    assert.equal(save.status, 200, save.body.error);
    assert.equal(save.body.draft.cards.length, 64);
  } finally {
    f.close();
  }
});

test("Only explicit publication lists a creator. Identity, selected socials and metadata follow the same snapshot", async () => {
  const f = fixture();
  try {
    let a = (await f.call("A", "create")).body,
      b = (await f.call("B", "create")).body;
    const send = async (who, current, operation, command) => {
      const response = await f.update(who, current, operation, command);
      assert.equal(
        response.status,
        200,
        JSON.stringify(response.body).slice(0, 150),
      );
      return response.body;
    };
    const get = (path) =>
      publicMemberProfile(new Request(origin + path), f.env, "", path);
    const directory = async () => (await get("/directory/")).text();
    const fields = {
      ...config("River", "river"),
      bio: "Walk the long way home.",
      theme: "system",
      accent: "lagoon",
      shareTitle: "River on foot",
      shareDescription: "A field journal",
      shareImage: "https://pictures.test/walk.png",
      shareAlt: "A map of the river",
      avatar: "https://pictures.test/avatar.png",
      avatarAlt: "River in a red jacket",
      banner: "https://pictures.test/banner.png",
      bannerAlt: "Tracks by the river",
      instagram: "https://www.instagram.com/river",
      mastodon: "https://fediverse.test/@river",
      customLabel: "Open <map>",
      customLink: "https://example.test/location",
      youtube: "https://youtu.be/trail",
      socialOrder: "customLink,mastodon,youtube",
    };
    a = await send("A", a, "config", fields);
    b = await send("B", b, "config", config("Moss", "moss"));
    assert.doesNotMatch(await directory(), /@river|@moss/);
    a = await send("A", a, "publish");
    assert.equal(a.listed, false);
    const publicPage = await get("/p/river/");
    assert.equal(publicPage.headers.get("x-robots-tag"), "noindex");
    const text = await publicPage.text();
    for (const value of [
      fields.bio,
      fields.bannerAlt,
      fields.avatarAlt,
      fields.shareDescription,
      fields.shareTitle,
      fields.shareAlt,
      "Open &lt;map&gt;",
    ])
      assert(text.includes(value), value);
    assert(
      text.indexOf(fields.customLink) < text.indexOf(fields.mastodon) &&
        text.indexOf(fields.mastodon) < text.indexOf(fields.youtube),
    );
    assert.doesNotMatch(text, /instagram.com/);
    assert.doesNotMatch(
      await (await get("/p/river/api/profile")).text(),
      /instagram.com/,
    );
    const exported = (await f.call("A", "export", { resource: a.resource }))
      .body;
    assert.equal(exported.config.instagram, fields.instagram);
    const review = await send("B", b, "restore-collection", {
      action: "review",
      mode: "replace",
      file: exported,
      omitUnavailable: false,
    });
    assert(review.result.changes.some((v) => v.label === "bio"));
    b = await send("B", b, "restore-collection", {
      action: "apply",
      mode: "replace",
      file: exported,
      omitUnavailable: false,
      expected: review.result.token,
    });
    assert.equal(b.draft.config.bio, fields.bio);
    b = await send("B", b, "config", {
      ...b.draft.config,
      handle: "moss",
      title: "Moss",
    });
    b = await send("B", b, "publish");
    assert.equal(b.listed, false);
    a = await send("A", a, "publish", { listInDirectory: true });
    assert.equal(a.listed, true);
    assert.match(await directory(), /@river/);
    assert.doesNotMatch(await directory(), /@moss|instagram|fediverse/);
    a = await send("A", a, "config", {
      title: "Future draft",
      bio: "Private trail journal.",
    });
    assert.doesNotMatch(await directory(), /Future draft/);
    assert.equal(a.hasUnpublishedChanges, true);
    assert.doesNotMatch(
      await (await get("/p/river/api/profile")).text(),
      /Private trail journal/,
    );
    a = await send("A", a, "publish", { listInDirectory: false });
    assert.equal(a.hasUnpublishedChanges, false);
    assert.doesNotMatch(await directory(), /@river/);
    assert.match(
      await (await get("/p/river/api/profile")).text(),
      /Private trail journal/,
    );
    a = await send("A", a, "publish", { listInDirectory: true });
    a = await send("A", a, "hide");
    assert.doesNotMatch(await directory(), /@river/);
    for (const bad of [
      { instagram: "https://other.test/a" },
      { customLink: "https://name:password@example.test/a" },
      { socialOrder: "youtube,youtube" },
      { accent: "url(no)" },
      { bio: "x".repeat(1001) },
    ])
      assert.notEqual((await f.update("A", a, "config", bad)).status, 200);
  } finally {
    f.close();
  }
});
