globalThis.BUILD_SHA = "a".repeat(40);
globalThis.MANIFEST = { id: "showcase" };
import { fixture } from "./restore-fixture.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
test("real owner export, unauthorised denial and atomic standalone replay reject a late edit", async () => {
  const a = fixture(),
    b = fixture();
  try {
    a.sqlite
      .prepare(
        "INSERT INTO cards(id,title,url,position,status) VALUES(?,?,?,?,?)",
      )
      .run(
        crypto.randomUUID(),
        "Old path",
        "https://example.com/guide",
        0,
        "published",
      );
    const file = (await a.call()).body;
    const review = {
      action: "review",
      mode: "replace",
      file,
      omitUnavailable: false,
    };
    assert.equal((await b.call(review, "wrong")).status, 401);
    const inspected = await b.call(review);
    assert.equal(inspected.status, 200, JSON.stringify(inspected));
    const apply = {
      ...review,
      action: "apply",
      expected: inspected.body.review.token,
    };
    b.race(() =>
      b.sqlite.exec(
        "INSERT INTO settings VALUES('config','{\"title\":\"Interleaved\"}')",
      ),
    );
    assert.equal((await b.call(apply)).status, 409);
    b.race(() => {});
    const changed = (await b.call()).body;
    assert.equal(changed.config.title, "Interleaved");
    assert.equal(changed.cards.length, 0);
    assert.equal((await b.call(apply)).status, 409);
    const fresh = (await b.call(review, "fictional", "/showcase")).body.review;
    assert.equal(
      (await b.call({ ...apply, expected: fresh.token })).status,
      409,
    );
    const saved = await b.call(
      { ...apply, expected: fresh.token },
      "fictional",
      "/showcase",
    );
    assert.equal(saved.status, 200, JSON.stringify(saved));
    assert.deepEqual((await b.call()).body.cards, file.cards);
    assert.equal(
      (
        await b.call(
          { ...apply, expected: fresh.token },
          "fictional",
          "/showcase",
        )
      ).status,
      409,
    );
  } finally {
    a.sqlite.close();
    b.sqlite.close();
  }
});
