// Reads the colour roles of the web UI from the one tokens file plus the brand
// theme that src/styles/index.css imports (none by default). Used by the
// contrast and brand tests and by scripts/brand-icons.ts, so all three read the
// same values the browser does. Node-only (fs); never bundled.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const stylesDir = join(import.meta.dirname, '..', 'src', 'styles');
export const themesDir = join(stylesDir, 'themes');

/** Hex custom properties declared in the first :root block of a CSS file. */
export function rootColours(css: string): Record<string, string> {
  const body = /:root\s*\{([\s\S]*?)\n\}/.exec(css.replace(/\/\*[\s\S]*?\*\//g, ''))?.[1] ?? '';
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--lt-([\w-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g)) out[m[1]] = m[2].toLowerCase();
  return out;
}

/** The theme file names (without .css) that index.css imports, in order. */
export function activeThemes(indexCss = readFileSync(join(stylesDir, 'index.css'), 'utf8')): string[] {
  const live = indexCss.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...live.matchAll(/@import\s+'\.\/themes\/([\w-]+)\.css'/g)].map(m => m[1]);
}

/** Base tokens with the given theme's overrides applied ('current' = tokens.css alone). */
export function themeColours(theme: string): Record<string, string> {
  const base = rootColours(readFileSync(join(stylesDir, 'tokens.css'), 'utf8'));
  if (theme === 'current') return base;
  return { ...base, ...rootColours(readFileSync(join(themesDir, `${theme}.css`), 'utf8')) };
}

/** The colours the shipped bundle uses: tokens.css plus every theme index.css imports. */
export function liveColours(): Record<string, string> {
  return activeThemes().reduce((acc, t) => ({ ...acc, ...rootColours(readFileSync(join(themesDir, `${t}.css`), 'utf8')) }), themeColours('current'));
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}
function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
/** A colour at alpha over an opaque ground, as the browser composites a Tailwind /NN modifier. */
export function over(fg: string, alpha: number, ground: string): string {
  const a = rgb(fg);
  const b = rgb(ground);
  return '#' + a.map((v, i) => Math.round(v * alpha + b[i] * (1 - alpha)).toString(16).padStart(2, '0')).join('');
}
/** WCAG 2.x relative luminance and contrast ratio. */
export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map(channel);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
