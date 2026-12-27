import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { creatorProfile } from "../src/creator-profile.ts";

test("featured games also appear in Games with their existing IDs and destinations", () => {
  const cards = ["Protocol 11", "Bubbles", "SHOALSHOT"].map((title, index) => ({
    id: "game-" + index,
    title,
    url: "https://example.test/game-" + index,
    group: "Games",
    pinned: true,
    icon: "heart",
  }));
  cards.push({
    id: "music",
    title: "Fictional music",
    url: "https://example.test/music",
    group: "Music",
    pinned: false,
    icon: "music",
  });
  const html = creatorProfile(
    { title: "Fictional profile", intro: "" },
    cards,
    "",
    "",
    "",
    "",
    (card) => card.url,
  );
  const games = html.match(
    /<section[^>]*id="links-games"[\s\S]*?<\/section>/,
  )?.[0];
  const featured = html.match(
    /<section[^>]*id="featured"[\s\S]*?<\/section>/,
  )?.[0];
  assert(html.indexOf('id="gallery-search"') >= 0);
  assert(html.indexOf('id="gallery-search"') < html.indexOf('id="featured"'));
  assert(games);
  assert(featured);
  assert.match(games, />3 links</);
  assert.match(html, /id="profile-sections" tabindex="-1"/);
  assert.equal(html.match(/href="#profile-sections"/g)?.length, 3);
  assert.equal(html.match(/class="creator-section-copy"/g)?.length, 3);
  assert.match(games, /aria-label="Copy link to Games section"/);
  assert.match(featured, /aria-label="Copy link to Featured section"/);
  for (const card of cards.slice(0, 3))
    for (const section of [games, featured]) {
      assert(section.includes('data-gallery-id="' + card.id + '"'));
      assert(section.includes('href="' + card.url + '"'));
      assert(section.includes(card.title));
      assert(section.includes('aria-label="Copy link to ' + card.title + '"'));
    }
  assert(!games.includes("Fictional music"));
  // Every section names itself with a symbol, and no two groups share one.
  const heading = (id) => html.match(new RegExp(`<h2 id="${id}">([\\s\\S]*?)</h2>`))?.[1] ?? "";
  const path = (id) => heading(id).match(/d="([^"]+)"/)?.[1];
  for (const id of ["featured-title", "links-games-title", "links-music-title"])
    assert.match(heading(id), /class="creator-section-symbol" aria-hidden="true"><svg/);
  assert(path("links-games-title"));
  assert.notEqual(path("links-games-title"), path("links-music-title"));
});

test("a profile without something to find offers no search, filter or dead jump link", () => {
  const html = (cards) =>
    creatorProfile(
      { title: "Fictional profile", intro: "" },
      cards,
      "",
      "",
      "",
      "",
      (card) => card.url,
    );
  const one = html([
    {
      id: "one",
      title: "One fictional link",
      url: "https://example.test/one",
      group: "Music",
      pinned: true,
      icon: "music",
    },
  ]);
  assert.match(one, /id="links-music"/);
  assert.doesNotMatch(one, /id="gallery-search"/);
  assert.doesNotMatch(one, /No links match/);
  const none = html([]);
  assert.doesNotMatch(none, /class="creator-jump"/);
  assert.doesNotMatch(none, /id="gallery-search"/);
  assert.doesNotMatch(none, /profile-sections|creator-section-copy/);
  assert.match(none, /No links published yet/);
});

test("actual gallery filter counts unique cards across featured and category views and handles no-match recovery", () => {
  const mountGallery = (items, history, kind) => {
    for (const item of items) item.querySelector ??= () => null;
    const handlers = {};
    const search = {
      value: "",
      addEventListener(type, fn) {
        handlers[type] = fn;
      },
    };
    const status = {},
      empty = {},
      noop = { addEventListener() {} };
    const dialog = {
      querySelector() {
        return noop;
      },
      querySelectorAll() {
        return [];
      },
      addEventListener() {},
      style: { setProperty() {} },
    };
    const theme = { setAttribute() {}, addEventListener() {} };
    const controls = {
      "#app-navigation": dialog,
      "[data-open-apps]": noop,
      "#reader-theme": theme,
      "#gallery-search": search,
      "#gallery-type": kind,
      "#gallery-count": status,
      "#gallery-empty": empty,
    };
    const document = {
      documentElement: { dataset: { app: "showcase", theme: "dark" } },
      querySelector(selector) {
        return controls[selector] ?? null;
      },
      querySelectorAll(selector) {
        return selector === "[data-gallery-item]" ? items : [];
      },
      addEventListener() {},
    };
    runInNewContext(
      readFileSync(
        new URL("../public/brand/navigation.js", import.meta.url),
        "utf8",
      ),
      { document, URL, window: { history, addEventListener() {} } },
    );
    return { handlers, search, status, empty, items };
  };
  const history = {
    state: { prior: 17 },
    replaceState(state, title, url) {
      assert.equal(url, undefined);
      this.state = state;
    },
  };
  const kind = { value: "", addEventListener(type, listener) { this[type] = listener; } };
  const cards = [
    { textContent: "Tour poster", dataset: { kind: "photo" } },
    { textContent: "Tour site", dataset: { kind: "link" } },
  ];
  const visit = mountGallery(cards, history, kind);
  visit.search.value = "Tour";
  visit.handlers.input();
  kind.value = "photo";
  kind.change();
  kind.value = "";
  const restored = mountGallery(cards, history, kind);
  assert.equal(restored.search.value, "Tour");
  assert.equal(kind.value, "photo");
  assert.equal(restored.status.textContent, "1 of 2 items shown");
  assert.equal(history.state.prior, 17);
  assert.equal(mountGallery(cards).search.value, "");
  kind.value = "";
  restored.search.value = "";
  restored.handlers.input();
  assert.deepEqual(Object.keys(history.state), ["prior"]);
  const address = mountGallery(["/mix", "/mixed", "/mix?id=2"].map(path=>({
    dataset:{kind:"link"},textContent:"Music",
    querySelector(selector){return selector==="a.creator-link"?{href:"https://example.test"+path}:null},
  })), history);
  address.search.value="https://EXAMPLE.test/mix?from=private#venue";
  address.handlers.input();
  assert.deepEqual(address.items.map(item=>item.hidden),[false,true,true]);
  assert.equal(history.state.showcaseFilter.query,"https://example.test/mix");
  address.search.value="https://name:pass@example.test/mix";
  address.handlers.input();
  assert.equal(history.state.showcaseFilter,undefined);
  const lists = ["alpha","beta"].map(galleryId=>({
    dataset:{galleryId,kind:"link"},textContent:"Music",
    querySelector(selector){return selector==="a.creator-link"?{href:"https://www.youtube.com/playlist?list="+galleryId}:null},
  }));
  const playlist = mountGallery(lists, history);
  playlist.search.value="https://www.youtube.com/playlist?list=beta&tracking=private#place";
  playlist.handlers.input();
  assert.deepEqual(lists.map(item=>item.hidden),[true,false]);
  assert.equal(history.state.showcaseFilter.card,"beta");
  assert.doesNotMatch(JSON.stringify(history.state),/private|place|list=/);
  assert.equal(mountGallery(lists,history).search.value,"https://www.youtube.com/playlist?list=beta");
  assert.equal(mountGallery(lists.slice(0,1),history).search.value,"");
  const profile = mountGallery([
    // The same card renders in Featured and again under Games.
    { textContent: "Fictional game", dataset: { galleryId: "one", kind: "link" } },
    { textContent: "Fictional game", dataset: { galleryId: "one", kind: "link" } },
    { textContent: "Fictional music", dataset: { galleryId: "two", kind: "link" } },
  ]);
  // The count only speaks once someone filters; an untouched gallery stays quiet.
  assert.equal(profile.status.textContent, "");
  assert.equal(profile.empty.hidden, true);
  profile.search.value = "game";
  profile.handlers.input();
  assert.equal(profile.status.textContent, "1 of 2 items shown");
  assert.equal(profile.items[0].hidden, false);
  assert.equal(profile.items[1].hidden, false);
  assert.equal(profile.items[2].hidden, true);
  let focussed = false;
  const ranked = mountGallery([{
    textContent: "Fictional RadioDJ setexample.test01",
    dataset: { galleryId: "track", group: "Music" },
    querySelector(selector) {
      if (selector === ".creator-link-copy")
        return { children: ["Fictional Radio", "DJ set", "example.test"].map(textContent => ({textContent})) };
      return { focus() { focussed=true; }, scrollIntoView() {} };
    },
  }]);
  for (const query of ["01", "radiodj", "setexample"]) {
    ranked.search.value = query;
    ranked.handlers.input();
    assert.equal(ranked.empty.hidden, false);
  }
  ranked.search.value = "radio dj";
  ranked.handlers.input();
  assert.equal(ranked.empty.hidden, true);
  ranked.handlers.keydown({key:"Enter", isComposing:true});
  assert.equal(focussed,false);
  ranked.handlers.keydown({key:"Enter", preventDefault() {}});
  assert.equal(focussed,true);
  const categories=mountGallery([
    { textContent:"Café Radio",dataset:{galleryId:"1",group:"Music"} },
    { textContent:"Café Radio",dataset:{galleryId:"1",group:"Music"} },
    { textContent:"Café Recorder",dataset:{galleryId:"2",group:"Projects"} },
  ]);
  categories.search.value="cafe   MUSIC";
  categories.handlers.input();
  assert.equal(categories.status.textContent,"1 of 2 items shown");
  assert.deepEqual(categories.items.map(item=>item.hidden), [false,false,true]);
  profile.search.value = "no match";
  profile.handlers.input();
  assert.equal(profile.status.textContent, "0 of 2 items shown");
  assert.equal(profile.empty.hidden, false);
  profile.search.value = "";
  profile.handlers.input();
  assert.equal(profile.status.textContent, "");
  assert.equal(profile.empty.hidden, true);
  // Existing layouts without a gallery ID still count each separate card.
  const collection = mountGallery([
    { textContent: "Fictional game", dataset: { kind: "link" } },
    { textContent: "Fictional game", dataset: { kind: "link" } },
    { textContent: "Fictional music", dataset: { kind: "link" } },
  ]);
  collection.search.value = "game";
  collection.handlers.input();
  assert.equal(collection.status.textContent, "2 of 3 items shown");
});

test("section links keep the published member path and discard the query and old fragment", async () => {
  const copied = [];
  const button = (id) => ({
    hidden: true,
    hasAttribute: () => false,
    setAttribute() {},
    removeAttribute() {},
    addEventListener(type, listener) { this[type] = listener; },
    closest: () => ({
      closest: () => ({ id }),
      querySelector: (selector) => selector === ".creator-section-status" ? {} : null,
    }),
  });
  const buttons = [button("featured"), button("links-games")];
  const run = (url) => runInNewContext(
    readFileSync(new URL("../public/brand/creator-profile.js", import.meta.url), "utf8"),
    {
      URL,
      window: { setTimeout() {}, clearTimeout() {} },
      navigator: { clipboard: { writeText: async (href) => copied.push(href) } },
      document: {
        querySelector: (selector) => selector.includes("[data-share-fallback]") ? { getAttribute: () => url } : null,
        querySelectorAll: (selector) => selector === ".creator-section-copy" ? buttons : [],
      },
    },
  );
  for (const invalid of ["", "invalid", "https://user:secret@example.test/", "http://example.test/"]) {
    run(invalid);
    assert(buttons.every((item) => item.hidden));
  }
  const published = "https://example.test/showcase/m/fictional";
  run(published + "?private=omit#old");
  for (const item of buttons) await item.click();
  assert.deepEqual(copied, [published + "#featured", published + "#links-games"]);
});
