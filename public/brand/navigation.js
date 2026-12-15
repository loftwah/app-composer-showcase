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
    function filterGallery() {
        const query = fold(gallerySearch.value.trim()), terms = query.split(/\s+/), kind = type?.value || "";
        const shown = new Set();
        for (const { item, text } of index) {
            item.hidden = !(terms.every((term) => text.includes(term)) &&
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
    gallerySearch.addEventListener("input", filterGallery);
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
    type?.addEventListener("change", filterGallery);
    filterGallery();
}
