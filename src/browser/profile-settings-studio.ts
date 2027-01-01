import {
  type ProfileValues,
  type ProfileSettingKey,
} from "./profile-settings-fields.mjs";
import {
  field,
  failure,
  record,
  type ValueControl,
  type StudioServices,
} from "./studio-dom.js";
// Files remain transient data. Never execute modules, fetch destinations or
// persist private profile settings in browser storage.
const labels = {
  title: "Profile name",
  intro: "Introduction",
  theme: "Theme",
  layout: "Layout",
  handle: "Handle",
  website: "Website",
  github: "GitHub",
  bluesky: "Bluesky",
  linkedin: "LinkedIn",
};
const keys = Object.keys(labels) as ProfileSettingKey[],
  supported = (value: unknown): value is ProfileValues =>
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every(
      (key) =>
        Object.hasOwn(value, key) &&
        typeof (value as Record<string, unknown>)[key] === "string",
    );
export function setupProfileSettings({
  base,
  lock,
  isBusy,
  registerDraft,
}: Pick<StudioServices, "base" | "lock" | "isBusy"> & {
  registerDraft: (check: () => boolean) => void;
}) {
  const studio = document.querySelector<HTMLElement>("#profile-portability")!,
    configForm = document.querySelector<HTMLFormElement>("#config")!;
  if (!studio || !configForm) return;
  const form = studio.querySelector<HTMLFormElement>("form")!,
    input = field(form, "file") as HTMLInputElement,
    comparison = studio.querySelector<HTMLElement>(
      "[data-settings-comparison]",
    )!,
    diff = studio.querySelector<HTMLElement>("[data-settings-diff]")!,
    apply = studio.querySelector<HTMLButtonElement>("[data-apply-settings]")!,
    cancel = studio.querySelector<HTMLButtonElement>("[data-cancel-settings]")!,
    status = studio.querySelector<HTMLElement>("[data-portability-status]")!;
  const formKeys = [...configForm.elements]
    .filter(
      (control): control is ValueControl =>
        control instanceof HTMLInputElement ||
        control instanceof HTMLSelectElement ||
        control instanceof HTMLTextAreaElement,
    )
    .filter((control) => control.name)
    .map((control) => control.name);
  const formValues = () =>
    Object.fromEntries(
      formKeys.map((key) => [key, field(configForm, key).value]),
    );
  let formBaseline = JSON.stringify(formValues()),
    file: unknown = null,
    review: {
      before: ProfileValues;
      after: ProfileValues;
      changedFields: ProfileSettingKey[];
    } | null = null,
    needsReview = true;
  configForm.addEventListener("linkarooie:settings-saved", (event) => {
    const { submitted: sent, saved: confirmed } = record(
      (event as CustomEvent<unknown>).detail ?? {},
    );
    if (!sent || !confirmed) return;
    const submitted = record(sent),
      saved = record(confirmed);
    const known = Object.fromEntries(formKeys.map((key) => [key, saved[key]]));
    if (!formKeys.every((key) => typeof known[key] === "string")) return;
    // Preserve any edit made while the ordinary request was pending. Advance
    // only confirmed saved values, including the server's normalization.
    for (const key of formKeys) {
      const control = field(configForm, key);
      if (control.value === submitted[key]) control.value = String(known[key]);
    }
    formBaseline = JSON.stringify(known);
  });
  registerDraft(
    () =>
      configForm.dataset.saving === "true" ||
      JSON.stringify(formValues()) !== formBaseline,
  );
  registerDraft(
    () =>
      input.files!.length > 0 &&
      (needsReview || !!review?.changedFields.length),
  );
  const show = (message: string) => {
    status.textContent = message;
  };
  const state = () => {
    apply.disabled =
      isBusy() || needsReview || !review || review.changedFields.length === 0;
  };
  const reset = () => {
    file = null;
    review = null;
    needsReview = true;
    comparison.hidden = true;
    diff.replaceChildren();
    state();
  };
  input.addEventListener("change", () => {
    reset();
    show(
      input.files!.length
        ? "Review the selected file before applying it."
        : "Choose a settings file to review.",
    );
  });
  cancel.addEventListener("click", () => {
    if (isBusy()) return;
    reset();
    input.value = "";
    show("Review closed.");
    input.focus();
  });
  async function request(command: unknown): Promise<Record<string, unknown>> {
    const response = await fetch(base + "/api/profile-settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(command),
      signal: AbortSignal.timeout(15000),
    });
    const text = await response.text();
    if (text.length > 65536)
      throw Error(
        "The response could not be read. Review the saved settings before continuing.",
      );
    const value = record(JSON.parse(text));
    if (!response.ok)
      throw Error(
        typeof value.error === "string"
          ? value.error
          : "The request could not be confirmed. Review the saved settings before continuing.",
      );
    return value;
  }
  const render = () => {
    diff.replaceChildren();
    for (const key of review!.changedFields) {
      const row = document.createElement("div"),
        term = document.createElement("dt"),
        before = document.createElement("dd"),
        after = document.createElement("dd");
      term.textContent = labels[key];
      before.textContent = "Saved: " + (review!.before[key] || "Not set");
      after.textContent = "From file: " + (review!.after[key] || "Not set");
      row.append(term, before, after);
      diff.append(row);
    }
    comparison.hidden = false;
    state();
  };
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (isBusy()) return;
    const selected = input.files![0];
    if (!selected) {
      show("Choose a settings file first.");
      input.focus();
      return;
    }
    if (
      !selected.name.toLowerCase().endsWith(".json") ||
      selected.size > 32768
    ) {
      reset();
      show("Choose a .json settings file up to 32 KiB.");
      input.focus();
      return;
    }
    const unlock = lock();
    if (!unlock) return;
    studio.setAttribute("aria-busy", "true");
    reset();
    show("Reviewing profile settings…");
    try {
      file = JSON.parse(await selected.text());
      const value = await request({ action: "review", file });
      if (
        value.ok !== true ||
        value.saved !== false ||
        !supported(value.before) ||
        !supported(value.after) ||
        !Array.isArray(value.changedFields) ||
        new Set(value.changedFields).size !== value.changedFields.length ||
        value.changedFields.some(
          (key) => !keys.includes(key as ProfileSettingKey),
        )
      )
        throw Error(
          "The review could not be read. Your saved settings were not changed.",
        );
      review = {
        before: value.before,
        after: value.after,
        changedFields: value.changedFields as ProfileSettingKey[],
      };
      needsReview = false;
      render();
      show(
        review.changedFields.length
          ? "Review the changes below, then apply when ready."
          : "This file matches your saved profile. Nothing needs applying.",
      );
      studio.querySelector<HTMLElement>("h3")!.focus();
    } catch (cause) {
      const error = failure(cause);
      reset();
      show(
        cause instanceof SyntaxError
          ? "This file is not readable JSON. Choose a Linkarooie settings export."
          : error.name === "TimeoutError"
            ? "The review timed out. Your saved settings were not changed; review the file again."
            : error.message ||
              "Could not review this file. Your saved settings were not changed.",
      );
    } finally {
      studio.removeAttribute("aria-busy");
      unlock();
      state();
    }
  });
  apply.addEventListener("click", async () => {
    if (isBusy() || needsReview || !review || !review.changedFields.length)
      return;
    if (JSON.stringify(formValues()) !== formBaseline) {
      show(
        "Save your profile edits or restore their original values before applying this file.",
      );
      configForm.querySelector<HTMLElement>("input")!.focus();
      return;
    }
    const unlock = lock();
    if (!unlock) return;
    studio.setAttribute("aria-busy", "true");
    needsReview = true;
    state();
    show("Applying reviewed profile settings…");
    try {
      const value = await request({
        action: "apply",
        file,
        expected: review.before,
      });
      if (value.ok !== true || value.saved !== true || !supported(value.config))
        throw Error(
          "The result could not be confirmed. Review the saved settings before continuing.",
        );
      // An import changes only portable settings. A stale tab must still
      // conflict if another editor changed any of the other profile fields.
      if (
        typeof value.previousIdentity === "string" &&
        value.previousIdentity === configForm.dataset.identityRevision &&
        typeof value.identityRevision === "string" &&
        /^[0-9a-f]{64}$/.test(value.identityRevision)
      )
        configForm.dataset.identityRevision = value.identityRevision;
      for (const key of keys) {
        const control = field(configForm, key);
        if (control) control.value = value.config[key];
      }
      formBaseline = JSON.stringify(formValues());
      configForm.dispatchEvent(new Event("input"));
      reset();
      input.value = "";
      show(
        "Profile settings applied. Save any other edits before refreshing to see the updated appearance.",
      );
      status.focus();
    } catch (cause) {
      const error = failure(cause);
      show(
        (error.name === "TimeoutError"
          ? "The save timed out and may have completed."
          : error.message || "The save could not be confirmed.") +
          " Review this file again to compare the saved settings before another apply.",
      );
      status.focus();
    } finally {
      studio.removeAttribute("aria-busy");
      unlock();
      state();
    }
  });
}
