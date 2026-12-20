# Change appearance without losing your place

[Public profile](https://showcase.loftwah.com/) · [Composer profile](https://composer.loftwah.com/showcase/) · [Card editing recording](cards.webm) · [Release receipt](https://github.com/loftwah/app-composer-showcase/issues/50#issuecomment-7883162401)

20 December 2026. Press Solid beside the search field. The profile, banner, switch and first featured card should all stay put. At 1440 px the first card used to move 823 px down the page. It now stays at 344 px. At phone widths the section links grew from 38 to 44 px.

| Browser view | Before | After |
| --- | --- | --- |
| Chromium 1440 × 860, Solid | [50758bd](before-1440solid.jpg) | [58aff57](live-1440solid.jpg) |
| WebKit 390 × 860 | [50758bd](before-390base.jpg) | [58aff57](live-390base.jpg) |
| Independent installation, 320 × 860, double root text | [52 px overflow](before-studio.jpg) | [Studio heading](studio.jpg) |

[Light profile](light.jpg) · [Three visitor cards](cards.jpg) · [After source withdrawal](withdrawn.jpg)

## Where each control lives

The [profile release](https://github.com/loftwah/app-composer-showcase/commit/58aff572832428f788661bc56d65a4c0c161d7b5) covers standalone and Composer public views. The additional heading rule in this checkout targets the built-in collection editor on independent installations. On the hosted service both owner paths redirect to the existing Composer editor. The hosted mount can stay on the public profile release because that local form never opens there.

| Surface | Controls and checks |
| --- | --- |
| Public root, section links and shared addresses | Skip, brand, Composer return, Apps, theme, sharing, profile links, jump links and copied section or card addresses. Public artwork and text stay on their own surfaces. Keyboard Escape returned to Apps. Public sharing uses metadata and direct links. The app disallows framing. |
| Browse and filter | Search, category filter where applicable, counts, empty results, show all, Solid, featured and grouped cards, milestones, tags and the Guestbook invitation. Search and recovery still worked after a loaded profile went offline. The four layouts are grid, compact, editorial and profile. Tested empty layouts and long titles without an avatar or banner as well as the illustrated live profile. |
| Independent editor | Owner sign-in, sign out, private export, profile title, introduction, theme, layout, social links and configuration save. The settings disclosure offers download, review, comparison, apply or cancel. Malformed settings left Apply unavailable. Owner and visitor routes use separate controls. |
| Drafts and ordering | Title, description, destination, draft, preview, return, visibility, save, style, pin, group, icon, move up or down, publish, hide and remove. Preview received focus and returned it on close. Both inputs and the preview wrapped a long unbroken label. Chromium tab order ran from title to description, destination and Add a draft. WebKit used its default text field tabbing. Reorder keeps the card controls in a group with an opaque fallback. |
| Source contributions | Invitation settings, source selection, approved moment, feature and provider handoff. A missing provider disabled Feature publicly. Withdrawal removed the linked card and left both authored cards intact. A new request checks current approval. Previously downloaded copies remain outside the site. |
| Profile extras | Private milestone and tag drafts, source details, visibility, preview, discard and published disclosures. Checked both unsaved previews and discard. Usage windows, daily counts, recording and public proof have separate controls. Turning off recording disabled the public switch. No real tracking setting changed. |
| Sharing image | Launch Kit link, profile snapshot, receipt, PNG, compare, cancel, publish, restore and verify. With no reviewed replacement selected the publish button stayed disabled. The tests keep these images out of the page effects. No public artwork was replaced. |

## Repeating the card check

Use a disposable local database. Pick the profile layout. Add A and B as drafts, edit both titles, preview each without saving and close the preview. Save the changes, move B above A, publish those fictional cards and feature the approved test contribution. Sign out and check the visitor order. Change the test provider to private and reload. The result should be B, A with no third card.

The recording uses the actual Worker with a temporary SQLite database, fictional provider and browser-routed requests under the mounted path. Direct and mounted paths ran independently in Chromium at 320 and 1440 and WebKit at 390. The WebKit fixture forwarded the temporary context’s cookie to the in-memory Worker. No real account or customer content was used. A second driver repeated the paired paths. Run `pnpm check` for the source, publication, stale-write and revocation tests.

## Measurements

Solid reached 14.52 to 1 in dark and 13.79 to 1 in light against sampled rendered backgrounds. A section link reached 14.32 and 15.44 to 1. Chromium used a 12 px blur behind the control group. Solid, reduced transparency, higher contrast and forced colours removed it. WebKit used the opaque fallback. The group stays in normal document flow so scrolling content does not pass underneath it.

Each scroll sample advanced ten pixels per frame for 60 frames in a matched 860 px high viewport. Desktop median and 95th percentile moved from 16.7 and 18 ms to 16.7 and 17.1 ms. WebKit moved from 16 and 21 ms to 15 and 23 ms. No interval exceeded 50 ms. These are brief samples. Browser checks used reduced motion, accessible names, keyboard, doubled text and touch emulation. Physical phones, spoken screen-reader output and unaided recognition remain unverified.

The Woodhouse design review used Impeccable 4.8.0 on the existing components. This checkout had DESIGN.md and no PRODUCT.md. The review kept the established Linkarooie artwork and layout and corrected the measured switch, touch and heading problems.
