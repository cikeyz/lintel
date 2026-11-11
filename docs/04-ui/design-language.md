# Lintel Design Language

Date: 2026-10-17. Status: authored with the UI foundation (web/); independent review pending. Sources: [brand guide](../06-brand/brand-guide.md) (locked 2026-10-02), [page map](page-map.md), [flow specs](flow-specs.md), [role visibility](role-visibility.md), the [security matrix](../03-architecture/security-privacy.md), Anthropic frontend-design guidance (https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) and the AHD slop taxonomy (https://github.com/Ad-Astra-Computing/ahd/blob/main/docs/SLOP_TAXONOMY.md). Tokens live in one file: [web/src/styles/tokens.css](../../web/src/styles/tokens.css).

## Subject, audience, job

Lintel runs shared condominium units near a university in Manila. One unit (U-1205) holds rooms, a room holds bed spaces, and each bed space carries one stay at a time. The people at the screen are a landlord or administrator who needs to know which places are taken, which are restricted and what is owed, and a tenant who needs to see an exact statement on a phone. The primary job of every staff screen is "who is where, and what is left", read from the server; the primary job of the tenant screen is "what do I owe and why".

The vernacular of the subject is the building itself: a beam carrying a load, room numbers on doors, a ledger book of peso amounts. Visual choices come from there and not from a SaaS kit.

## Palette

The six base colors are the locked brand palette. Text and control steps are derived from them to pass WCAG AA; the derivations are named so nobody reaches for a framework default. Each CSS variable is named for its role (what it does), not its hue, so a brand theme can replace the values without renaming anything; the Tailwind class names stay as before (column Class).

| Token | Class | Hex | Role and reason |
|---|---|---|---|
| `--lt-beam` (Deep slate blue) | `beam` | #2F4156 | The beam: the top bar, primary buttons, focus ring, the wordmark. Building steel, calm, the brand primary. |
| `--lt-ground` (Off-white plaster) | `plaster` | #F6F3EE | Page ground. Brand background. Used only behind panels, never as a panel fill. |
| `--lt-line` (Warm concrete gray) | `concrete` | #C8C3BA | Hairlines between table rows and panel edges. Brand secondary. |
| `--lt-accent` (Terracotta / brick) | `brick` | #C2603F | The bar under the active section. Nowhere else. |
| `--lt-sage` (Muted sage) | `sage` | #6B8F71 | Vacant places and paid bills, through its text step `--lt-sage-ink`. |
| `--lt-amber` (Amber) | `amber` | #D9A441 | Restricted places and overdue bills: meter hatch (with an amber-ink edge) and, through its tint, the one badge ground. |

Derived steps (contrast measured against `--lt-surface` #FFFFFF and plaster):

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--lt-ink` | #1E2B38 | Body text; slate deepened, not a tinted black | 14.4:1 on white |
| `--lt-ink-2` | #4A5663 | Secondary text, column heads | 7.5:1 on white, 6.8:1 on plaster |
| `--lt-surface` | #FFFFFF | Panel and table fill (the working sheet) | n/a |
| `--lt-line-strong` | #857E73 | Input and select borders (non-text UI, 3:1 minimum) | 4.0:1 on white |
| `--lt-sage-ink` | #3F5F45 | "Vacant", "Paid" words | 7.2:1 on white |
| `--lt-amber-ink` | #6E4C0E | "Restricted", "Overdue" words | 7.8:1 on white; 6.4:1 on the amber tint |
| `--lt-amber-tint` | #F6E7C6 | The one badge ground (restricted, overdue) | n/a |
| `--lt-danger` | #A23A26 | Error text and destructive confirmation; brick deepened | 6.6:1 on white |
| `--lt-beam-hover` | #243446 | Primary button hover | n/a |
| `--lt-beam-tint` | #E4E8ED | Selected row, hover row | n/a |
| `--lt-on-beam` | #F6F3EE | Text on the beam and on primary buttons | 9.4:1 on the beam |
| `--lt-on-beam-2` | #C8C3BA | Inactive sections and the account menu on the beam | 6.0:1 on the beam |

Tailwind's default palette is removed at the theme layer (`--color-*: initial`); a class such as `bg-indigo-500` produces nothing.

## Type

| Role | Face | Setting |
|---|---|---|
| Display: page titles, the wordmark, panel titles | Archivo (variable, width axis) | width 84 (semi-condensed), weight 640 to 760, tracking -0.01em at 24px and above |
| Text and data: body, tables, forms, buttons | Work Sans (variable) | weight 400 body, 560 labels and buttons, 640 emphasis; `font-variant-numeric: tabular-nums` on every number |

Why: Work Sans is on the brand's suggested list and carries real tabular figures (checked: the `tnum` feature exists in the shipped woff2). Archivo condensed reads like the stencilled signage on a condominium directory board and gives titles a sturdier voice than the body without changing genre. Both are self-hosted (`@fontsource-variable/*`), so the CSP stays at 'self'.

Scale (px / line height), set per size instead of one 1.5 everywhere:

| Step | Size | Line | Use |
|---|---|---|---|
| `--lt-text-xs` | 12 | 16 | Table footnotes, helper text |
| `--lt-text-sm` | 13 | 18 | Table cells, secondary lines |
| `--lt-text-md` | 15 | 22 | Body, form controls, buttons |
| `--lt-text-lg` | 18 | 24 | Panel titles (Archivo) |
| `--lt-text-xl` | 24 | 28 | Page titles (Archivo) |
| `--lt-text-2xl` | 32 | 36 | The one money figure on a statement, the sign-in title (Archivo) |

Labels are sentence case. No all-caps labels, no tracked eyebrows, no accented word in a heading, no monospace for unit, room or bed codes (they are set in Work Sans with tabular figures, weight 560).

## Brand (provisional)

The logo and palette are still being chosen. The [identity exploration](../06-brand/identity/README.md) holds the candidates: 26 marks, 10 palettes, a brand guidelines draft on a superseded mark, and a tournament judged by AI subagents (a structured AI critique, not user research) that left three finalists: Q Due-day door with Narra & Gold, X Door hanger with Narra Evergreen, and P Receipt L with Narra Evergreen. CK has not picked one.

Until a pick lands, the tokens above stay on the locked Slate and Brick palette. The beam no longer draws the post-and-beam glyph, which the project lead rejected in October 2026 ([brand guide](../06-brand/brand-guide.md)); it sets the plain wordmark `lintel` in the display face, a neutral placeholder with no invented symbol. Rules from the exploration that already agree with this page and carry over whatever is chosen:

- The accent is never a button fill. Buttons use the dark tile colour, because light text on the warm accents falls under 4.5:1 (white on copper is 3.5:1 in the guide draft).
- The accent is never body text; brass and gold accents sit near 3.2 to 3.4:1 on light grounds, which is graphics-only contrast.
- Work Sans stays the text and data face with tabular figures, and Archivo stays the display face; Figtree is reserved for the wordmark and marketing.

When CK picks a finalist, the colour tables above, `web/src/styles/tokens.css` and the critique evidence change together in one PR, with contrast measured again (see the next steps in the [identity README](../06-brand/identity/README.md#next-steps)). The next section is how that PR is made.

## Theme and brand swap

Every colour in web/ comes from the `:root` block of [web/src/styles/tokens.css](../../web/src/styles/tokens.css); the Tailwind theme, `index.css`, the capacity meter and the floating shadow read those variables, and `web/tests/brand.test.tsx` fails on a colour literal anywhere else in `web/src/` (theme files excepted). The brand mark, the favicons, the app icons and the web manifest come from one folder, [web/public/brand/](../../web/public/brand/), and one config, [web/src/brand.ts](../../web/src/brand.ts).

Brand themes. A theme file overrides the brand roles and nothing else: `--lt-beam`, `--lt-beam-hover`, `--lt-beam-tint`, `--lt-on-beam`, `--lt-on-beam-2`, `--lt-ground`, `--lt-line`, `--lt-line-strong`, `--lt-accent`, `--lt-ink`, `--lt-ink-2`. The status roles (sage, amber, danger) and the white surface are left alone because they carry meaning, not brand. Two themes are ready and not active:

| File | Palette | Finalists | Beam | Ground | Accent |
|---|---|---|---|---|---|
| [narra-evergreen.css](../../web/src/styles/themes/narra-evergreen.css) | Narra Evergreen | X Door hanger, P Receipt L | #173B34 | #F2F3EE | #A87A22 (brass) |
| [narra-gold.css](../../web/src/styles/themes/narra-gold.css) | Narra & Gold | Q Due-day door | #5C2D1F | #F7F3EA | #B57F12 (old gold) |

Tile, main and accent are the catalogue hex ([palette catalogue](../06-brand/identity/palette-catalogue.md)); hover, tint, ink, ink-2, the two line steps and on-beam-2 are derived in the theme file and measured like every other pair. The switch is one line in `web/src/styles/index.css`: uncomment the theme's `@import` under the tokens import.

```css
@import './tokens.css';
@import './themes/narra-evergreen.css';
```

Contrast check. `web/tests/contrast.test.ts` (part of `npm --prefix web test`; alone `npm --prefix web run contrast`) measures 33 foreground and ground pairs taken from the components (text, large text and non-text UI) for the live tokens and for every file in `web/src/styles/themes/`. It fails a text pair under 4.5:1, a large-text pair under 3:1 and a UI pair (input borders, the focus ring, meter cells, the active-section bar) under 3:1, the WCAG 2.2 AA floors of SC 1.4.3 and 1.4.11; disabled controls are exempt. One live failure is recorded rather than hidden: the brick bar on the slate beam is 2.51:1 (the catalogue's "accent on tile"); both finalist themes pass every pair (brass 3.20:1, gold 3.25:1 on their beams).

Logo slot. `BrandMark` (web/src/components/BrandMark.tsx) is the only mark the app header and the sign-in header render. With `brand.logo` null it sets the wordmark `lintel` in Archivo, the display face. Dropping in the chosen logo:

1. Put the files in `web/public/brand/`: `logo-on-beam.svg`, the horizontal lockup drawn for the dark beam (light main shape, accent as drawn, no background, viewBox cropped to the artwork); `mark.svg`, the square app icon on its own tile; optionally `mark-maskable.svg`, a full-bleed version whose artwork sits inside the central 80% circle.
2. In `web/src/brand.ts` set `logo: { src: '/brand/logo-on-beam.svg', width, height }` with the SVG viewBox size; the header shows it 24px high and the image is named "Lintel" for assistive technology.
3. Uncomment the matching theme line in `index.css`, then run `npm --prefix web run brand:icons`. It renders `mark.svg` with headless Chromium to `favicon-16.png`, `favicon-32.png`, `apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` and `icon-maskable-512.png` (the maskable file is `mark-maskable.svg`, or `mark.svg` scaled into the 80% safe zone on the beam colour), and writes `manifest.webmanifest` and the `theme-color` in `index.html` from the live theme. A hand-drawn 16px master, when it exists, replaces `favicon-16.png` after the run.
4. Run `npm --prefix web test`: the brand test checks that every linked file exists at its size, that the manifest lists 192, 512 and the maskable 512, and that its colours match the live beam and ground; the contrast test checks the theme. Then rerun the critique loop and update the colour tables above.

Without `mark.svg` the script draws the placeholder: the wordmark in Archivo on the beam colour, and its first letter at 16 and 32px, where the whole word cannot be read.

## Space, radius, elevation

Spacing is a 4px base with a deliberate compressed step for dense tables: 2, 4, 6, 8, 12, 16, 24, 32, 48. Table rows use 6/12 (vertical/horizontal) padding; forms use 8/12; page gutters 24 at 1024 and above and 16 below.

| Radius token | Value | Applies to |
|---|---|---|
| `--lt-radius-control` | 4px | Buttons, inputs, selects, the badge |
| `--lt-radius-panel` | 6px | Panels, dialogs, menus, toasts |
| none | 0 | Tables inside panels, the top beam, meter cells |

Shadows are for layers that float over content only: menus, select popovers, dialogs and toasts share `--lt-shadow-float`. Static panels carry a 1px concrete border and no shadow.

## Motion

Motion only answers an action: a dialog or menu opens (opacity and a 4px translate, 140ms), a toast enters (opacity, 160ms). No entrance animation on page load, no hover lift, no `transition: all`. Every transition is disabled under `prefers-reduced-motion: reduce`.

## Layout concept

The shell is a doorway. A full-width slate beam (48px) carries the brand mark (the `BrandMark` slot: the plain wordmark until a logo is chosen), the section links and the account menu; the page below is the opening. The active section is marked by a 3px brick bar under its link. Content is left aligned on a 12-column grid with a 1200px maximum; tables span the content width.

```
+--------------------------------------------------------------------------+
| lintel          Properties  Occupancy  Statements  Payments    you@ v    |  slate beam
|                 ==========                                               |  brick bar under active
+--------------------------------------------------------------------------+
  Properties / PROP-001                                                        breadcrumb only when nested
  Synthetic Lintel Property                                                    page title (Archivo 24)
  18 of 22 places are taken across 5 units. 1 unit has a restricted place.     one sentence from the API
  +----------------------------------------------------------------------+
  | Unit    Capacity  Occupants  Places                      Availability |  table header
  |----------------------------------------------------------------------|
  | U-1205       6         6     [######]                    Occupied    |  capacity meter
  | U-2101       4         3     [###.]                      Occupied    |
  | U-2104       2         0     [//]                        Restricted  |  amber hatch, one badge
  +----------------------------------------------------------------------+
```

The capacity meter is the one bold element of the Ledger screens: one square cell per place a room or unit can hold, filled slate when taken, outlined in `--lt-line-strong` when vacant, amber-hatched with an amber-ink edge when restricted. It is drawn as inline SVG (a pattern fill, not a CSS gradient). It encodes the derived capacity and occupants the API returns (ADR0020 D1) and has a text equivalent ("6 of 6 taken") for assistive technology. Above 12 places it switches to a single proportional bar so the cell row never wraps.

Staff screens below 768px keep the beam to the mark, the current section and a Menu trigger; the other sections move into that menu with the account items, and dense tables become labelled row lists (one block per row, the same fields). Tenant screens at 375px are a single column: the beam shrinks to the mark and two links, the statement total sits at the top in Archivo 32, then the line table, which stays a table (description, amount) with the allocation trace under each utility line.

## Components (built once, tokens only)

Button (primary filled slate, secondary outlined, quiet text), text input, select (Radix), menu (Radix dropdown), tooltip (Radix), tabs (Radix), table, dialog (Radix), form field (label, hint, error), toast (Radix), empty state, status badge, money, date, capacity meter. Each has default, hover, focus-visible (2px slate ring with 2px offset), active, disabled, loading and error states where the state applies; the [component gallery](../../web/src/components/ui/README.md) lists them. Radix supplies keyboard and focus behavior only; all styling comes from tokens.

Rules: one filled primary button per screen; no icon in front of buttons; one badge per row at most, and in long lists an exception state is colored text, not a badge, so a page of overdue bills is not a column of chips; links never end in an arrow; meta lines are separate cells or sentences, never "A · B · C".

## Copy

Plain, sentence case, active voice, the same verb through a flow ("Record payment" button, "Payment recorded" toast). Every number on screen comes from the API. Money is PHP with two decimals and tabular figures (`PHP 5,550.00` is written `₱5,550.00`); dates are shown in Asia/Manila as `17 Oct 2026`. API problem codes map to human copy that says what happened and how to fix it (web/src/api/problems.ts); the server `detail` is shown under it so the reason is never hidden (NFR-USE-002).

| Code | Copy |
|---|---|
| INVALID_CREDENTIALS | That email and password do not match an active account. Check both and sign in again. |
| SESSION_INVALID | Your session ended. Sign in again to continue. |
| ACCOUNT_LOCKED | Too many failed sign-ins. Wait until the time shown, then try again. |
| FORBIDDEN, FORBIDDEN_ROLE | Your account cannot do this. Ask an administrator if you need access. |
| CSRF_ORIGIN, CSRF_TOKEN | The page lost its security token. Reload the page and repeat the action. |
| NOT_FOUND | Nothing with that code is in your properties. Check the code or go back to the list. |
| DUPLICATE_RESOURCE | That code or reference is already used. Choose a different one. |
| ALREADY_PAID | The amount is more than what is still due on the final bill. Lower the amount. (Deposit apply only: since contract 1.3.0 a payment above the due is accepted and the excess is carried forward as credit, ADR0021; the refund payout dialog has its own copy.) |
| CAPACITY_EXCEEDED | The room is full for those dates. Pick another place or other dates. |
| RATE_LIMITED | Too many requests in a short time. Wait a moment, then repeat the action. |

## Plan review: would this be produced for any similar app?

The plan was written, then checked against the two sources' default clusters and a thought experiment ("design an admin UI for a rental app"). What changed:

1. Cream ground with a terracotta accent. The locked brand pairs plaster #F6F3EE with brick #C2603F, which is the first cluster the frontend-design guidance names. The brand is binding, so the colors stay; the default is broken by proportion and role instead: slate is the dominant color (beam, buttons, text derived from it), white working sheets sit on the plaster, brick appears only as the beam in the mark and the active-section bar, and there is no serif anywhere. First draft used brick for primary buttons (the brand table allows "key actions"); revised to slate so brick never becomes a call-to-action color.
2. Left sidebar with icon per item. The first wireframe was the generic admin sidebar with an icon on every link. Revised to the beam: section links in the top bar, no icons, which ties the shell to the product name and leaves the full width to tables.
3. Dashboard stat row. The first property screen had four big-number tiles (units, places, occupied, restricted). Replaced by one sentence built from the same API numbers and the table with the capacity meter, which carries the per-unit detail the tiles hid.
4. Status pills. The first unit table had a colored pill per availability value. Revised: vacant and occupied are plain words (sage ink for vacant), and only restricted gets the amber badge, so a row carries one badge at most and the exception is what stands out.
5. Monospace codes. Unit and bed codes were first set in a monospace face. Revised to Work Sans 560 with tabular figures; codes are names people say aloud, not terminal output.
6. One radius everywhere. The first token draft had 8px on all surfaces. Revised to the three-step scale above (4 controls, 6 panels, 0 tables and the beam).

## Print

Statements print on A4 (`@page` 16 x 14 mm margins); payment receipts print on an 80 mm thermal roll (named page `receipt80`, 80 x 200 mm, since CSS cannot size a page to its content) or on A4. The rules live in web/src/styles/print.css as static CSS (the CSP allows no inline style element). Paper is ink on white: no plaster ground, no beam, no colored badge (status is a word), 2px ink rules under the header and around the total, hairline rows. The brand area is the plain "lintel" wordmark set in Archivo; no mark is drawn until a logo is chosen. Every amount is tabular; the footer states the currency and the Asia/Manila print time. On screen the sheet sits on the plaster under a toolbar (back link, paper choice, the one Print button) that never prints.

## Critique loop

Every screen is screenshot with headless Chromium (playwright-core) against the real API on a PostgreSQL 16 database built from the four seeds, at 1280 and 1024 wide, and 375 for tenant screens. Each screen is scored 100 minus (8 x Critical + 4 x High + 1.5 x Medium) against the banned list; a screen ships at 90 or more with zero Critical. Scores and screenshots live under docs/07-testing/evidence/ per slice.

## Usability refinement (2026-11-11)

The [usability batch](usability-batch.md) adds shared form feedback and scrolling
dialog footers. Names precede secondary public codes; tenant statement technical
references use a closed disclosure. A refusal identical to the friendly copy
appears once, while every distinct server detail stays verbatim. Scrollable
tables have a named, focusable containing region for keyboard access.
