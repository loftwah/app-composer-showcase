// Generated from checked TypeScript; edit src/browser or src/publisher.mts. MIT.
// This control stays under the same editor mutation lock as the card forms.
import { record } from "./studio-dom.js";
export function setupRestore({ lock, request }, dirty) {
    const panel = document.querySelector("#restore-collection");
    if (!panel)
        return;
    const file = panel.querySelector("input[type=file]");
    const mode = panel.querySelector("select");
    const omit = panel.querySelector("[name=omit]");
    const status = panel.querySelector("[role=status]");
    const list = panel.querySelector("[data-changes]");
    const apply = panel.querySelector("[data-apply]");
    const clear = panel.querySelector("[data-clear]");
    const review = panel.querySelector("[data-review]");
    let expected = "", generation = 0;
    const reset = () => {
        generation++;
        expected = "";
        apply.hidden = true;
        list.replaceChildren();
        status.textContent = "";
    };
    panel.addEventListener("change", reset);
    clear.onclick = () => {
        reset();
        file.value = "";
        file.focus();
    };
    panel.ontoggle = () => {
        if (!panel.open) {
            reset();
            file.value = "";
        }
    };
    const run = async (save) => {
        const picked = file.files?.[0];
        if (!picked || !picked.size || picked.size > 1000000) {
            status.textContent = "Choose a collection JSON file up to 1 MB.";
            return;
        }
        if (save && dirty()) {
            status.textContent = "Save or discard your other edits first.";
            return;
        }
        if (save &&
            (!expected ||
                !confirm("Apply these changes to the live collection? Published items will be visible immediately.")))
            return;
        const unlock = lock();
        if (!unlock)
            return;
        const token = expected;
        reset();
        const ticket = generation;
        status.textContent = save
            ? "Saving the collection…"
            : "Checking the file against saved items…";
        try {
            const input = JSON.parse(await picked.text());
            if (ticket !== generation)
                return;
            const result = await request("/api/restore-collection", {
                action: save ? "apply" : "review",
                mode: mode.value,
                omitUnavailable: omit.checked,
                file: input,
                ...(save ? { expected: token } : {}),
            });
            if (save) {
                if (result.restored !== true)
                    throw Error("Save not confirmed. Reload the collection before another review.");
                unlock();
                location.reload();
                return;
            }
            if (ticket !== generation)
                return;
            const data = record(result.review);
            if (typeof data.token !== "string" ||
                !Array.isArray(data.changes) ||
                !Array.isArray(data.held) ||
                !Array.isArray(data.retained))
                throw Error("The review is incomplete.");
            const label = (count, name) => count + " " + name + (count === 1 ? "" : "s");
            status.textContent = [
                label(data.changes.length, "change"),
                label(data.cards, "link") + " (" + data.publicCards + " marked public)",
                label(data.tags, "tag"),
                label(data.milestones, "milestone"),
                data.retained.length ? data.retained.length + " matching IDs kept" : "",
                data.held.length
                    ? "Unavailable Guestbook references: " +
                        data.held.length +
                        (omit.checked
                            ? ". Omitted."
                            : ". Connect the source or omit these and review again.")
                    : "",
            ]
                .filter(Boolean)
                .join(" · ");
            for (const row of data.changes) {
                const item = record(row), line = document.createElement("details"), title = document.createElement("summary"), before = document.createElement("p"), after = document.createElement("p");
                title.textContent =
                    (item.change === "add"
                        ? "Add"
                        : item.change === "change"
                            ? "Change"
                            : "Remove") +
                        " " +
                        String(item.kind).toLowerCase() +
                        " · " +
                        item.label;
                before.textContent = "Saved · " + (item.before || "None");
                after.textContent = "Proposed · " + (item.after || "None");
                line.append(title, before, after);
                list.append(line);
            }
            expected = data.token;
            apply.hidden = data.ready !== true;
        }
        catch (e) {
            if (ticket === generation)
                status.textContent =
                    e instanceof SyntaxError
                        ? "Choose a valid collection JSON file."
                        : e instanceof Error
                            ? e.message
                            : "Reload and review again.";
        }
        finally {
            unlock();
        }
    };
    review.onclick = () => void run(false);
    apply.onclick = () => void run(true);
}
