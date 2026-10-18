// WCAG AA contrast for every foreground and ground pair the web UI draws,
// measured for the live tokens (tokens.css) and for each brand theme in
// src/styles/themes/. A pair under its floor fails the suite: text 4.5:1,
// large text (24px and up, or 18.66px bold) 3:1, non-text UI parts (borders
// that identify a control, state indicators, meter cells, focus ring) 3:1
// (WCAG 2.2 SC 1.4.3 and 1.4.11). Disabled controls are exempt (SC 1.4.3).
// Pairs are listed from the component classes in src/ (Button, Field, Notice,
// Badge, Table, Menu, Tooltip, AppShell, CapacityMeter) and
// docs/04-ui/design-language.md. Run alone: npm --prefix web run contrast
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrast, over, themeColours, themesDir } from '../scripts/theme.ts';

type Kind = 'text' | 'large' | 'ui';
const FLOOR: Record<Kind, number> = { text: 4.5, large: 3, ui: 3 };

// [foreground, ground, kind, where]. A ground written 'role/NN' is that role at
// NN percent over the surface, as Tailwind composites bg-role/NN.
const PAIRS: [string, string, Kind, string][] = [
  ['ink', 'surface', 'text', 'body text on panels and tables'],
  ['ink', 'ground', 'text', 'page titles and text on the page ground'],
  ['ink', 'beam-tint', 'text', 'menu and select items under the highlight'],
  ['ink', 'beam-tint/60', 'text', 'hovered table row and checkbox row'],
  ['ink', 'ground/60', 'text', 'grouped row in the unit table'],
  ['ink', 'danger-tint', 'text', 'server reason in a problem notice'],
  ['ink', 'danger-tint/60', 'text', 'invalid checkbox row'],
  ['ink', 'danger-tint/40', 'text', 'invalid input'],
  ['ink-2', 'surface', 'text', 'secondary text, column heads, placeholders'],
  ['ink-2', 'ground', 'text', 'secondary text on the page ground'],
  ['ink-2', 'beam-tint/60', 'text', 'secondary text in a hovered row'],
  ['beam', 'surface', 'text', 'secondary and quiet buttons, links'],
  ['beam', 'ground', 'text', 'links on the page ground'],
  ['beam', 'beam-tint', 'text', 'secondary button hover'],
  ['on-beam', 'beam', 'text', 'primary button, active section, wordmark'],
  ['on-beam', 'beam-hover', 'text', 'primary button hover'],
  ['on-beam', 'ink', 'text', 'primary button pressed, tooltip'],
  ['on-beam-2', 'beam', 'text', 'inactive sections and the account menu on the beam'],
  ['sage-ink', 'surface', 'text', 'Vacant and Paid'],
  ['amber-ink', 'surface', 'text', 'Overdue, Pending and a changed condition'],
  ['amber-ink', 'amber-tint', 'text', 'the badge'],
  ['danger', 'surface', 'text', 'field errors and alerts'],
  ['danger', 'danger-tint', 'text', 'problem notice title'],
  ['surface', 'danger', 'text', 'destructive button'],
  ['surface', 'ink', 'text', 'destructive button hover'],
  ['ink', 'ground', 'large', 'statement total and sign-in title'],
  ['line-strong', 'surface', 'ui', 'input, select and secondary button borders'],
  ['line-strong', 'ground', 'ui', 'input borders on the page ground'],
  ['danger', 'surface', 'ui', 'invalid input border'],
  ['beam', 'surface', 'ui', 'focus ring, taken meter cell, checkbox'],
  ['surface', 'beam', 'ui', 'focus ring inner band on the beam'],
  ['amber-ink', 'surface', 'ui', 'restricted meter cell edge'],
  ['accent', 'beam', 'ui', 'active-section bar under the link on the beam'],
];

// Measured failures of the live palette, kept visible instead of hidden: the
// suite fails if one starts to pass (drop it here) or another pair fails.
// accent on beam: brick #C2603F on slate #2F4156 is 2.51:1 (palette-catalogue.md,
// "Accent on tile"); the active section is also named by aria-current and the
// brighter on-beam text, but the bar alone is under 3:1. Fixed by either finalist palette.
const KNOWN: Record<string, string[]> = { current: ['accent on beam (ui)'] };

function ground(colours: Record<string, string>, role: string): string {
  const [name, pct] = role.split('/');
  const hex = colours[name];
  if (!hex) throw new Error(`unknown colour role ${name}`);
  return pct ? over(hex, Number(pct) / 100, colours.surface) : hex;
}

function measure(theme: string) {
  const colours = themeColours(theme);
  return PAIRS.map(([fg, bg, kind, where]) => {
    const ratio = contrast(ground(colours, fg), ground(colours, bg));
    return { pair: `${fg} on ${bg} (${kind})`, ratio: Math.round(ratio * 100) / 100, floor: FLOOR[kind], pass: ratio >= FLOOR[kind], where };
  });
}

const themes = ['current', ...readdirSync(themesDir).filter(f => f.endsWith('.css')).map(f => f.replace(/\.css$/, ''))];

describe('WCAG AA contrast of the colour roles (design-language.md, Theme and brand swap)', () => {
  it('finds the live tokens and both finalist themes', () => {
    expect(themes).toEqual(expect.arrayContaining(['current', 'narra-evergreen', 'narra-gold']));
  });
  it.each(themes)('%s: every pair meets its floor', theme => {
    const failing = measure(theme).filter(r => !r.pass);
    expect(failing.map(r => r.pair), JSON.stringify(failing, null, 1)).toEqual(KNOWN[theme] ?? []);
  });
  it.each(themes)('%s: overrides only colour roles that tokens.css declares', theme => {
    const base = Object.keys(themeColours('current'));
    expect(Object.keys(themeColours(theme)).filter(k => !base.includes(k))).toEqual([]);
  });
  it('fails a pair under the floor (the check itself is live)', () => {
    expect(contrast('#777777', '#ffffff')).toBeLessThan(4.5);
    expect(Math.round(contrast('#2f4156', '#f6f3ee') * 100) / 100).toBe(9.43);
    expect(Math.round(contrast('#c2603f', '#2f4156') * 100) / 100).toBe(2.51);
  });
});
