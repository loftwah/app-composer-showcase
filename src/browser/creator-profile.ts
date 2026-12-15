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
      if (jump) jump.hidden = section.hidden;
    }
  };
  // The shared navigation installs the item filter before this module runs.
  search.addEventListener("input", reconcile);
  reconcile();
}

// Copy the resolved public anchor, including the current Guestbook mount.
// Do not open the destination or count a copy as a visit.
for (const button of document.querySelectorAll<HTMLButtonElement>(
  ".creator-copy",
)) {
  const card = button.closest("article")!;
  const link = card.querySelector<HTMLAnchorElement>("a.creator-link")!;
  const status = card.querySelector<HTMLElement>(".creator-copy-status")!;
  let reset: number | undefined;
  button.hidden = false;
  button.addEventListener("click", async () => {
    if (button.hasAttribute("aria-busy")) return;
    button.setAttribute("aria-busy", "true");
    window.clearTimeout(reset);
    status.textContent = "";
    card.querySelector(".creator-address")?.remove();
    try {
      await navigator.clipboard.writeText(link.href);
      status.textContent = "Link copied";
      reset = window.setTimeout(() => {
        status.textContent = "";
      }, 2000);
    } catch {
      const label = document.createElement("label");
      label.className = "creator-address";
      label.textContent = "Copy the selected address";
      const address = document.createElement("input");
      address.readOnly = true;
      address.value = link.href;
      label.append(address);
      card.append(label);
      address.focus();
      address.select();
      address.addEventListener("blur", () => label.remove(), { once: true });
    } finally {
      button.removeAttribute("aria-busy");
    }
  });
}
