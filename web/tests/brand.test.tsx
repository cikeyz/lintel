// @vitest-environment jsdom
// The brand drop-in (docs/04-ui/design-language.md, Theme and brand swap):
// one tokens file for every colour, one logo slot, one assets folder.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { liveColours } from '../scripts/theme.ts';
import { brand } from '../src/brand';
import { BrandMark } from '../src/components/BrandMark';

const web = join(__dirname, '..');
const src = join(web, 'src');
const brandDir = join(web, 'public', 'brand');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap(name => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|css)$/.test(name) && !name.endsWith('.d.ts') ? [path] : [];
  });
}

function pngSize(path: string): [number, number] {
  const b = readFileSync(path);
  expect(b.subarray(1, 4).toString('latin1')).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('one colour source', () => {
  it('declares no colour literal outside tokens.css and src/styles/themes/', () => {
    const literal = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(|\blab\(/;
    const offenders = files(src)
      .filter(p => !p.endsWith(join('styles', 'tokens.css')) && !p.includes(join('styles', 'themes')))
      .filter(p => literal.test(readFileSync(p, 'utf8').replace(/url\(#[\w-]+\)|`url\(#\$\{[^}]+\}\)`/g, '')))
      .map(p => p.slice(src.length + 1));
    expect(offenders).toEqual([]);
  });
  it('keeps colour literals in tokens.css inside its :root block', () => {
    const tokens = readFileSync(join(src, 'styles', 'tokens.css'), 'utf8');
    expect(/#[0-9a-fA-F]{6}\b/.test(tokens.slice(tokens.indexOf('@theme')))).toBe(false);
  });
});

describe('BrandMark logo slot', () => {
  it('renders the chosen logo from the brand folder with the product name', () => {
    expect(brand.logo).toEqual({ src: '/brand/logo-on-beam.svg', width: 508, height: 140 });
    render(<BrandMark />);
    const img = screen.getByRole('img', { name: 'Lintel' });
    expect(img.getAttribute('src')).toBe('/brand/logo-on-beam.svg');
    expect(img.className).toContain('h-24');
  });
  it('falls back to the plain wordmark when no logo is passed', () => {
    const { container } = render(<BrandMark logo={null} />);
    expect(container.textContent).toBe('lintel');
    expect(container.querySelector('svg, img')).toBeNull();
  });
  it('is the only mark the app header and sign-in render', () => {
    for (const file of ['shell/AppShell.tsx', 'pages/SignIn.tsx']) {
      const text = readFileSync(join(src, file), 'utf8');
      expect(text).toContain('<BrandMark />');
    }
    expect(existsSync(join(src, 'components', 'Mark.tsx'))).toBe(false);
  });
});

describe('brand assets folder (web/public/brand/)', () => {
  const html = readFileSync(join(web, 'index.html'), 'utf8');
  const manifest = JSON.parse(readFileSync(join(brandDir, 'manifest.webmanifest'), 'utf8'));
  const live = liveColours();

  it('index.html links only files that exist in the brand folder', () => {
    const hrefs = [...html.matchAll(/<link[^>]+href="([^"]+)"/g)].map(m => m[1]);
    expect(hrefs.length).toBeGreaterThanOrEqual(4);
    for (const href of hrefs) {
      expect(href.startsWith('/brand/'), href).toBe(true);
      expect(existsSync(join(web, 'public', href)), href).toBe(true);
    }
  });
  it('ships every icon size at its stated pixel size', () => {
    const sizes: Record<string, number> = {
      'favicon-16.png': 16,
      'favicon-32.png': 32,
      'apple-touch-icon.png': 180,
      'icon-192.png': 192,
      'icon-512.png': 512,
      'icon-maskable-512.png': 512,
    };
    for (const [file, size] of Object.entries(sizes)) expect(pngSize(join(brandDir, file)), file).toEqual([size, size]);
  });
  it('lists 192, 512 and a maskable 512 in the manifest', () => {
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ src: '/brand/icon-192.png', sizes: '192x192', purpose: 'any' }),
        expect.objectContaining({ src: '/brand/icon-512.png', sizes: '512x512', purpose: 'any' }),
        expect.objectContaining({ src: '/brand/icon-maskable-512.png', sizes: '512x512', purpose: 'maskable' }),
      ]),
    );
    for (const icon of manifest.icons) expect(existsSync(join(web, 'public', icon.src)), icon.src).toBe(true);
  });
  it('colours the manifest and the browser chrome with the live theme (rerun npm run brand:icons after a switch)', () => {
    expect(manifest.theme_color).toBe(live.beam);
    expect(manifest.background_color).toBe(live.ground);
    expect(/<meta name="theme-color" content="(#[0-9a-f]{6})"/.exec(html)?.[1]).toBe(live.beam);
  });
  it('points a chosen logo at the brand folder', () => {
    if (brand.logo) {
      expect(brand.logo.src.startsWith('/brand/')).toBe(true);
      expect(existsSync(join(web, 'public', brand.logo.src))).toBe(true);
    }
  });
});
