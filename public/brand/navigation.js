// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
"use strict";
// App-owned theme/gallery behaviour. Common launcher: /brand/launcher.js.
const theme = document.querySelector("#reader-theme");
const app = document.documentElement.dataset.app;
const key = document.documentElement.dataset.themeKey || app + ":reader-theme";
function themeLabel() {
    const control = theme;
    const dark = document.documentElement.dataset.theme !== "light";
    control.setAttribute("aria-label", "Dark theme");
    control.setAttribute("aria-pressed", String(dark));
    control.title = dark ? "Switch to light theme" : "Switch to dark theme";
}
themeLabel();
theme.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
        localStorage.setItem(key, next);
    }
    catch { }
    themeLabel();
});
const appearanceOptions = document.querySelectorAll("[data-collection-solid]");
if (appearanceOptions.length) {
    const appearanceKey = "showcase:collection-solid";
    const setAppearance = (solid) => {
        document.documentElement.toggleAttribute("data-collection-solid", solid);
        appearanceOptions.forEach((option) => option.setAttribute("aria-pressed", String(solid)));
    };
    try {
        setAppearance(localStorage.getItem(appearanceKey) === "true");
    }
    catch {
        setAppearance(false);
    }
    appearanceOptions.forEach((option) => {
        option.hidden = false;
        option.addEventListener("click", () => {
            const solid = option.getAttribute("aria-pressed") !== "true";
            setAppearance(solid);
            try {
                localStorage.setItem(appearanceKey, String(solid));
            }
            catch {
                // Keep the selected appearance on this page.
            }
        });
    });
}
const gallerySearch = document.querySelector("#gallery-search");
if (gallerySearch) {
    const items = [
        ...document.querySelectorAll("[data-gallery-item]"),
    ], unique = new Set(items.map((item) => item.dataset.galleryId ?? item)), type = document.querySelector("#gallery-type"), status = document.querySelector("#gallery-count"), empty = document.querySelector("#gallery-empty");
    // Search displayed content only. The same public category travels with a
    // pinned link in both placements. Nothing is sent or added to the URL.
    const fold = (text) => text
        .toLowerCase()
        .normalize("NFD")
        .replace(/(\p{Script=Latin})\p{M}+/gu, "$1");
    const index = items.map((item) => {
        // Separate each line of a profile card. A featured rank isn't part of the
        // title, site or description and must not change its search results.
        const copy = item.querySelector(".creator-link-copy");
        const words = copy
            ? Array.from(copy.children, (child) => child.textContent).join(" ")
            : item.textContent;
        return {
            item,
            text: fold((item.dataset.group ?? "") + " " + (words ?? "")),
        };
    });
    // Match only a displayed destination. Never follow a pasted link or
    // persist its credentials, query string or fragment in the history entry.
    function destination(value) {
        if (!/^https?:/i.test(value.trim()))
            return;
        try {
            const url = new URL(value);
            if (url.username || url.password)
                return;
            const path = url.origin + url.pathname;
            if (path === "https://www.youtube.com/playlist") {
                const lists = url.searchParams.getAll("list");
                if (lists.length === 1 && /^[a-zA-Z0-9_-]+$/.test(lists[0]))
                    return path + "?list=" + lists[0];
            }
            return path;
        }
        catch {
            return;
        }
    }
    function filterGallery() {
        const address = destination(gallerySearch.value);
        const query = fold(gallerySearch.value.trim()), terms = query.split(/\s+/), kind = type?.value || "";
        const shown = new Set();
        for (const { item, text } of index) {
            item.hidden = !((address
                ? item.querySelector("a.creator-link")?.href ===
                    address
                : terms.every((term) => text.includes(term))) &&
                (!kind || item.dataset.kind === kind));
            if (!item.hidden)
                shown.add(item.dataset.galleryId ?? item);
        }
        const count = shown.size;
        // Silence is the honest default: a count only means something once filtered.
        status.textContent =
            query || kind
                ? `${count} of ${unique.size} ${unique.size === 1 ? "item" : "items"} shown`
                : "";
        empty.hidden = items.length === 0 || count !== 0;
    }
    document.querySelector("#gallery-clear")?.addEventListener("click", () => {
        gallerySearch.value = "";
        if (type)
            type.value = "";
        gallerySearch.dispatchEvent(new Event("input", { bubbles: true }));
        gallerySearch.focus();
    });
    // Scope search and category to the current history entry. A shared URL
    // always opens the public profile without someone else's filters.
    const saved = window.history?.state?.showcaseFilter;
    if (typeof saved?.query === "string")
        gallerySearch.value = saved.query;
    // A playlist identifies a particular public card. Restore only from the
    // current page so a removed link cannot be recovered from history.
    if (typeof saved?.card === "string") {
        const href = items
            .find((item) => item.dataset.galleryId === saved.card)
            ?.querySelector("a.creator-link")?.href;
        if (href && destination(href)?.includes("?list="))
            gallerySearch.value = href;
    }
    if (type && (saved?.kind === "photo" || saved?.kind === "link"))
        type.value = saved.kind;
    const remember = () => {
        try {
            const state = window.history.state;
            if (state != null && (typeof state !== "object" || Array.isArray(state)))
                return;
            const next = { ...state };
            const typed = gallerySearch.value;
            const query = /^https?:/i.test(typed.trim())
                ? (destination(typed) ?? "")
                : typed;
            const kind = type?.value || "";
            if (query.includes("?list=") && /^https?:/i.test(typed.trim())) {
                const card = items.find((item) => item.querySelector("a.creator-link")?.href ===
                    query)?.dataset.galleryId;
                if (card || kind)
                    next.showcaseFilter = { card, kind };
                else
                    delete next.showcaseFilter;
            }
            else if (query || kind)
                next.showcaseFilter = { query, kind };
            else
                delete next.showcaseFilter;
            window.history.replaceState(next, "");
        }
        catch {
            // Filter the page even if the browser limits history writes.
        }
    };
    const update = () => {
        filterGallery();
        remember();
    };
    gallerySearch.addEventListener("input", update);
    gallerySearch.addEventListener("change", remember);
    gallerySearch.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" ||
            event.isComposing ||
            !gallerySearch.value.trim())
            return;
        const first = items
            .find((item) => !item.hidden)
            ?.querySelector("a.creator-link");
        if (!first)
            return;
        event.preventDefault();
        first.focus();
        first.scrollIntoView({ block: "center" });
    });
    type?.addEventListener("change", update);
    filterGallery();
}
