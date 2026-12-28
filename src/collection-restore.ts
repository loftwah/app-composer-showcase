// The destination remains authoritative for identity, artwork publication,
// invitations and provider access. The file never supplies an endpoint.
import { identityFields } from "./profile-identity.ts";
import { safeURL } from "./common.ts";
import {
  decoration,
  defaultDecoration,
  presentation,
  profileConfiguration,
  profileFields,
  type Decoration,
} from "./profile.ts";
import { parseTagCollection, type TagCollection } from "./tags.ts";
import {
  parseAchievementCollection,
  type AchievementCollection,
} from "./achievements.ts";
import {
  resolvePublicCards,
  storedSource,
  type ProviderEnvironment,
} from "./item-provider.ts";
import type { InvitationSetting } from "./guestbook-invitation.ts";

export class RestoreError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
type RecordData = Record<string, unknown>;
export type Link = {
  id: string;
  title: string;
  description: string;
  url: string | null;
  provider: string | null;
  item_id: string | null;
  position: number;
  status: "published" | "draft" | "hidden";
  source_resource?: string | null;
  source_configuration?: number | null;
};
export type Collection = {
  config: RecordData;
  cards: Link[];
  presentation: Record<string, Decoration>;
  tags: TagCollection;
  achievements: AchievementCollection;
  invitation: InvitationSetting | null;
};
function check(
  ok: unknown,
  message = "Choose an intact Linkarooie collection with supported fields.",
): asserts ok {
  if (!ok) throw new RestoreError(message);
}
function object(v: unknown, keys?: string[]) {
  check(v && typeof v === "object" && !Array.isArray(v));
  if (keys) check(Object.keys(v).every((k) => keys.includes(k)));
  return v as RecordData;
}
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
function describe(input: RecordData | undefined, index: number) {
  if (!input) return "";
  const style = input.style as Decoration | undefined;
  return [
    "Position " + (index + 1),
    input.status,
    input.title ?? input.label,
    input.url,
    input.date,
    input.description,
    input.citationLabel,
    input.citationURL,
    input.relatedLabel,
    input.relatedURL,
    style?.group,
    style?.pinned ? "Featured" : "",
    style?.icon ?? input.icon,
    input.provider
      ? "Guestbook " +
        (input.source_resource ?? "legacy") +
        " · " +
        (input.source_configuration ?? "") +
        " · " +
        input.item_id
      : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
const fields = [
  "title",
  "intro",
  "layout",
  "theme",
  "bluesky",
  ...profileFields.map((f) => f.key),
];
const cardKeys = [
  "id",
  "title",
  "description",
  "url",
  "provider",
  "item_id",
  "position",
  "status",
  "source_resource",
  "source_configuration",
  "image",
  "source",
  "sourceState",
];
const reference = (v: Link) =>
  JSON.stringify([
    v.provider,
    v.item_id,
    v.source_resource,
    v.source_configuration,
  ]);
const slug = (l: Link) => (l.provider ? "Guestbook · " + l.item_id : l.title);
const encoder = new TextEncoder();
export async function restoreHash(input: unknown) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        encoder.encode(JSON.stringify(input)),
      ),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
function join<T extends { id: string }>(
  existing: T[],
  incoming: T[],
  merge: boolean,
) {
  if (!merge) return incoming;
  const ids = new Set(existing.map((v) => v.id));
  return [...existing, ...incoming.filter((v) => !ids.has(v.id))];
}
function diffs<T extends { id: string }>(
  kind: string,
  before: T[],
  after: T[],
  label: (v: T) => string,
) {
  const ids = new Set([...before, ...after].map((v) => v.id));
  return [...ids].flatMap((id) => {
    const a = before.find((v) => v.id === id),
      b = after.find((v) => v.id === id);
    const old = describe(
        a,
        before.findIndex((v) => v.id === id),
      ),
      proposed = describe(
        b,
        after.findIndex((v) => v.id === id),
      );
    const canonical = (v: T | undefined) =>
      Object.entries(v ?? {})
        .filter(([k, value]) => k !== "position" && value != null)
        .sort(([a], [b]) => a.localeCompare(b));
    if (old === proposed && same(canonical(a), canonical(b))) return [];
    return [
      {
        kind,
        id,
        label: label((b ?? a)!),
        change: !a ? "add" : !b ? "remove" : "change",
        fields: Object.keys(b ?? a!).filter(
          (k) =>
            !same(
              (a as RecordData | undefined)?.[k],
              (b as RecordData | undefined)?.[k],
            ),
        ),
        before: old,
        after: proposed,
      },
    ];
  });
}
export async function prepareRestore(
  env: ProviderEnvironment,
  current: Collection,
  raw: unknown,
  target: string,
  revision: unknown,
  member: boolean,
) {
  const command = object(raw, [
    "action",
    "file",
    "mode",
    "expected",
    "omitUnavailable",
  ]);
  const { mode, file, action } = command;
  check(
    (action === "review" && command.expected === undefined) ||
      action === "apply",
  );
  check(mode === "merge" || mode === "replace");
  check(typeof command.omitUnavailable === "boolean");
  const merge = mode === "merge";
  const input = object(file);
  const fromMember = input.format === "linkarooie.profile-collection";
  const common = [
    "cards",
    "config",
    "tagCollection",
    "achievementCollection",
    "coverage",
  ];
  object(file, [
    ...common,
    ...(fromMember
      ? ["ok", "format", "version", "resource", "presentation", "invitation"]
      : ["dataVersion", "presentationVersion", "guestbookInvitation"]),
  ]);
  check(
    fromMember
      ? input.version === 1 &&
          typeof input.resource === "string" &&
          uuid.test(input.resource)
      : input.dataVersion === 1 && input.presentationVersion === 1,
  );
  const config = object(input.config);
  const safe = profileConfiguration(config);
  // Reject dropped version-1 sections. Unknown configuration extensions are
  // deliberately ignored. Never import another account's approval or grants.
  check(
    fields.every((k) => Object.hasOwn(config, k)),
    "Export a complete version 1 collection with all profile settings.",
  );

  const settings = Object.fromEntries(
    [
      ...fields,
      ...Object.keys(identityFields).filter(
        (k) => Object.hasOwn(safe, k) || Object.hasOwn(current.config, k),
      ),
    ].map((k) => [k, safe[k] ?? ""]),
  );
  // Adoption or withdrawal of a checked card always uses the separate media workflow.
  if (
    current.config._shareCard ||
    (input.coverage && object(input.coverage).approvedCard) ||
    config._shareCard
  )
    settings.shareImage = current.config.shareImage ?? "";
  const tags = parseTagCollection(input.tagCollection),
    achievements = parseAchievementCollection(input.achievementCollection);
  const list = input.cards;
  check(Array.isArray(list) && list.length <= 64);
  const styles = fromMember
    ? presentation(input.presentation)
    : ({} as Record<string, Decoration>);
  const ids = new Set<string>();
  const incoming: Link[] = list.map((v, i) => {
    const c = object(
      v,
      fromMember ? cardKeys : [...cardKeys, "icon", "group", "pinned"],
    );
    check(
      typeof c.id === "string" &&
        (member
          ? uuid.test(c.id)
          : /^[a-zA-Z0-9-]{1,64}$/.test(c.id) &&
            !Object.hasOwn(Object.prototype, c.id)) &&
        !ids.has(c.id),
      "Check for missing or duplicate card IDs.",
    );
    ids.add(c.id);
    check(
      typeof c.status === "string" &&
        ["published", "draft", "hidden"].includes(c.status),
    );
    check(Number.isSafeInteger(c.position) && Number(c.position) >= 0);
    const core = { id: c.id, position: i, status: c.status as Link["status"] };
    if (!fromMember)
      styles[c.id] = decoration({
        pinned: c.pinned,
        icon: c.icon,
        group: c.group,
      });
    if (c.provider === null) {
      check(
        c.item_id === null &&
          c.source_resource == null &&
          c.source_configuration == null &&
          c.image === undefined &&
          c.source === undefined &&
          c.sourceState === undefined,
      );
      check(
        typeof c.title === "string" &&
          c.title.trim() &&
          c.title.length <= 100 &&
          typeof c.description === "string" &&
          c.description.length <= 240 &&
          !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(
            c.title + c.description,
          ),
      );
      check(typeof c.url === "string" && safeURL(c.url) === c.url);
      return {
        ...core,
        title: c.title,
        description: c.description,
        url: c.url,
        provider: null,
        item_id: null,
      };
    }
    check(
      c.provider === "guestbook" &&
        typeof c.item_id === "string" &&
        /^[A-Za-z0-9-]{1,64}$/.test(c.item_id),
    );
    const src = storedSource(c);
    if (c.source !== undefined) check(same(c.source, src));
    return {
      ...core,
      title: "",
      description: "",
      url: null,
      provider: c.provider,
      item_id: c.item_id,
      ...(src
        ? {
            source_resource: src.resource,
            source_configuration: src.configuration,
          }
        : {}),
    };
  });
  check(
    Object.keys(styles).every((k) => ids.has(k)),
    "A link style has no matching card.",
  );
  const linked = incoming.filter((v) => v.provider);
  const allowed = linked.map((v) => {
    const src = storedSource(v);
    return (
      (!member && !src) ||
      current.cards.some((c) => c.provider && reference(c) === reference(v)) ||
      (!!src && same(current.invitation?.source, src))
    );
  });
  const valid = await resolvePublicCards(
    env,
    linked.map((v, i) => (allowed[i] ? v : null)),
  );
  const held = linked.filter((_, i) => !valid[i]).map((v) => v.id);
  const accepted = incoming.filter((v) => !held.includes(v.id));
  const imported = accepted.filter(
    (v) => !merge || !current.cards.some((c) => c.id === v.id),
  );
  const cards = join(current.cards, accepted, merge).map((c, position) => ({
    ...c,
    position,
  }));
  check(cards.length <= 64, "The combined collection exceeds 64 links.");
  const refs = cards.filter((v) => v.provider).map(reference);
  check(
    new Set(refs).size === refs.length,
    "A Guestbook card would appear twice.",
  );
  const nextStyles = Object.fromEntries(
    cards.map((c) => [
      c.id,
      (imported.some((v) => v.id === c.id)
        ? styles[c.id]
        : current.presentation[c.id]) ?? defaultDecoration,
    ]),
  );
  check(
    Object.values(nextStyles).filter((s) => s.pinned).length <= 8,
    "Keep up to eight featured links.",
  );
  const next: Collection = {
    config: merge ? current.config : { ...current.config, ...settings },
    tags: parseTagCollection({
      version: 1,
      revision: current.tags.revision + 1,
      items: join(current.tags.items, tags.items, merge),
    }),
    achievements: parseAchievementCollection({
      version: 1,
      revision: current.achievements.revision + 1,
      items: join(current.achievements.items, achievements.items, merge),
    }),
    cards,
    presentation: nextStyles,
    invitation: current.invitation,
  };
  const decorate = (c: Collection) =>
    c.cards.map((v) => ({
      ...v,
      style: c.presentation[v.id] ?? defaultDecoration,
    }));
  const changes = [
    ...[...fields, ...Object.keys(identityFields)]
      .filter((k) => (next.config[k] ?? "") !== (current.config[k] ?? ""))
      .map((k) => ({
        kind: "Profile",
        label: k,
        change: "change",
        before: current.config[k] ?? "",
        after: next.config[k],
      })),
    ...diffs("Link", decorate(current), decorate(next), slug),
    ...diffs("Tag", current.tags.items, next.tags.items, (v) => v.label),
    ...diffs(
      "Milestone",
      current.achievements.items,
      next.achievements.items,
      (v) => v.title,
    ),
  ];
  const retained = merge
    ? [
        ...incoming.filter((v) => current.cards.some((c) => c.id === v.id)),
        ...tags.items.filter((v) =>
          current.tags.items.some((c) => c.id === v.id),
        ),
        ...achievements.items.filter((v) =>
          current.achievements.items.some((c) => c.id === v.id),
        ),
      ].map((v) => v.id)
    : [];
  const token = await restoreHash({
    target,
    revision,
    mode,
    file,
    omit: command.omitUnavailable,
    held,
    next,
  });
  const ready =
    changes.length > 0 && (held.length === 0 || command.omitUnavailable);
  if (action === "apply" && (!ready || command.expected !== token))
    throw new RestoreError(
      "The file, saved collection or Guestbook availability changed. Review again.",
      409,
    );
  return {
    next,
    review: {
      version: 1,
      mode,
      token,
      ready,
      changes,
      held,
      retained,
      member,
      cards: cards.length,
      tags: next.tags.items.length,
      milestones: next.achievements.items.length,
      publicCards: cards.filter((c) => c.status === "published").length,
    },
    apply: action === "apply",
  };
}

// Reference inventory only. Existing records may predate preset retention.
export function coverage(config: RecordData, source: string) {
  const metadata = config._shareCard;
  const card =
    metadata && typeof metadata === "object" && !Array.isArray(metadata)
      ? (metadata as RecordData)
      : null;
  return {
    version: 1,
    scope: "private-owner",
    app: {
      id: "showcase",
      repository: "https://github.com/loftwah/app-composer-showcase",
      source,
      license: "MIT",
    },
    contentLicense: "not supplied",
    mediaIncluded: false,
    guestbook: "references only",
    assets: ["avatar", "banner", "shareImage"].flatMap((key) =>
      config[key]
        ? [{ field: key, location: "config." + key, bytes: "not included" }]
        : [],
    ),
    approvedCard: card?.image
      ? {
          image: card.image,
          preset: card.preset ?? null,
          approvalTransferred: false,
        }
      : null,
  };
}
