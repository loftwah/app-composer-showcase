// Run after pnpm check with PLAYWRIGHT_MODULE pointing at a local Playwright.
import { fixture } from "./restore-fixture.mjs";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "../src/worker.ts";
globalThis.BUILD_SHA = "a".repeat(40);
globalThis.MANIFEST = { id: "showcase", contract: 1, dataVersion: 1 };
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE);
for (const [engine, width, theme, base] of [
  [chromium, 1440, "light", ""],
  [webkit, 390, "dark", "/showcase"],
  [chromium, 390, "light", ""],
  [webkit, 1240, "dark", ""],
]) {
  const a = fixture(),
    b = fixture();
  const browser = await engine.launch();
  try {
    a.sqlite
      .prepare(
        "INSERT INTO cards(id,title,url,position,status) VALUES(?,?,?,?,?)",
      )
      .run(
        crypto.randomUUID(),
        "Trail journal",
        "https://example.org/trail",
        0,
        "published",
      );
    const file = (await a.call()).body;
    const page = await browser.newPage({
      viewport: { width, height: 910 },
      colorScheme: theme,
      hasTouch: width === 390,
      reducedMotion: "reduce",
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    const origin = b.env.PUBLIC_ORIGIN;
    await page.route("**/*", async (r) => {
      const req = r.request(),
        url = new URL(req.url());
      if (url.origin !== origin) return r.abort();
      const path = url.pathname.slice(base.length);
      if (/^\/brand\/[a-z0-9-]+\.m?js$/.test(path)) {
        try {
          return await r.fulfill({
            contentType: "text/javascript",
            body: readFileSync(new URL("../public" + path, import.meta.url)),
          });
        } catch {
          return r.abort();
        }
      }
      if (
        ![
          "/owner",
          "/api/restore-collection",
          "/api/profile-settings",
          "/api/config",
          "/api/tags",
          "/api/achievements",
          "/",
        ].includes(path)
      )
        return r.abort();
      const response = await worker.fetch(
        new Request(req.url(), {
          method: req.method(),
          headers: {
            Authorization: "Bearer fictional",
            "Content-Type": "application/json",
            Origin: origin,
          },
          body: req.postData() ?? undefined,
        }),
        b.env,
        { waitUntil() {} },
      );
      await r.fulfill({
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: Buffer.from(await response.arrayBuffer()),
      });
    });
    await page.goto(origin + base + "/owner");
    await page.evaluate(
      (value) => (document.documentElement.dataset.theme = value),
      theme,
    );
    const panel = page.locator("#restore-collection");
    await panel.locator("summary").click();
    await panel.locator("input[type=file]").setInputFiles({
      name: "fictional.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(file)),
    });
    await panel.locator("[data-review]").click();
    await panel.locator("[data-apply]").waitFor();
    await panel.locator("details summary").first().click();
    assert.match(await panel.innerText(), /Trail journal/);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    if (process.env.REVIEW)
      await page.screenshot({
        path: process.env.REVIEW + theme + "-" + width + ".png",
      });
    await panel.locator("[data-apply]").click();
    await page.locator("#cards").filter({ hasText: "Trail journal" }).waitFor();
    assert.equal((await b.call()).body.cards[0].id, file.cards[0].id);
    const studio = page.locator("#profile-portability");
    const title = page.locator("#config [name=title]");
    async function importTitle(name) {
      await studio.locator("summary").click();
      const settings = await studio
        .locator("a[download]")
        .evaluate(async (link) => (await fetch(link.href)).json());
      settings.config.title = name;
      await studio.locator("input[type=file]").setInputFiles({
        name: "profile.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(settings)),
      });
      await studio.locator("[type=submit]").click();
      await studio.locator("[data-apply-settings]").click();
      await studio
        .locator("[data-portability-status]")
        .filter({ hasText: "Profile settings applied" })
        .waitFor();
      assert.equal(await title.inputValue(), name);
    }
    async function saveTitle(name) {
      await title.fill(name);
      const [response] = await Promise.all([
        page.waitForResponse((response) =>
          response.url().endsWith("/api/config"),
        ),
        page.locator("#config button").click(),
      ]);
      return response.status();
    }
    await importTitle("Spring walk");
    const [status] = await Promise.all([
      saveTitle("Summer walk"),
      page.waitForEvent("load"),
    ]);
    assert.equal(status, 200);
    assert.equal((await b.call()).body.config.title, "Summer walk");

    // Another editor changes a field the portable settings file does not own.
    b.sqlite
      .prepare(
        "UPDATE settings SET value=json_set(value,'$.bio',?) WHERE id='config'",
      )
      .run("A newer biography");
    await importTitle("Winter walk");
    assert.equal(await saveTitle("Stale edit"), 409);
    const final = (await b.call()).body;
    assert.equal(final.config.title, "Winter walk");
    assert.equal(final.config.bio, "A newer biography");
    assert.equal(final.cards[0].id, file.cards[0].id);
    for (const [kind, key] of [
      ["tag", "label"],
      ["achievement", "title"],
    ]) {
      const form = page.locator("#" + kind + "-editor");
      const save = form.locator("[type=submit]");
      const name = "Field notes";
      await form.locator("[name=" + key + "]").fill(name);
      // A single activation must commit the draft even while the field has focus.
      if (width === 390) await save.tap();
      else await save.click();
      const item = page
        .locator("[data-" + kind + "]")
        .filter({ hasText: name });
      await item.filter({ hasText: "draft" }).waitFor();
      assert.equal((await b.call()).body[kind + "Collection"].items.length, 1);
      await form.locator("[name=status]").selectOption("published");
      assert.equal(await save.innerText(), "Save published changes");
      if (width === 390) await save.tap();
      else await save.click();
      await item.filter({ hasText: "published" }).waitFor();
      const items = (await b.call()).body[kind + "Collection"].items;
      assert.equal(items.length, 1);
      assert.equal(items[0].status, "published");
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), width, theme, base || "/", "restored");
  } finally {
    a.sqlite.close();
    b.sqlite.close();
    await browser.close();
  }
}
