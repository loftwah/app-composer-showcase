// Run with PLAYWRIGHT_MODULE pointing to a local installation.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "../src/worker.ts";
import { fixture } from "./restore-fixture.mjs";

globalThis.BUILD_SHA = "a".repeat(40);
globalThis.MANIFEST = { id: "showcase", contract: 1, dataVersion: 1 };
const { chromium, webkit } = await import(process.env.PLAYWRIGHT_MODULE);
for (const [engine, width, base] of [
  [chromium, 1440, ""],
  [webkit, 390, "/showcase"],
]) {
  const browser = await engine.launch();
  const { sqlite, env } = fixture();
  try {
    for (const name of ["0003_member_profiles.sql", "0004_usage.sql"])
      sqlite.exec(
        readFileSync(new URL("../migrations/" + name, import.meta.url), "utf8"),
      );
    const origin = env.PUBLIC_ORIGIN;
    for (const enabled of [false, true]) {
      sqlite
        .prepare("UPDATE usage_settings SET enabled=? WHERE id=1")
        .run(+enabled);
      const page = await browser.newPage({
        viewport: { width, height: 900 },
        hasTouch: width < 500,
      });
      page.setDefaultTimeout(5000);
      const errors = [],
        posts = [],
        scripts = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.addInitScript(() => {
        window.events = [];
        window.shares = [];
        window.beacons = [];
        for (const name of ["linkarooie:share", "page-share:success"])
          document.addEventListener(name, (e) =>
            window.events.push([name, e.detail]),
          );
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: async (url) => {
              if (window.outcome === "deny") throw new Error("denied");
              window.shares.push(url);
            },
          },
        });
        Object.defineProperty(navigator, "share", {
          value: async ({ url }) => {
            if (window.outcome === "abort")
              throw new DOMException("cancel", "AbortError");
            if (window.outcome === "deny") throw new Error("denied");
            window.shares.push(url);
          },
        });
        Object.defineProperty(navigator, "sendBeacon", {
          value: (url, body) => {
            if (window.outcome === "fallback") return false;
            window.beacons.push([url, body]);
            return true;
          },
        });
      });
      await page.route("**/*", async (route) => {
        const req = route.request(),
          url = new URL(req.url());
        if (url.origin !== origin) return route.abort();
        const path = url.pathname.slice(base.length);
        if (path === "/" && req.isNavigationRequest()) {
          const res = await worker.fetch(new Request(url), env, {
            waitUntil() {},
          });
          return route.fulfill({
            status: res.status,
            headers: Object.fromEntries(res.headers),
            body: await res.text(),
          });
        }
        if (/^\/brand\/[a-z0-9-]+\.m?js$/.test(path)) {
          scripts.push(path);
          return route.fulfill({
            contentType: "text/javascript",
            body: readFileSync(new URL("../public" + path, import.meta.url)),
          });
        }
        if (req.method() === "POST") {
          posts.push([req.url(), req.postDataJSON()]);
          return route.fulfill({ status: 204 });
        }
        return route.abort();
      });
      await page.goto(origin + base + "/?private=do-not-copy#form");
      const act = async (selector, outcome) => {
        await page.evaluate((value) => (window.outcome = value), outcome);
        const button = page.locator(selector);
        if (width < 500) await button.tap();
        else await button.click();
        await page.locator(selector + ":enabled").waitFor();
      };
      await act("[data-share-profile]", "abort");
      assert(await page.locator("[data-share-fallback]").isHidden());
      await act("[data-share-profile]", "deny");
      await act("[data-copy-profile]", "deny");
      assert(await page.locator("[data-share-fallback]").isVisible());
      assert.deepEqual(await page.evaluate(() => window.events), []);
      await act("[data-copy-profile]", "ok");
      assert(await page.locator("[data-share-fallback]").isHidden());
      await act("[data-share-profile]", "fallback");
      if (enabled) await page.waitForLoadState("networkidle");
      const { shares, events, beacons } = await page.evaluate(async () => ({
        shares: window.shares,
        events: window.events,
        beacons: await Promise.all(
          window.beacons.map(async ([url, body]) => [
            url,
            JSON.parse(await body.text()),
          ]),
        ),
      }));
      assert.equal(shares.length, 2);
      assert.equal(shares[0], shares[1]);
      assert.equal(new URL(shares[0]).pathname, base + "/");
      assert.match(new URL(shares[0]).search, /^\?share=[0-9a-f]{16}$/);
      assert.equal(new URL(shares[0]).hash, "");
      for (const name of ["linkarooie:share", "page-share:success"])
        assert.deepEqual(
          events.filter(([type]) => name === type).map(([, detail]) => detail),
          [{ method: "copy" }, { method: "native" }],
        );
      const endpoint = origin + base + "/api/usage/action";
      assert.deepEqual(
        beacons,
        enabled ? [[endpoint, { kind: "share_action", method: "copy" }]] : [],
      );
      assert.deepEqual(
        posts,
        enabled ? [[endpoint, { kind: "share_action", method: "native" }]] : [],
      );
      assert.equal(scripts.includes("/brand/usage-beacon.js"), enabled);
      for (const module of ["profile-share.js", "page-share.mjs"])
        assert.equal(scripts.filter((x) => x === "/brand/" + module).length, 1);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(engine.name(), width, "usage", enabled, "passed");
    }
  } finally {
    sqlite.close();
    await browser.close();
  }
}
