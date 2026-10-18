# UI evidence: theme and brand drop-in (2026-10-19)

Branch `feat/ck-theme-dropin` from `origin/main` at `76b76fc`. What changed and how to use it: [design language, Theme and brand swap](../../../04-ui/design-language.md#theme-and-brand-swap). No palette or logo is chosen; no colour value changed.

## Colour audit

Before the change, web/src/ already drew its colours from `web/src/styles/tokens.css` through the Tailwind theme and `var()`. The audit found three things outside that rule, now fixed:

| Where | Finding | Change |
|---|---|---|
| `web/public/mark.svg` (favicon) | Four hard-coded hex fills (#2F4156, #C2603F, #F6F3EE) | Removed; icons come from `web/public/brand/`, written from the live tokens by `web/scripts/brand-icons.ts` |
| `--lt-shadow-float` in tokens.css | `rgb(30 43 56 / ...)`, a copy of the ink value | `color-mix(in srgb, var(--lt-ink) 18% / 16%, transparent)`; pixel-identical (dialog shots below) |
| Variable names | Hue names (`--lt-slate`, `--lt-plaster`, `--lt-concrete`, `--lt-brick`, `--lt-on-slate`) that a new palette would contradict | Role names (`--lt-beam`, `--lt-ground`, `--lt-line`, `--lt-accent`, `--lt-on-beam`); same values; Tailwind class names unchanged |

`web/tests/brand.test.tsx` now fails on any hex, rgb(), hsl(), oklch() or lab() literal in web/src/ outside tokens.css and `web/src/styles/themes/`.

## Pixel equivalence

Headless Chromium (playwright-core, `web/e2e/screens.mjs`) against vite preview with /v1 proxied to the real API (app/) on a local PostgreSQL 16.15 cluster built from the four seeds plus `web/e2e/seed-accounts.ts`. The before bundle (origin/main) and the after bundle (this branch) were shot on the same database in one session, then the before bundle a second time as a control: 19 screens, 43 shots at 1280, 1024 and 375.

| Comparison | Below the 48px beam | In the beam |
|---|---|---|
| Before against after ([pixel-diff-before-after.txt](pixel-diff-before-after.txt)) | 0 changed pixels on 40 of 43 shots; the 3 inspection-move-in shots differ by 13 to 52 pixels | The post-and-beam glyph is gone and the section links sit 32px further left |
| Before against before ([pixel-diff-before-before.txt](pixel-diff-before-before.txt)) | 0 changed pixels on 41 of 43 shots; inspection-move-in differs by 52 and 65 pixels | 0 |

The inspection-move-in differences are rendering noise on that page (the control run shows them with the same build), so every screen is pixel-identical below the beam. The one intended visual change is in the beam: the brand guide records that the project lead rejected the post-and-beam doorway glyph, and the placeholder is the plain wordmark with no symbol. Header crops: [screens/header-1280-1024.png](screens/header-1280-1024.png) (after 1280, before 1280, after 1024) and [screens/header-375.png](screens/header-375.png) (before, then after on three tenant and staff screens and sign-in). Six full shots each in [screens/before/](screens/before/) and [screens/after/](screens/after/). [screens-probe.json](screens-probe.json): no horizontal overflow and no clipped nav or button in any after shot; the only console errors are the expected 401 before sign-in and 404 on the not-found page, the same as before.

## Critique scores

[scores.json](scores.json): 100 minus (8 x Critical + 4 x High + 1.5 x Medium) against the lintel-ui-quality banned list, before and after, per screen and width. Minimum 98.5 before and after, zero Critical and zero High. The Mediums are the ones already kept in the UI foundation, statements and inspections records (empty right side on sign-in at 1280, empty room availability cell, repeated "Clear", cycle and stay as codes, evidence reference wrap, long inspection list at 375); the pixels below the beam are identical, so they carry over. The wordmark adds no finding.

## Finalist theme previews (not active)

Built locally with the one-line switch in `web/src/styles/index.css` flipped and reverted (not committed), shot against the same API: [screens/themes/](screens/themes/), seven shots per theme (sign-in error, properties, unit detail, bills at 1024, payment dialog, tenant statement at 375, charged inspection). No overflow or clipping; scores in scores.json. Observations, not findings: under Narra Evergreen the sage-ink status words sit near the beam in hue, and under Narra & Gold the danger red sits near the narra beam in hue; both stay apart in lightness, and status colours are kept on purpose.

## Contrast check

`web/tests/contrast.test.ts`, 33 pairs per theme. [contrast-table.json](contrast-table.json) is every measured ratio for the live tokens and both themes. Results: the live tokens fail one pair, accent on beam 2.51:1 (UI floor 3:1), recorded in the test as a known failure so the suite stays green and fails if it changes; Narra Evergreen and Narra & Gold pass all 33 (accent on beam 3.20:1 and 3.25:1; lowest text pair 5.36:1 in each theme). [contrast-red-check.txt](contrast-red-check.txt): with a temporary theme that sets ink-2 to #8A8F94 the suite fails that theme and names the pairs, then the file was removed.

## Placeholder icons

[screens/placeholder-icons.png](screens/placeholder-icons.png): icon-512, icon-maskable-512 (wordmark inside the 80% safe zone), apple-touch-icon 180, favicon-32 and favicon-16 (both enlarged), as written by `npm --prefix web run brand:icons` with no mark.svg present.

## Validation

[web-tests.txt](web-tests.txt): Vitest verbose, 14 files and 98 cases, including brand.test.tsx (10) and contrast.test.ts (8). `npm --prefix web run contract:check` reports inSync true, `npm --prefix web run typecheck` and `npm --prefix web run build` pass, and `python scripts/check_baseline.py` reports passed with no errors.

## Gaps

- The live brick bar under the active section is 2.51:1 on the slate beam, under the WCAG 1.4.11 floor. This PR keeps the value (no visual change was the brief); either finalist theme fixes it.
- The favicon 16 and 32 placeholders are the wordmark's first letter, a plain bar at that size; a hand-drawn 16px master replaces it once a mark is chosen.
- No requirement ID covers theming or contrast (docs/01-requirements/rtm.md has no accessibility row), so the new tests carry no TC ID.
- The brand icon script needs a local Chromium and is not run in CI; CI checks its output (files, sizes, manifest colours).
