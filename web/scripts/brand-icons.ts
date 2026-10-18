// Writes the favicons, the app icons and the web manifest in web/public/brand/
// from one source, in the colours of the live theme (scripts/theme.ts).
//
//   node scripts/brand-icons.ts            (npm --prefix web run brand:icons)
//
// Source, in this order:
//   1. web/public/brand/mark.svg: the chosen square app icon, drawn on its own
//      tile. Rendered at 16, 32, 180, 192 and 512. Optional
//      web/public/brand/mark-maskable.svg is a full-bleed variant for the
//      maskable icon; without it mark.svg is scaled into the 80% safe zone on
//      the beam colour.
//   2. No mark.svg: the neutral placeholder, the wordmark "lintel" in the
//      display face (Archivo) on the beam colour, and its first letter at 16
//      and 32 where the whole word cannot be read. No symbol is invented.
//
// Needs Chromium (CHROMIUM_PATH, default /usr/bin/chromium). CI does not run it;
// tests/brand.test.ts checks the files it writes.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { liveColours } from './theme.ts';

const web = join(import.meta.dirname, '..');
const out = join(web, 'public', 'brand');
const c = liveColours();
const mark = join(out, 'mark.svg');
const maskable = join(out, 'mark-maskable.svg');
const font = readFileSync(join(web, 'node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2')).toString('base64');

const ICONS = [
  { file: 'favicon-16.png', size: 16, kind: 'small' },
  { file: 'favicon-32.png', size: 32, kind: 'small' },
  { file: 'apple-touch-icon.png', size: 180, kind: 'full' },
  { file: 'icon-192.png', size: 192, kind: 'full' },
  { file: 'icon-512.png', size: 512, kind: 'full' },
  { file: 'icon-maskable-512.png', size: 512, kind: 'maskable' },
] as const;

function svgData(path: string): string {
  return `data:image/svg+xml;base64,${readFileSync(path).toString('base64')}`;
}

function page(size: number, kind: 'small' | 'full' | 'maskable'): string {
  const tile = `margin:0;width:${size}px;height:${size}px;background:${c.beam};display:flex;align-items:center;justify-content:center;overflow:hidden`;
  if (existsSync(mark)) {
    if (kind === 'maskable' && existsSync(maskable)) return `<body style="${tile}"><img src="${svgData(maskable)}" width="${size}" height="${size}">`;
    const inner = kind === 'maskable' ? Math.round(size * 0.8) : size;
    return `<body style="${tile}"><img src="${svgData(mark)}" width="${inner}" height="${inner}">`;
  }
  // Placeholder: the wordmark, sized to the safe zone (maskable keeps it inside the 80% circle).
  const word = kind === 'small' ? 'l' : 'lintel';
  const px = kind === 'small' ? Math.round(size * 0.9) : Math.round(size * (kind === 'maskable' ? 0.2 : 0.27));
  return `<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900;font-stretch:62% 125%}</style>
<body style="${tile}"><span style="font-family:A;font-variation-settings:'wdth' 84;font-weight:720;font-size:${px}px;line-height:1;letter-spacing:-0.01em;color:${c['on-beam']}">${word}</span>`;
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
for (const icon of ICONS) {
  const p = await browser.newPage({ viewport: { width: icon.size, height: icon.size }, deviceScaleFactor: 1 });
  await p.setContent(page(icon.size, icon.kind));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: join(out, icon.file), omitBackground: false });
  await p.close();
  console.log(`wrote public/brand/${icon.file} (${icon.size}x${icon.size}, ${existsSync(mark) ? 'mark.svg' : 'placeholder wordmark'})`);
}
await browser.close();

const manifest = {
  name: 'Lintel',
  short_name: 'Lintel',
  start_url: '/',
  scope: '/',
  display: 'browser',
  background_color: c.ground,
  theme_color: c.beam,
  icons: [
    { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n');
console.log('wrote public/brand/manifest.webmanifest');

// index.html carries the theme colour for the browser chrome; keep it on the live beam.
const indexPath = join(web, 'index.html');
const html = readFileSync(indexPath, 'utf8').replace(/(<meta name="theme-color" content=")#[0-9a-fA-F]{6}(")/, `$1${c.beam}$2`);
writeFileSync(indexPath, html);
console.log(`set index.html theme-color to ${c.beam}`);
