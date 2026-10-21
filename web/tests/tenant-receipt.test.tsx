// @vitest-environment jsdom
// A tenant's own payments and its printable acknowledgement receipt (FR-003,
// FR-005; ADR0034, contract 1.14.0). GET /v1/payments answers a tenant with
// the payments of its own bills; the page shows each one's OR number and
// method ("Not recorded" when none, ADR0029 D10) and links its receipt. The
// receipt is titled an acknowledgement receipt and says it is not a BIR
// official receipt or invoice (D7, D8); staff print the same document.
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Payment, Statement } from '../src/api/types';
import { NOT_BIR_RECEIPT, RECEIPT_TITLE, ReceiptPrintPage } from '../src/pages/Print';
import { TenantPaymentsPage, newestFirst } from '../src/pages/Payments';
import { json, polyfillRadix, problem, renderRoute, signInAs, stubFetch } from './helpers-ui';

const STATEMENT: Statement = {
  billNumber: 'BILL-TEN-1205-03', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-03', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 555000, currency: 'PHP' }],
  billedCentavos: 555000, paidCentavos: 400000, depositAppliedCentavos: 0, balanceCentavos: 155000, creditAppliedCentavos: 0, creditForwardedCentavos: 0,
  creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 155000, currency: 'PHP', status: 'partial',
  propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 3',
  propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B3', spaceLabel: 'B3' },
};
// 2026-10-04 02:00 UTC is 4 Oct 2026, 10:00 on the Asia/Manila clock.
const GCASH: Payment = {
  billNumber: 'BILL-TEN-1205-03', transactionReference: 'GCASH-UI-1', amountCentavos: 300000, creditForwardedCentavos: 0, currency: 'PHP',
  paidAt: '2026-10-04T02:00:00Z', createdAt: '2026-10-04T02:05:00Z', officialReceiptNumber: 'OR-000123', paymentMethod: 'gcash',
};
const CASH: Payment = { ...GCASH, transactionReference: 'CASH-UI-2', amountCentavos: 100000, createdAt: '2026-10-04T03:00:00Z', officialReceiptNumber: null, paymentMethod: 'cash' };
const LEGACY: Payment = { ...GCASH, billNumber: 'BILL-TEN-1205-02', transactionReference: 'REF-OLD-9', amountCentavos: 555000, paidAt: '2026-09-03T02:00:00Z', createdAt: '2026-09-03T02:00:00Z', officialReceiptNumber: null, paymentMethod: null };
const page = (items: Payment[]) => ({ items, page: 1, limit: 100, total: items.length });

let narrow = false;
beforeEach(() => {
  polyfillRadix();
  narrow = false;
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: narrow && query.includes('max-width'), media: query, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => vi.unstubAllGlobals());

describe('TC-FR-003-WEB-08 tenant payments page', () => {
  it('lists the tenant\'s own payments newest first with method and OR number, Not recorded for an older payment, and links each receipt', async () => {
    signInAs('tenant');
    const calls = stubFetch(() => json(200, page([LEGACY, GCASH, CASH])));
    renderRoute('/payments', '/payments', <TenantPaymentsPage />);
    const table = await screen.findByRole('table', { name: 'Your payments' });
    // The unfiltered tenant read: no billId, every page of its own payments.
    expect(calls[0].url).toBe('/v1/payments?page=1&limit=100');
    expect(screen.getByText('3 payments recorded on your bills. The latest is ₱1,000.00, received 4 Oct 2026.')).toBeTruthy();
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map(r => within(r).getAllByRole('cell').slice(1, 5).map(c => c.textContent))).toEqual([
      ['BILL-TEN-1205-03', 'Cash', 'Not recorded', '₱1,000.00'],
      ['BILL-TEN-1205-03', 'GCash', 'OR-000123', '₱3,000.00'],
      ['BILL-TEN-1205-02', 'Not recorded', 'Not recorded', '₱5,550.00'],
    ]);
    expect(within(rows[1]).getByText('4 Oct 2026, 10:00')).toBeTruthy();
    expect(within(rows[1]).getByRole('link', { name: 'Receipt for GCASH-UI-1' }).getAttribute('href')).toBe('/payments/BILL-TEN-1205-03/receipts/GCASH-UI-1');
    expect(within(rows[2]).getByRole('link', { name: 'BILL-TEN-1205-02' }).getAttribute('href')).toBe('/statements/BILL-TEN-1205-02');
    // A tenant gets no recording control.
    expect(screen.queryByRole('button', { name: /record/i })).toBeNull();
  });

  it('shows one block per payment on a phone, with the same facts and the receipt link', async () => {
    narrow = true;
    signInAs('tenant');
    stubFetch(() => json(200, page([GCASH])));
    renderRoute('/payments', '/payments', <TenantPaymentsPage />);
    const list = await screen.findByRole('list', { name: 'Your payments' });
    expect(screen.queryByRole('table')).toBeNull();
    const item = within(list).getByRole('listitem');
    const fact = (term: string) => within(item).getByText(term).nextElementSibling?.textContent;
    expect(fact('Method')).toBe('GCash');
    expect(fact('OR number')).toBe('OR-000123');
    expect(fact('Received')).toBe('4 Oct 2026, 10:00');
    expect(fact('Reference')).toBe('GCASH-UI-1');
    expect(within(item).getByRole('link', { name: 'Receipt for GCASH-UI-1' })).toBeTruthy();
  });

  it('invites the next step when there is no payment yet, and shows a refusal as a notice', async () => {
    signInAs('tenant');
    stubFetch(() => json(200, page([])));
    const view = renderRoute('/payments', '/payments', <TenantPaymentsPage />);
    expect(await screen.findByText('No payments yet')).toBeTruthy();
    expect(screen.getByText('Payments recorded on your bills appear here, each with a receipt you can print.')).toBeTruthy();
    view.unmount();
    stubFetch(() => problem(429, 'RATE_LIMITED', 'Too many requests.'));
    renderRoute('/payments', '/payments', <TenantPaymentsPage />);
    expect(await screen.findByRole('alert')).toBeTruthy();
  });

  it('orders by the time received, then by the time recorded', () => {
    expect(newestFirst([LEGACY, GCASH, CASH]).map(p => p.transactionReference)).toEqual(['CASH-UI-2', 'GCASH-UI-1', 'REF-OLD-9']);
  });
});

describe('TC-FR-003-WEB-09 tenant acknowledgement receipt', () => {
  it('prints the tenant\'s own payment on A4 by default from its own statement, titled an acknowledgement receipt that is not a BIR receipt', async () => {
    signInAs('tenant');
    const calls = stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([GCASH, CASH])) : json(200, STATEMENT)));
    const print = vi.fn();
    vi.stubGlobal('print', print);
    renderRoute('/payments/BILL-TEN-1205-03/receipts/GCASH-UI-1', '/payments/:billNumber/receipts/:reference', <ReceiptPrintPage viewer="tenant" />);
    const sheet = await screen.findByRole('article', { name: 'Receipt GCASH-UI-1' });
    expect(sheet.className).toContain('lt-sheet-a4');
    // The tenant reads its own statement, never the staff bill read.
    expect(calls.map(c => c.url).sort()).toEqual(['/v1/payments?billId=BILL-TEN-1205-03&page=1&limit=100', '/v1/statements/BILL-TEN-1205-03']);
    expect(within(sheet).getByRole('heading', { level: 1 }).textContent).toBe(RECEIPT_TITLE);
    expect(RECEIPT_TITLE).toBe('Acknowledgement receipt');
    expect(within(sheet).getByText(NOT_BIR_RECEIPT)).toBeTruthy();
    // The wording is ADR0034 D7's.
    expect(NOT_BIR_RECEIPT).toBe('Acknowledgement of payment received. This is not a BIR official receipt or invoice.');
    expect(sheet.querySelector('header')?.textContent).toContain('OR number on file OR-000123');
    expect(sheet.querySelector('header')?.textContent).toContain('Synthetic Lintel Property');
    const row = (term: string) => within(sheet).getByText(term).nextElementSibling?.textContent;
    expect(row('Received from')).toBe('Synthetic Tenant 3');
    expect(row('Method')).toBe('GCash');
    expect(row('Reference')).toBe('GCASH-UI-1');
    expect(row('Received')).toBe('4 Oct 2026, 10:00');
    expect(within(sheet).getByText('₱3,000.00')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to payments' }).getAttribute('href')).toBe('/payments');
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalledOnce();
  });

  it('prints Not recorded for a payment without an OR number or method, and the 80 mm roll on request', async () => {
    signInAs('tenant');
    stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([GCASH, { ...CASH, paymentMethod: null }])) : json(200, STATEMENT)));
    renderRoute('/payments/BILL-TEN-1205-03/receipts/CASH-UI-2?paper=80mm', '/payments/:billNumber/receipts/:reference', <ReceiptPrintPage viewer="tenant" />);
    const sheet = await screen.findByRole('article', { name: 'Receipt CASH-UI-2' });
    expect(sheet.className).toContain('lt-sheet-80');
    expect(sheet.querySelector('header')?.textContent).toContain('OR number on file Not recorded');
    expect(within(sheet).getByText('Method').nextElementSibling?.textContent).toBe('Not recorded');
    expect(within(sheet).getByText(NOT_BIR_RECEIPT)).toBeTruthy();
  });

  it('says not found, with the way back to payments, for another tenant\'s bill (server 404) and an unknown reference', async () => {
    signInAs('tenant');
    stubFetch(() => problem(404, 'NOT_FOUND', 'Not found.'));
    const view = renderRoute('/payments/BILL-TEN-1205-01/receipts/X-1', '/payments/:billNumber/receipts/:reference', <ReceiptPrintPage viewer="tenant" />);
    expect(await screen.findByRole('heading', { name: 'Receipt not found' })).toBeTruthy();
    // A tenant has no properties, so its 404 says the receipt is not one of its payments.
    expect(screen.getByText('This receipt is not one of your payments. Open it from your payments list.')).toBeTruthy();
    expect(screen.queryByText(/in your properties/)).toBeNull();
    expect(screen.getByRole('link', { name: 'Back to payments' }).getAttribute('href')).toBe('/payments');
    expect(screen.queryByRole('button', { name: 'Print' })).toBeNull();
    // The refusal renders inside the page's one main landmark, as the shell screens do (axe landmark-one-main, region).
    const main = screen.getByRole('main');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(main.id).toBe('main');
    expect(within(main).getByRole('heading', { name: 'Receipt not found' })).toBeTruthy();
    expect(within(main).getByRole('link', { name: 'Back to payments' })).toBeTruthy();
    view.unmount();
    stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([GCASH])) : json(200, STATEMENT)));
    renderRoute('/payments/BILL-TEN-1205-03/receipts/NOPE-1', '/payments/:billNumber/receipts/:reference', <ReceiptPrintPage viewer="tenant" />);
    const unknown = await screen.findByText('No payment with reference NOPE-1 is recorded on BILL-TEN-1205-03.');
    // An unknown reference on the tenant's own bill: the same one main landmark holds the heading, the reason and the way back.
    const main2 = screen.getByRole('main');
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(main2.contains(unknown)).toBe(true);
    expect(within(main2).getByRole('heading', { name: 'Receipt not found' })).toBeTruthy();
    expect(within(main2).getByRole('link', { name: 'Back to payments' })).toBeTruthy();
  });

  it('gives staff the same acknowledgement document from the bill, on the 80 mm roll by default', async () => {
    signInAs('landlord');
    const calls = stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([GCASH])) : json(200, STATEMENT)));
    renderRoute('/bills/BILL-TEN-1205-03/receipts/GCASH-UI-1', '/bills/:billNumber/receipts/:reference', <ReceiptPrintPage />);
    const sheet = await screen.findByRole('article', { name: 'Receipt GCASH-UI-1' });
    expect(sheet.className).toContain('lt-sheet-80');
    expect(calls.some(c => c.url === '/v1/bills/BILL-TEN-1205-03')).toBe(true);
    expect(within(sheet).getByRole('heading', { level: 1 }).textContent).toBe('Acknowledgement receipt');
    expect(within(sheet).getByText(NOT_BIR_RECEIPT)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to bill' }).getAttribute('href')).toBe('/bills/BILL-TEN-1205-03');
  });
});
