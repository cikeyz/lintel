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
const ALL = [1280, 1024, 375];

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
  ['statements', 'tenant', '/statements', TENANT, 'BILL-TEN-1205-03'],
  ['statement-detail', 'tenant', '/statements/BILL-TEN-1205-03', TENANT, 'Lines and totals'],
  ['statement-not-found', 'tenant', '/statements/BILL-TEN-1205-04', [375], 'Statement not found'],
  ['bills', 'landlord', '/bills', DESKTOP, 'BILL-TEN-1205-01'],
  ['bills-overdue', 'landlord', '/bills?status=overdue', [1280], 'BILL-TEN-1205-01'],
  ['bill-detail', 'landlord', '/bills/BILL-TEN-1205-04', DESKTOP, 'Payments on this bill'],
  ['payment-dialog', 'landlord', '/bills/BILL-TEN-1205-04#pay-open', DESKTOP, 'Still due on this bill'],
  // Contract 1.3.0 (ADR0021): an amount above the remaining due is accepted; the excess becomes credit.
  ['payment-over', 'landlord', '/bills/BILL-TEN-1205-04#pay-hint-6,000.00', DESKTOP, 'It will be carried forward as credit'],
  ['payment-credit', 'landlord', '/bills/BILL-TEN-1205-04#pay-submit-6,000.00', [1280], 'carried forward as credit to the next bill.'],
  ['bill-credit-forwarded', 'landlord', '/bills/BILL-TEN-1205-04', DESKTOP, 'Carried forward as credit'],
  ['payment-nothing-due', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01#pay-hint-200.00', [1280], 'Nothing is due on this bill'],
  ['payment-credit-final', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01#pay-submit-200.00', [1280], 'carried forward as credit to the next bill.'],
  ['bill-credit-applied', 'landlord', '/bills/BILL-TEN-1205-01', DESKTOP, 'Credit applied'],
  ['payment-credit-tenant', 'landlord', '/bills/BILL-TEN-1205-03#pay-submit-5,800.00', [1280], 'carried forward as credit to the next bill.'],
  ['statement-credit', 'tenant', '/statements/BILL-TEN-1205-03', TENANT, 'Carried forward as credit'],
  // Contract 1.4.0 (ADR0022): credit left after a closed stay's bills and deposit settlement is a refund owed.
  // The scenario (overpayment, close, deposit refund and settlement of TEN-1205-03) is posted through the API first.
  ['statement-refund', 'tenant', '/statements/FINAL-CYC-2026-09-TEN-1205-03', TENANT, 'Refund owed to you'],
  // Contract 1.5.0: the tenant reads its own stays' refunds, owed and paid.
  ['statements-refund', 'tenant', '/statements', TENANT, 'Not paid out yet'],
  ['bill-no-refund', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-01', [1280], 'No credit refund'],
  ['bill-refund-owed', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03', DESKTOP, 'Owed to the tenant'],
  ['refund-payout-dialog', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03#refund-open', DESKTOP, 'Record refund payout'],
  ['refund-payout-missing', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03#refund-empty', [1280], 'Enter the reference of the transfer'],
  ['refund-payout-recorded', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03#refund-submit', [1280], 'Refund payout recorded'],
  ['bill-refund-paid', 'landlord', '/bills/FINAL-CYC-2026-09-TEN-1205-03', DESKTOP, 'Paid, reference'],
  ['statement-refund-paid', 'tenant', '/statements/FINAL-CYC-2026-09-TEN-1205-03', TENANT, 'Reference UI-PAYOUT'],
  ['statements-refund-paid', 'tenant', '/statements', TENANT, 'Reference UI-PAYOUT'],
  // Staff inspections and the ADR0023 damage charge (contract 1.6.0). INSP-OUT-TEN-1205-02 is made
  // chargeable by web/e2e/seed-inspections.ts (reports filed in SQL; the condition recorded and the
  // inspection performed through the API as ui.landlord); charge-submit and charge-stale each write one charge
  // there, so each runs on a fresh copy of the database (LINTEL_ONLY selects the run).
  ['inspections', 'landlord', '/inspections', ALL, 'INSP-OUT-TEN-1205-02'],
  ['inspections-filtered', 'landlord', '/inspections?tenancyCode=TEN-1205-02', ALL, 'match these filters'],
  ['inspections-empty', 'landlord', '/inspections?assetCode=ASSET-U-9999', [1280], 'No inspections match'],
  ['inspection-move-in', 'landlord', '/inspections/INSP-IN-TEN-1205-01', ALL, 'Condition recorded'],
  ['inspections-admin', 'admin', '/inspections', [1280], 'INSP-OUT-TEN-1205-01'],
  ['inspection-charged', 'landlord', '/inspections/INSP-OUT-TEN-1205-01', ALL, 'Charged on the final bill'],
  ['inspection-ready', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'can be charged'],
  ['charge-dialog', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-open', ALL, 'Damage reports to charge'],
  ['charge-missing', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-empty', [1280, 375], 'Choose at least one damage report'],
  ['charge-submit', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-submit', [1280], 'Damage charge recorded'],
  ['charge-stale', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-stale', [1280], 'already recorded for this inspection'],
  ['charge-stale-narrow', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#charge-stale', [375], 'already recorded for this inspection'],
  ['inspection-recorded', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'Charged on the final bill'],
  ['inspection-tenant', 'tenant', '/inspections/INSP-OUT-TEN-1205-01', TENANT, 'Not available'],
  // The ADR0024 perform write (contract 1.7.0) on the seeds' pending INSP-OUT-TEN-1205-02, run on a fresh
  // database after seed-inspections.ts --reports-only (its damage reports filed, still pending): the checklist, Record condition, Mark inspection performed, and
  // the damage charge panel that follows without a reload. cond-submit and perform-submit each write, so
  // the shots run in this order; perform-stale runs on its own fresh copy (LINTEL_ONLY selects the run).
  // A pending move-in: web/e2e/seed-move-in.ts assigns TEN-1205-07 through POST /v1/tenancies first.
  ['inspection-checklist-move-in', 'landlord', '/inspections/INSP-IN-TEN-1205-07', ALL, '0 of 1 asset recorded'],
  ['inspection-tenant-pending', 'tenant', '/inspections/INSP-IN-TEN-1205-07', TENANT, 'Not available'],
  ['inspection-checklist', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, '0 of 1 asset recorded'],
  ['condition-dialog', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#cond-open', [1280, 375], 'A recorded condition cannot be changed'],
  ['condition-missing', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#cond-empty', [1280], 'Describe the condition'],
  ['condition-submit', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#cond-submit', [1280], 'Condition recorded'],
  ['inspection-checklist-complete', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'has a recorded condition'],
  ['perform-dialog', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-open', [1280, 375], 'becomes final'],
  ['perform-submit', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-submit', [1280], 'Inspection performed'],
  ['inspection-performed', 'landlord', '/inspections/INSP-OUT-TEN-1205-02', ALL, 'Condition at move-in and move-out'],
  ['perform-stale', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-stale', [1280], 'marked performed while the page was open'],
  ['perform-stale-narrow', 'landlord', '/inspections/INSP-OUT-TEN-1205-02#perform-stale', [375], 'marked performed while the page was open'],
];

// LINTEL_ONLY=<regex> limits the run to the matching shot names.
const only = process.env.LINTEL_ONLY ? new RegExp(process.env.LINTEL_ONLY) : null;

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
  if (only && !only.test(name)) continue;
  const ctx = await contextFor(role);
  for (const width of widths) {
    const page = await ctx.newPage();
    const errors = [];
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', e => errors.push(String(e)));
    await page.setViewportSize({ width, height: width === 375 ? 812 : 800 });
    const [clean, hash] = path.split('#');
    await page.goto(`${base}${clean}`);
    if (hash?.startsWith('pay')) {
      // Payment dialog states on a disposable database: pay-open, pay-hint-<amount>
      // (typed, not sent) and pay-submit-<amount> (writes one synthetic payment).
      const [, mode, pesos] = hash.split(/-(open|hint|submit)-?/);
      await page.getByRole('button', { name: 'Record payment' }).first().waitFor({ timeout: 15000 });
      await page.getByRole('button', { name: 'Record payment' }).first().click();
      if (mode !== 'open') {
        await page.getByLabel('Transaction reference').fill(`UI-${mode.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`);
        await page.getByLabel('Amount in pesos').fill(pesos);
        if (mode === 'submit') await page.getByRole('dialog').getByRole('button', { name: 'Record payment' }).click();
      }
    }
    if (hash?.startsWith('refund')) {
      // Refund payout dialog states: refund-open, refund-empty (sent without a
      // reference, nothing written) and refund-submit (writes one synthetic payout).
      const table = page.getByRole('table', { name: /Credit refunds of/ });
      await table.getByRole('button', { name: 'Record payout' }).first().waitFor({ timeout: 15000 });
      await table.getByRole('button', { name: 'Record payout' }).first().click();
      if (hash === 'refund-empty') await page.getByRole('dialog').getByRole('button', { name: 'Record payout' }).click();
      if (hash === 'refund-submit') {
        await page.getByLabel('Transaction reference').fill(`UI-PAYOUT-${Date.now().toString(36).toUpperCase()}`);
        await page.getByRole('dialog').getByRole('button', { name: 'Record payout' }).click();
      }
    }
    if (hash?.startsWith('charge')) {
      // Damage charge dialog states: charge-open, charge-empty (sent with nothing chosen, nothing
      // written), charge-submit (writes the charge) and charge-stale (a second page records the
      // charge while this dialog is open, then this one is sent and answered 409).
      const fill = async p => {
        await p.getByRole('button', { name: 'Record damage charge' }).first().waitFor({ timeout: 15000 });
        await p.getByRole('button', { name: 'Record damage charge' }).first().click();
        if (hash === 'charge-open' || hash === 'charge-empty') return;
        await p.getByRole('dialog').getByRole('checkbox').first().check();
        await p.getByLabel('Amount in pesos').fill('2,750.00');
        await p.getByLabel('Evidence references').fill('EV-5b0e8c8a-1d2f-4c3b-9a7e-2f6d1c0b9e41');
      };
      await fill(page);
      if (hash === 'charge-empty') await page.getByRole('dialog').getByRole('button', { name: 'Record damage charge' }).click();
      if (hash === 'charge-stale') {
        const other = await ctx.newPage();
        await other.setViewportSize({ width: 1280, height: 800 });
        await other.goto(`${base}${clean}`);
        await fill(other);
        await other.getByRole('dialog').getByRole('button', { name: 'Record damage charge' }).click();
        await other.getByText('Damage charge recorded').first().waitFor({ timeout: 15000 });
        await other.close();
      }
      if (hash === 'charge-submit' || hash === 'charge-stale') await page.getByRole('dialog').getByRole('button', { name: 'Record damage charge' }).click();
      if (hash === 'charge-submit') await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
    }
    if (hash?.startsWith('cond') || hash?.startsWith('perform')) {
      // Checklist states: cond-open, cond-empty (sent with no condition, nothing written), cond-submit
      // (records the asset through POST /v1/condition-records), perform-open, perform-submit (performs
      // through POST /v1/inspections/{code}/complete) and perform-stale (the asset is recorded, a second
      // page performs while this dialog is open, then this one is sent and answered 422).
      const record = async p => {
        await p.getByRole('button', { name: 'Record condition' }).first().click();
        await p.getByLabel('Condition', { exact: true }).fill('damaged');
        await p.getByLabel('Notes', { exact: true }).fill('Synthetic cabinet door split at the hinge');
        await p.getByRole('dialog').getByRole('button', { name: 'Record condition' }).click();
        await p.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
      };
      const panel = page.getByRole('region', { name: 'Checklist' });
      await panel.waitFor({ timeout: 15000 });
      await panel.getByRole('button').first().waitFor({ timeout: 15000 });
      if (hash.startsWith('cond')) {
        if (hash === 'cond-submit') await record(page);
        else {
          await page.getByRole('button', { name: 'Record condition' }).first().click();
          if (hash === 'cond-empty') await page.getByRole('dialog').getByRole('button', { name: 'Record condition' }).click();
        }
      } else {
        if (await page.getByRole('button', { name: 'Record condition' }).count()) await record(page);
        await page.getByRole('button', { name: 'Mark inspection performed' }).click();
        if (hash === 'perform-stale') {
          const other = await ctx.newPage();
          await other.setViewportSize({ width: 1280, height: 800 });
          await other.goto(`${base}${clean}`);
          await other.getByRole('button', { name: 'Mark inspection performed' }).click();
          await other.getByRole('dialog').getByRole('button', { name: 'Mark performed' }).click();
          await other.getByText('Inspection performed').first().waitFor({ timeout: 15000 });
          await other.close();
        }
        if (hash === 'perform-submit' || hash === 'perform-stale') await page.getByRole('dialog').getByRole('button', { name: 'Mark performed' }).click();
        if (hash === 'perform-submit') await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 15000 });
      }
    }
    if (hash === 'bad') {
      await page.getByLabel('Email').fill(ACCOUNTS.landlord);
      await page.getByLabel('Password').fill('not-the-password-for-this');
      await page.getByRole('button', { name: 'Sign in' }).click();
    }
    try {
      await page.getByText(ready, { exact: false }).first().waitFor({ timeout: 15000 });
    } catch (error) {
      // Keep what the page showed when the ready text never came, for the critique notes.
      await page.screenshot({ path: join(out, `${name}-${width}-not-ready.png`) });
      throw error;
    }
    // A panel still loading its list is not the state under review: wait for every Loading status to go.
    await page.waitForFunction(() => ![...document.querySelectorAll('[role="status"]')].some(e => /^Loading/.test(e.textContent ?? '')), null, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    const file = join(out, `${name}-${width}.png`);
    // A dialog overlay is fixed to the viewport, so dialog states are captured at viewport size.
    await page.screenshot({
      path: file,
      fullPage:
        !(hash?.startsWith('pay') || hash?.startsWith('refund') || hash?.startsWith('charge') || hash?.startsWith('cond') || hash?.startsWith('perform')) ||
        hash.startsWith('pay-submit') || hash === 'refund-submit' || hash === 'charge-submit' || hash === 'cond-submit' || hash === 'perform-submit',
    });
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
