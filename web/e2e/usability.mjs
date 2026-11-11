// TC-FR-003-WEB-14: run only on a DISPOSABLE demo database. This appends a payment.
// Usage: LINTEL_UI_PASSWORD=... CHROMIUM_PATH=... node web/e2e/usability.mjs <out> [base]
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright-core';
import { selectCreditBill } from './payment-fixture.mjs';
const out = process.argv[2];
const base = process.argv[3] ?? 'http://127.0.0.1:5174';
const flowOnly = process.env.LINTEL_FLOW_ONLY === '1';
if (!out || !process.env.LINTEL_UI_PASSWORD) throw new Error('Output directory and LINTEL_UI_PASSWORD are required');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium', headless: true });
const results = { mode: flowOnly ? 'flow' : 'flow-and-layout', scans: [], flow: null };
async function body(response) { assert(response.ok(), `HTTP ${response.status()} on ${response.url()}`); return response.json(); }
async function login(page, email) {
  await page.goto(`${base}/sign-in`);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(process.env.LINTEL_UI_PASSWORD);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(url => !url.pathname.startsWith('/sign-in'), {timeout:20000}).catch(async error => { throw new Error(`Sign-in did not complete: ${(await page.getByRole('alert').allTextContents()).join(' ')}`, {cause:error}); });
}
async function shot(page, name, path, width) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto(base + path);
  await page.getByRole('heading', { level: 1 }).waitFor();
  await page.getByText('Loading page', { exact: true }).waitFor({ state: 'hidden' });
  await page.waitForFunction(() => ![...document.querySelectorAll('main [role="status"]')].some(n => /^Loading/.test(n.textContent.trim())));
  const size = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
  assert(size.document <= width, `${name} overflows: ${JSON.stringify(size)}`);
  if (name === 'maintenance' && width === 375) {
    const row = page.getByRole('list', {name:'Maintenance tasks'}).getByRole('listitem').first();
    const action = await row.getByRole('button', {name:/^Complete /}).boundingBox();
    const box = await row.boundingBox();
    assert(box && action && box.width - action.width <= 36, 'Complete spans the phone card');
  }
  const scan = await new AxeBuilder({ page }).analyze();
  const failing = scan.violations.filter(v => ['serious', 'critical'].includes(v.impact));
  assert.equal(failing.length, 0, `${name}: ${JSON.stringify(failing.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })))}`);
  results.scans.push({ name, width, ...size, seriousOrCritical: failing.length });
  await page.screenshot({ path: `${out}/${name}-${width}.png` });
}
try {
  const staffContext = await browser.newContext();
  staffContext.setDefaultTimeout(20000);
  staffContext.setDefaultNavigationTimeout(20000);
  const page = await staffContext.newPage();
  await page.goto(`${base}/sign-in`);
  await page.getByRole('button', { name: 'Sign in' }).click();
  assert.equal(await page.locator(':focus').getAttribute('type'), 'email');
  await login(page, process.env.LINTEL_UI_STAFF ?? 'demo.admin@example.test');
  const bills = await body(await page.request.get(`${base}/v1/bills?limit=100`));
  const stays = await body(await page.request.get(`${base}/v1/tenancies?status=active&limit=100`));
  const chosen = selectCreditBill(bills.items, stays.items);
  assert(chosen, 'An active stay with a regular bill and no other outstanding bills is required for the unused-credit assertion');
  const stayPath = `/stays/${encodeURIComponent(chosen.tenancyCode)}`;
  const billPath = `/bills/${encodeURIComponent(chosen.billNumber)}`;
  await page.goto(base + stayPath);
  await page.getByRole('heading', { name: chosen.tenancyCode, exact: true }).waitFor();
  const before = await body(await page.request.get(`${base}/v1/tenancies/${chosen.tenancyCode}`));
  // Use SPA navigation to retain the warm stay cache.
  await page.getByRole('link', { name: chosen.billNumber, exact: true }).click();
  await page.getByRole('button', { name: 'Record payment', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('combobox', { name: 'Payment method' }).click();
  await page.getByRole('option', { name: 'Cash', exact: true }).click();
  const reference = `UI-BATCH-${Date.now()}`;
  const amountCentavos = chosen.balanceCentavos + 10000;
  await dialog.getByLabel('Transaction reference').fill(reference);
  await dialog.getByLabel('Amount in pesos').fill((amountCentavos / 100).toFixed(2));
  await dialog.getByRole('button', { name: 'Record payment', exact: true }).click();
  await dialog.waitFor({ state: 'detached' });
  const after = await body(await page.request.get(`${base}/v1/bills/${chosen.billNumber}`));
  assert.equal(after.balanceCentavos, 0);
  assert.equal(after.paidCentavos, chosen.paidCentavos + amountCentavos);
  assert.equal(after.creditBalanceCentavos, before.creditBalanceCentavos + 10000);
  await page.getByRole('link', { name: chosen.tenantName, exact: true }).click();
  const expected = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(after.creditBalanceCentavos / 100);
  await page.getByText('Unused credit', { exact: true }).waitFor();
  await page.waitForFunction(expected => { const term = [...document.querySelectorAll('dt')].find(n => n.textContent === 'Unused credit'); return term?.nextElementSibling?.textContent.includes(expected); }, expected);
  results.flow = { billNumber: chosen.billNumber, tenancyCode: chosen.tenancyCode, reference, amountCentavos, before: { balanceCentavos: chosen.balanceCentavos, paidCentavos: chosen.paidCentavos, creditBalanceCentavos: before.creditBalanceCentavos }, after: { balanceCentavos: after.balanceCentavos, paidCentavos: after.paidCentavos, creditBalanceCentavos: after.creditBalanceCentavos } };
  for (const width of flowOnly ? [] : [375, 1024, 1280]) {
    await shot(page, 'bills', '/bills', width);
    await shot(page, 'dashboard', '/dashboard', width);
    await shot(page, 'stay', stayPath, width);
    await shot(page, 'bill', billPath, width);
    await shot(page, 'maintenance', '/maintenance', width);
    await shot(page, 'inspections', '/inspections', width);
  }
  await page.setViewportSize({ width: 375, height: 600 });
  await page.goto(base + billPath);
  await page.getByRole('button', { name: 'Record payment', exact: true }).click();
  const footer = page.getByRole('dialog').getByRole('button', { name: 'Record payment', exact: true });
  const bounds = await footer.boundingBox();
  assert(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 600, 'Dialog submit stays visible on a short phone');
  await page.getByRole('dialog').getByRole('combobox', { name: 'Payment method' }).click();
  await page.getByRole('option', { name: 'Cash', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Transaction reference').fill(reference);
  await page.getByRole('dialog').getByLabel('Amount in pesos').fill('100.00');
  await footer.click();
  await page.getByRole('dialog').getByLabel('Transaction reference').getAttribute('aria-invalid');
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-invalid') === 'true');
  assert.equal(await page.getByRole('dialog').getByLabel('Transaction reference').inputValue(), reference);
  assert.equal(await page.getByRole('dialog').getByLabel('Transaction reference').evaluate(node => node === document.activeElement), true);
  results.refusalPreservesValueAndFocus = true;
  await page.screenshot({ path: `${out}/payment-dialog-375.png` });
  const tenantContext = await browser.newContext();
  tenantContext.setDefaultTimeout(20000);
  tenantContext.setDefaultNavigationTimeout(20000);
  const tenant = await tenantContext.newPage();
  const tenantModules = [];
  tenant.on('request', request => { if (/\/(?:pages|assets)\/(?:Bills|Maintenance|Dashboard|Stays)(?:\.|-)/.test(new URL(request.url()).pathname)) tenantModules.push(request.url()); });
  await login(tenant, process.env.LINTEL_UI_TENANT ?? 'demo.tenant01@example.test');
  const statements = await body(await tenant.request.get(`${base}/v1/statements?limit=100`));
  for (const width of flowOnly ? [] : [375, 1024, 1280]) {
    await shot(tenant, 'statements', '/statements', width);
    await shot(tenant, 'statement', `/statements/${statements.items[0].billNumber}`, width);
  }
  await tenant.goto(base + '/bills');
  await tenant.getByRole('heading', { name: 'Not available for your account' }).waitFor();
  results.tenantStaffGuard = true;
  assert.equal(tenantModules.length, 0, 'Tenant must not load staff-only route modules');
  results.tenantStaffModulesLoaded = tenantModules.length;
  writeFileSync(`${out}/browser.json`, JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify({ scans: results.scans.length, failing: 0, flow: results.flow, refusalPreservesValueAndFocus: results.refusalPreservesValueAndFocus, tenantStaffGuard: true, tenantStaffModulesLoaded: results.tenantStaffModulesLoaded }));
} finally { await browser.close(); }
