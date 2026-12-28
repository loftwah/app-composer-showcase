import {
  prepareRestore,
  RestoreError,
  type Link,
} from "./collection-restore.ts";
import { type ProviderEnvironment } from "./item-provider.ts";
import { parseTagCollection } from "./tags.ts";
import { parseAchievementCollection } from "./achievements.ts";
import { presentation } from "./profile.ts";
import { invitationSetting } from "./guestbook-invitation.ts";

const columns = [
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
];
const snapshots = `SELECT (SELECT json_group_array(json_object(${columns.map((c) => "'" + c + "'," + c).join(",")})) FROM (SELECT * FROM cards ORDER BY position,id LIMIT 65)) AS cards,(SELECT json_group_object(id,value) FROM (SELECT id,value FROM settings WHERE id IN ('config','profile-tags-v1','profile-achievements-v1','presentation','invitation') ORDER BY id)) AS settings`;
const empty = { version: 1, revision: 0, items: [] };
export async function restoreOwner(
  env: ProviderEnvironment & { DB: D1Database },
  command: unknown,
  defaults: Record<string, unknown>,
  target: string,
) {
  const db = env.DB;
  const snapshot = await db
    .prepare(snapshots)
    .first<{ cards: string; settings: string }>();
  if (!snapshot)
    throw new RestoreError("Cannot read the saved collection.", 503);
  const values: Record<string, string> = JSON.parse(snapshot.settings);
  const read = (id: string, fallback: unknown) =>
    Object.hasOwn(values, id) ? JSON.parse(values[id]) : fallback;
  const cards: Link[] = JSON.parse(snapshot.cards);
  if (cards.length > 64)
    throw new RestoreError(
      "Review your existing collection before restoring a file.",
    );
  const current = {
    config: { ...defaults, ...read("config", {}) },
    cards,
    presentation: presentation(read("presentation", {})),
    tags: parseTagCollection(read("profile-tags-v1", empty)),
    achievements: parseAchievementCollection(
      read("profile-achievements-v1", empty),
    ),
    invitation:
      values.invitation === undefined
        ? null
        : invitationSetting(read("invitation", null)),
  };
  const { next, review, apply } = await prepareRestore(
    env,
    current,
    command,
    target,
    snapshot,
    false,
  );
  if (!apply) return { ok: true, review };
  // D1 batches roll back all statements on a constraint failure. On a stale
  // read this inserts a forbidden NULL instead of touching any user record.
  const setting = (id: string, value: unknown) =>
    db
      .prepare(
        "INSERT INTO settings(id,value) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value",
      )
      .bind(id, JSON.stringify(value));
  const statements = [
    db
      .prepare(
        "INSERT INTO settings(id,value) SELECT 'restore-check',NULL FROM (" +
          snapshots +
          ") WHERE cards<>? OR settings<>?",
      )
      .bind(snapshot.cards, snapshot.settings),
    db.prepare("DELETE FROM cards"),
    db
      .prepare(
        "INSERT INTO cards(" +
          columns.join(",") +
          ") SELECT " +
          columns.map((c) => "json_extract(value,'$." + c + "')").join(",") +
          " FROM json_each(?)",
      )
      .bind(JSON.stringify(next.cards)),
    setting("config", next.config),
    setting("presentation", next.presentation),
    setting("profile-tags-v1", next.tags),
    setting("profile-achievements-v1", next.achievements),
  ];
  try {
    await db.batch(statements);
  } catch {
    throw new RestoreError(
      "Save not confirmed. Reload the collection before another review.",
      409,
    );
  }
  return { ok: true, restored: true };
}
