// Static guards for docs/04-ui/design-language.md and NFR-SEC-006:
// no HTML injection, no framework default palette, no emoji, em dashes,
// arrow suffixes or middle-dot meta strings in UI source, no gradients.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '..', 'src');
function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|css)$/.test(name) && !name.endsWith('.d.ts') ? [path] : [];
  });
}
const sources = files(root).map(path => ({ path, text: readFileSync(path, 'utf8') }));

function offenders(pattern: RegExp) {
  return sources.filter(s => pattern.test(s.text)).map(s => s.path.slice(root.length + 1));
}

describe('TC-NFR-SEC-006-WEB-01 UI source guards', () => {
  it('never injects raw HTML', () => {
    expect(offenders(/dangerouslySetInnerHTML|\.innerHTML\s*=|outerHTML\s*=/)).toEqual([]);
  });
  it('uses no Tailwind default palette class', () => {
    const palette = '(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(50|[1-9]00|950)';
    expect(offenders(new RegExp(`\\b(bg|text|border|ring|from|via|to|fill|stroke|outline|shadow)-${palette}\\b`))).toEqual([]);
  });
  it('draws no gradients, glass or glow', () => {
    expect(offenders(/gradient|backdrop-blur|backdrop-filter|bg-clip-text|drop-shadow-(?!\*)/)).toEqual([]);
  });
  it('has no emoji, em dash, arrow suffix or middle-dot meta string', () => {
    expect(offenders(/\p{Extended_Pictographic}/u)).toEqual([]);
    expect(offenders(/\u2014/)).toEqual([]);
    expect(offenders(/\u2192|->\s*</)).toEqual([]);
    expect(offenders(/ \u00b7 /)).toEqual([]);
  });
  it('sets no monospace face and no all-caps tracking', () => {
    expect(offenders(/font-mono|monospace|uppercase|tracking-widest|tracking-wider/)).toEqual([]);
  });
  it('uses only the md, lg and xl breakpoints the tokens define', () => {
    // tokens.css resets --breakpoint-* and defines md, lg and xl only, so an sm: class compiles to nothing.
    expect(offenders(/(?<![\w-])(sm|2xl):(?=[\w[!-])/)).toEqual([]);
  });
  it('animates no property with transition-all', () => {
    expect(offenders(/transition-all|transition:\s*all/)).toEqual([]);
  });
});
