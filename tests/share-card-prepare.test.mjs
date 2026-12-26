import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  rm,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { prepareShareCard } from "../scripts/prepare-share-card.mjs";
import { validateCardPNG } from "../public/brand/share-image.mjs";
const example = JSON.parse(
    await readFile(
      new URL("../docs/examples/river-publication.json", import.meta.url),
      "utf8",
    ),
  ),
  bytes = await readFile(
    new URL("../public" + example.image.path, import.meta.url),
  );
const recipe = JSON.parse(
  await readFile(
    new URL("../docs/examples/river-typography.json", import.meta.url),
    "utf8",
  ),
);
recipe.profile = { id: "https://example.test/", revision: "a".repeat(64) };
test("local preparation copies only the inspected encoded output to immutable name and writes an explicit non-published receipt", async () => {
  const root = await mkdtemp(join(tmpdir(), "showcase-share-prepare-"));
  try {
    await mkdir(join(root, "public/brand"), { recursive: true });
    const image = join(root, "image.png"),
      spec = join(root, "recipe.json"),
      output = join(root, "adoption.json");
    await writeFile(image, bytes);
    await writeFile(spec, JSON.stringify(recipe));
    const result = await prepareShareCard({
      recipe: spec,
      image,
      output,
      root,
    });
    assert.equal(result.published, false);
    assert.deepEqual(await readFile(result.asset), bytes);
    const receipt = JSON.parse(await readFile(output, "utf8"));
    assert.deepEqual(receipt.profile, recipe.profile);
    assert.deepEqual(receipt.image, example.image);
    assert.equal(receipt.format, "linkarooie.share-card");
    assert.equal(receipt.renderer.fontSha256, recipe.renderer.fontSha256);
    const again = await prepareShareCard({
      recipe: spec,
      image,
      output: join(root, "again.json"),
      root,
    });
    assert.equal(again.sha256, result.sha256);
    assert.doesNotMatch(
      await readFile(output, "utf8"),
      /assets|data:image|OWNER_API_TOKEN/,
    );
    await assert.rejects(
      prepareShareCard({ recipe: spec, image, output, root }),
      { code: "EEXIST" },
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("a header-only PNG, damaged compressed data and linked output directory fail before preparation can be published", async () => {
  await validateCardPNG(bytes);
  await assert.rejects(validateCardPNG(bytes.subarray(0, 24)));
  const corrupted = Buffer.from(bytes);
  corrupted[100] ^= 1;
  await assert.rejects(validateCardPNG(corrupted), /damaged chunks/);
  const root = await mkdtemp(join(tmpdir(), "showcase-share-reject-"));
  try {
    await mkdir(join(root, "public/brand"), { recursive: true });
    const image = join(root, "header.png"),
      spec = join(root, "recipe.json"),
      output = join(root, "adoption.json");
    await writeFile(image, bytes.subarray(0, 24));
    await writeFile(spec, JSON.stringify(recipe));
    await assert.rejects(
      prepareShareCard({ recipe: spec, image, output, root }),
    );
    await assert.rejects(readFile(output), { code: "ENOENT" });
    await writeFile(image, bytes);
    await mkdir(join(root, "other"));
    await symlink(join(root, "other"), join(root, "public/brand/generated"));
    await assert.rejects(
      prepareShareCard({ recipe: spec, image, output, root }),
      /linked/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("publisher snapshot binding refuses another profile, stale revision and changed text before writing assets", async () => {
  const root = await mkdtemp(join(tmpdir(), "showcase-share-snapshot-"));
  try {
    await mkdir(join(root, "public/brand"), { recursive: true });
    const image = join(root, "image.png"),
      spec = join(root, "recipe.json"),
      snapshot = join(root, "snapshot.json"),
      output = join(root, "receipt.json");
    await writeFile(image, bytes);
    await writeFile(spec, JSON.stringify(recipe));
    const saved = {
      format: "linkarooie.profile-snapshot",
      version: 1,
      profile: recipe.profile,
      text: recipe.text,
    };
    for (const wrong of [
      {
        ...saved,
        profile: {
          ...saved.profile,
          id: "https://other.test/profiles/someone",
        },
      },
      { ...saved, profile: { ...saved.profile, revision: "b".repeat(64) } },
      { ...saved, text: { ...saved.text, name: "Other fictional person" } },
    ]) {
      await writeFile(snapshot, JSON.stringify(wrong));
      await assert.rejects(
        prepareShareCard({ recipe: spec, image, output, snapshot, root }),
        /exact saved profile snapshot/,
      );
      await assert.rejects(readFile(output), { code: "ENOENT" });
    }
    await writeFile(snapshot, JSON.stringify(saved));
    const result = await prepareShareCard({
      recipe: spec,
      image,
      output,
      snapshot,
      root,
    });
    assert.equal(result.snapshotVerified, true);
    assert.deepEqual(result.profile, recipe.profile);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("RGB and RGBA cards check split chunks and filters throughout the inflated raster", async () => {
  const { crc32, deflateSync } = await import("node:zlib");
  function chunk(kind, data) {
    const out = Buffer.alloc(data.length + 12);
    out.writeUInt32BE(data.length);
    out.write(kind, 4);
    data.copy(out, 8);
    out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4);
    return out;
  }
  for (const channels of [3, 4]) {
    const stride = 1200 * channels + 1;
    const raw = Buffer.alloc(630 * stride, 255);
    for (let row = 0; row < 630; row++) raw[row * stride] = row % 5;
    function card(raster) {
      const header = Buffer.alloc(13);
      header.writeUInt32BE(1200);
      header.writeUInt32BE(630, 4);
      header[8] = 8;
      header[9] = channels === 3 ? 2 : 6;
      const data = deflateSync(raster);
      const parts = [];
      let start = 0;
      for (let length = 1; length <= 8; length++) {
        parts.push(chunk("IDAT", data.subarray(start, start + length)));
        start += length;
      }
      return Buffer.concat([
        Buffer.from("0089504e470d0a1a0a", "hex"),
        chunk("IHDR", header),
        ...parts,
        chunk("IDAT", data.subarray(start)),
        chunk("IEND", Buffer.alloc(0)),
      ]).subarray(1);
    }
    await validateCardPNG(card(raw));
    const damaged = card(raw);
    damaged[41] ^= 1;
    await assert.rejects(validateCardPNG(damaged), /damaged chunks/);
    await assert.rejects(
      validateCardPNG(card(raw.subarray(0, -1))),
      /dimensions/,
    );
    await assert.rejects(
      validateCardPNG(card(Buffer.concat([raw, Buffer.alloc(1)]))),
      /exceeds/,
    );
    for (const row of [0, 4, 5, 629]) {
      raw[row * stride] = 5;
      await assert.rejects(
        validateCardPNG(card(raw)),
        /unsupported row filter/,
      );
      raw[row * stride] = row % 5;
    }
  }
});
