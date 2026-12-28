import { escape } from "./common.ts";
import {visibleSocials} from "./profile-identity.ts";
import { icon, groupNames, groupIcons } from "./profile.ts";
// A view over the same authored cards and currently eligible provider items.
// No separate catalogue, fetch-on-click metadata or creator-specific rendering.
export function creatorProfile(
  config: Record<string, any>,
  cards: any[],
  base: string,
  share: string,
  tags: string,
  achievements: string,
  href: (card: any) => string,
  contribution: string,
  usage = false,
) {
  const image = (value: unknown) => {
    try {
      const u = new URL(String(value));
      return u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        u.href.length <= 2048 &&
        /^[a-zA-Z0-9.:/\[\]-]+$/.test(u.origin)
        ? u.href
        : "";
    } catch {
      return "";
    }
  };
  config = {
    ...config,
    avatar: image(config.avatar),
    banner: image(config.banner),
  };
  const featured = cards.filter((card) => card.pinned).slice(0, 8);
  // Featured is a shortcut view; every eligible card still belongs in its category.
  const groups = [...groupNames, "Other links"]
    .map((name) => ({
      name,
      id: "links-" + name.toLowerCase().replaceAll(" ", "-"),
      cards: cards.filter((card) => (card.group || "Other links") === name),
    }))
    .filter((group) => group.cards.length);
  const sectionHeading = (name: string, id: string, total: number, noun: string) =>
    `<div class="creator-section-title">
      <h2 id="${id}-title"><span class="creator-section-symbol" aria-hidden="true">${icon(groupIcons[name] ?? "link")}</span>${name}</h2>
      <span>${total} ${noun}${total === 1 ? "" : "s"}</span>
      <div class="creator-section-tools">
        <button type="button" class="creator-section-copy" aria-label="Copy link to ${name} section" title="Copy link to ${name} section" hidden>${icon("link")}<span>Copy section link</span></button>
        <a href="#profile-sections" aria-label="Back to sections" title="Back to sections">${icon("arrow")}</a>
      </div>
      <output class="creator-section-status"></output>
    </div>`;
  const link = (card: any, feature = false, index = 0) =>
    `<article data-gallery-item data-gallery-id="${escape(card.id)}" data-group="${escape(card.group || "Other links")}" data-kind="${card.provider ? "photo" : "link"}"><a class="creator-link ${feature ? "creator-pick" : ""}" href="${escape(href(card))}" rel="noopener noreferrer"${usage ? ` data-usage-card="${escape(card.id)}"` : ""}>${card.image ? `<img class="creator-link-image" src="${escape(card.image)}" alt="" width="96" height="96" loading="lazy">` : `<span class="creator-link-icon">${icon(card.icon)}</span>`}<span class="creator-link-copy"><strong>${escape(card.title)}</strong>${card.description ? `<span>${escape(card.description)}</span>` : ""}<small>${escape(new URL(card.url).hostname)}</small></span><span class="creator-link-end">${feature ? `<span class="pick-number">${String(index + 1).padStart(2, "0")}</span>` : ""}${icon("arrow")}</span></a><button class="creator-copy" type="button" aria-label="Copy link to ${escape(card.title)}" title="Copy link" hidden><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2"/></svg></button><span class="creator-copy-status" role="status"></span></article>`;
  const socials = visibleSocials(config).map(({href,label})=>`<a href="${escape(href)}" rel="me noopener noreferrer">${escape(label)}${icon("arrow")}</a>`).join("");
  return `<section class="creator-hero" aria-labelledby="profile-title">${config.banner ? `<img class="creator-banner" src="${escape(config.banner)}" alt="${escape(config.bannerAlt||"")}" width="1500" height="500" fetchpriority="high">` : ""}<div class="creator-identity${config.banner ? "" : " creator-identity--bare"}">${config.avatar ? `<img class="creator-avatar" src="${escape(config.avatar)}" alt="${escape(config.avatarAlt||config.title)}" width="400" height="400">` : ""}<div class="creator-heading"><h1 id="profile-title">${escape(config.title)}</h1>${config.handle ? `<p class="creator-handle">@${escape(config.handle)}</p>` : ""}</div><p class="creator-bio">${escape(config.intro)}</p>${config.bio?`<p class="profile-story">${escape(config.bio)}</p>`:""}${socials ? `<nav class="profile-social" aria-label="Profile links">${socials}</nav>` : ""}${share}<p class="small creator-device">${cards.length ? "Open or copy links" : "Browse this profile"} on your phone or desktop. Only the owner can edit this profile.</p></div></section>${featured.length || groups.length ? `<div class="creator-browse" id="profile-sections" tabindex="-1">${cards.length > 1 ? `<div class="creator-search collection-material"><div class="collection-find"><label><input aria-label="Search links" enterkeyhint="search" id="gallery-search" type="search" placeholder="Title, category or site…" autocomplete="off"></label><button type="button" class="secondary" data-collection-solid title="Use solid backgrounds" aria-label="Solid backgrounds" aria-pressed="false" hidden>Solid</button></div><p id="gallery-count" class="small" role="status" aria-live="polite"></p><p id="gallery-empty" hidden>No links match. <button type="button" id="gallery-clear" class="secondary">Show all links</button></p></div>` : ""}<nav class="creator-jump" aria-label="Explore this profile">${featured.length ? '<a href="#featured">Featured</a>' : ""}${groups.map((group) => `<a href="#${group.id}">${group.name}</a>`).join("")}</nav></div>` : ""}${featured.length ? `<section class="creator-section" id="featured" aria-labelledby="featured-title">${sectionHeading("Featured", "featured", featured.length, "pick")}<div class="creator-featured">${featured.map((card, index) => link(card, true, index)).join("")}</div></section>` : ""}${contribution}${groups.map((group) => `<section class="creator-section" id="${group.id}" aria-labelledby="${group.id}-title">${sectionHeading(group.name, group.id, group.cards.length, "link")}<div class="creator-links">${group.cards.map((card) => link(card)).join("")}</div></section>`).join("")}${!cards.length ? '<p class="creator-empty">No links published yet.</p>' : ""}${tags}${achievements}<div class="creator-owner"><a href="${base}/owner">Manage this profile ${icon("arrow")}</a></div><script type="module" src="${base}/brand/creator-profile.js"></script>`;
}
