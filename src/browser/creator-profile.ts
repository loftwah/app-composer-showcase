// Search keeps the visible section navigation in sync, including all-no-match.
const search = document.querySelector<HTMLInputElement>("#gallery-search")!;
if (search) {
  const sections = [
    ...document.querySelectorAll<HTMLElement>(".creator-section"),
  ];
  const reconcile = () => {
    for (const section of sections) {
      const visible = [
        ...section.querySelectorAll<HTMLElement>("[data-gallery-item]"),
      ].filter((item) => !item.hidden).length;
      section.hidden = visible === 0;
      const count = section.querySelector(".creator-section-title > span");
      if (count) {
        const noun = section.id === "featured" ? "pick" : "link";
        count.textContent = `${visible} ${noun}${visible === 1 ? "" : "s"}`;
      }
      const jump = document.querySelector<HTMLElement>(
        '.creator-jump a[href="#' + section.id + '"]',
      )!;
      if (jump) {
        jump.hidden = section.hidden;
        if (jump.dataset) jump.dataset.matches = String(visible);
      }
    }
  };
  // The shared navigation installs the item filter before this module runs.
  search.addEventListener("input", reconcile);
  reconcile();
  // A Back or Forward navigation can return to a section hidden by search.
  const revealTarget = () => {
    const target = sections.find(
      (section) => "#" + section.id === location.hash,
    );
    if (!target?.hidden) return;
    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles: true }));
    target.scrollIntoView({ block: "start" });
  };
  window.addEventListener("hashchange", revealTarget);
  window.addEventListener("pageshow", revealTarget);
  revealTarget();
}

// Copy the resolved public anchor, including the current Guestbook mount.
// Do not open the destination or count a copy as a visit.
for (const button of document.querySelectorAll<HTMLButtonElement>(
  ".creator-copy",
)) {
  const card = button.closest("article")!;
  const link = card.querySelector<HTMLAnchorElement>("a.creator-link")!;
  const status = card.querySelector<HTMLElement>(".creator-copy-status")!;
  enableCopy(button, card, status, link.href, "Link copied");
}

// The publication sets its public address, including the member path or mount.
// Never transfer a visitor's query, filter text or current fragment.
const published = document
  .querySelector<HTMLInputElement>(
    ".profile-share [data-share-fallback] input[readonly]",
  )
  ?.getAttribute("value");
if (published && URL.canParse(published)) {
  const url = new URL(published);
  if (url.protocol === "https:" && !url.username && !url.password) {
    url.search = "";
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      ".creator-section-copy",
    )) {
      const heading = button.closest<HTMLElement>(".creator-section-title")!;
      url.hash = heading.closest<HTMLElement>(".creator-section")!.id;
      enableCopy(
        button,
        heading,
        heading.querySelector<HTMLElement>(".creator-section-status")!,
        url.href,
        "Full section link copied",
      );
    }
  }
}

function enableCopy(
  button: HTMLButtonElement,
  container: HTMLElement,
  status: HTMLElement,
  href: string,
  success: string,
) {
  let reset: number | undefined;
  button.hidden = false;
  button.addEventListener("click", async () => {
    if (button.hasAttribute("aria-busy")) return;
    button.setAttribute("aria-busy", "true");
    window.clearTimeout(reset);
    status.textContent = "";
    container.querySelector(".creator-address")?.remove();
    try {
      await navigator.clipboard.writeText(href);
      status.textContent = success;
      reset = window.setTimeout(() => {
        status.textContent = "";
      }, 2000);
    } catch {
      const label = document.createElement("label");
      label.className = "creator-address";
      label.textContent = "Copy the selected address";
      const address = document.createElement("input");
      address.readOnly = true;
      address.value = href;
      label.append(address);
      container.append(label);
      address.focus();
      address.select();
      address.addEventListener("blur", () => label.remove(), { once: true });
    } finally {
      button.removeAttribute("aria-busy");
    }
  });
}
