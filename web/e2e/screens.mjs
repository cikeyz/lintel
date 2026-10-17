// Critique-loop screenshots: headless Chromium against the running SPA
// (vite preview, /v1 proxied to the real API on a seeded PostgreSQL 16).
// Usage: LINTEL_UI_PASSWORD=... node e2e/screens.mjs <out-dir> [base-url]
// CHROMIUM_PATH overrides the browser binary (default /usr/bin/chromium).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'screens';
const base = process.argv[3] ?? 'http://127.0.0.1:4173';
const password = process.env.LINTEL_UI_PASSWORD;
if (!password) throw new Error('LINTEL_UI_PASSWORD is required');
mkdirSync(out, { recursive: true });

const ACCOUNTS = { admin: 'ui.admin@example.test', landlord: 'ui.landlord@example.test', tenant: 'ui.tenant@example.test' };
const DESKTOP = [1280, 1024];
const TENANT = [1280, 1024, 375];

// name, role (null = signed out), path, widths, ready text
const SHOTS = JSON.parse(process.env.LINTEL_SHOTS ?? 'null') ?? [
  ['sign-in', null, '/sign-in', [1280, 1024, 375], 'Sign in'],
  ['sign-in-error', null, '/sign-in#bad', [1280], 'do not match'],
  ['properties', 'landlord', '/properties', DESKTOP, 'Synthetic Lintel Property'],
  ['property-detail', 'landlord', '/properties/PROP-001', DESKTOP, 'U-1205'],
  ['unit-detail', 'landlord', '/units/U-1205', DESKTOP, 'Rooms and bed spaces'],
  ['occupancy', 'landlord', '/occupancy', DESKTOP, 'U-2104'],
  ['account-admin', 'admin', '/account', DESKTOP, 'Every property'],
  ['account-tenant', 'tenant', '/account', TENANT, 'T-0003'],
  ['not-found', 'landlord', '/units/U-9999', DESKTOP, 'Nothing with that code'],
  ['not-allowed-tenant', 'tenant', '/properties', TENANT, 'Not available'],
];

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', args: ['--no-sandbox'] });
const log = [];
const contexts = {};

async function contextFor(role) {
  if (role === null) return browser.newContext({ reducedMotion: 'reduce' });
  if (contexts[role]) return contexts[role];
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}/sign-in`);
  await page.getByLabel('Email').fill(ACCOUNTS[role]);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL(url => !url.pathname.startsWith('/sign-in'), { timeout: 15000 });
  await page.close();
  contexts[role] = ctx;
  return ctx;
}

for (const [name, role, path, widths, ready] of SHOTS) {
  const ctx = await contextFor(role);
  for (const width of widths) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', e => errors.push(String(e)));
    await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
    const [clean, hash] = path.split('#');
    await page.goto(`${base}${clean}`);
    if (hash === 'bad') {
      await page.getByLabel('Email').fill(ACCOUNTS.landlord);
      await page.getByLabel('Password').fill('not-the-password-for-this');
      await page.getByRole('button', { name: 'Sign in' }).click();
    }
    await page.getByText(ready, { exact: false }).first().waitFor({ timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const file = join(out, `${name}-${width}.png`);
    await page.screenshot({ path: file, fullPage: true });
    // Overflow probe: no horizontal page scroll, no clipped nav or buttons.
    const probe = await page.evaluate(() => {
      const docW = document.documentElement.scrollWidth;
      const clipped = [...document.querySelectorAll('button, nav a, header a')]
        .filter(el => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().height > 48)
        .map(el => el.textContent?.trim());
      return { horizontalOverflow: docW > window.innerWidth, clipped };
    });
    log.push({ name, role, width, file, errors, ...probe });
    await page.close();
  }
}
await browser.close();
writeFileSync(join(out, 'screens.json'), JSON.stringify(log, null, 2) + '\n');
console.log(JSON.stringify(log.map(l => ({ s: `${l.name}-${l.width}`, e: l.errors.length, o: l.horizontalOverflow, c: l.clipped })), null, 0));
