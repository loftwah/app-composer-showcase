import test from "node:test";
import assert from "node:assert/strict";
import { creatorStyle } from "../src/creator-style.ts";
import { style } from "../src/common.ts";

test("profile cards share one deliberate hover, focus and pressed contract", () => {
  assert.match(creatorStyle, /\.creator-link\{[^}]*border:1px solid transparent/);
  assert.match(creatorStyle, /\.creator-link\{[^}]*border-radius:10px/);
  assert.match(creatorStyle, /@media\(hover:hover\)\{/);
  assert.match(creatorStyle, /\.creator-link:hover\{background:var\(--surface\);border-color:var\(--accent\)/);
  assert.match(creatorStyle, /\.creator-pick:hover\{background:color-mix/);
  assert.doesNotMatch(creatorStyle, /\.creator-pick:hover\{border-color:var\(--accent\)\}/, "featured picks need more than a border change");
  assert.match(creatorStyle, /\.creator-link:focus-visible\{outline:2px solid var\(--accent\);outline-offset:3px/);
  assert.match(creatorStyle, /\.creator-link:active\{background:var\(--field\);border-color:var\(--accent\)/);
  assert.match(creatorStyle, /@media\(prefers-reduced-motion:reduce\)\{\.creator-link,\.creator-link-end svg\{transition:none\}\}/);
});

test("keyboard focus never changes gallery display or dimensions", () => {
  assert.doesNotMatch(style, /\.gallery a:focus-visible\{display:block\}/);
  assert.doesNotMatch(creatorStyle, /focus-visible\{[^}]*display:/);
  assert.match(style, /\.gallery a\{display:block;color:inherit/);
  assert.match(style, /@media\(hover:hover\)\{\.gallery a:hover h3\{color:var\(--accent\)\}/);
  assert.match(style, /\.compact-link:hover \.compact-title\{color:var\(--accent\)\}/);
  assert.match(style, /\.compact-link:hover \.link-direction svg\{transform:translateX\(3px\)\}/);
});

test("Solid keeps profile geometry and changes only material", () => {
  assert.doesNotMatch(creatorStyle, /:root:not\(\[data-collection-solid\]\)\s*(?:\{|\.creator-(?:hero|jump|browse))/);
  assert.match(creatorStyle, /:root\[data-collection-solid\] \.collection-material \{ background: var\(--surface\)/);
  assert.match(creatorStyle, /\.creator-jump a \{ min-height: 44px;/);
});

test("independent studio heading can wrap at doubled phone text", () => {
  assert.match(creatorStyle, /main:has\(> #manual\) > h1 \{ overflow-wrap: anywhere;/);
  assert.match(creatorStyle, /@media \(max-width: 380px\) \{ main:has\(> #manual\) > h1 \{ font-size: 1\.875rem;/);
});
