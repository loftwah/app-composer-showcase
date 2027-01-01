// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
for (const container of document.querySelectorAll(".profile-share")) {
    if (container.hasAttribute("data-share-events"))
        continue;
    container.setAttribute("data-share-events", "");
    container.addEventListener("page-share:success", (event) => {
        if (event.target !== container || !(event instanceof CustomEvent))
            return;
        const method = event.detail?.method;
        if (method === "copy" || method === "native")
            container.dispatchEvent(new CustomEvent("linkarooie:share", {
                bubbles: true,
                detail: { method },
            }));
    });
}
// Enable local events before the shared controller attaches its handlers.
await import("./page-share.mjs");
export {};
