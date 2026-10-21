// @vitest-environment jsdom
// Printable statement (FR-005) and payment receipt (FR-003): the document
// only, a neutral text wordmark (no logo is chosen), PHP with tabular figures,
// dates on the Asia/Manila clock, the A4 sheet for statements and the 80 mm
// roll or A4 for receipts; a statement whose lines do not add up is not
// offered for printing (NFR-USE-003).
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ReceiptPrintPage, StatementPrintPage } from '../src/pages/Print';
import { json, polyfillRadix, renderRoute, signInAs, stubFetch } from './helpers-ui';

const BILL = {
  billNumber: 'BILL-TEN-1205-04', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-04', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [
    { kind: 'rent', itemKey: 'rent', description: 'Pinned September rent', amountCentavos: 400000, currency: 'PHP' },
    { kind: 'adjustment', itemKey: 'adj:1', description: 'Water share corrected', amountCentavos: -15000, currency: 'PHP' },
  ],
  billedCentavos: 385000, paidCentavos: 300000, depositAppliedCentavos: 0, balanceCentavos: 85000, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 85000, currency: 'PHP', status: 'partial', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};
// 2026-10-18 17:30 UTC is 19 Oct 2026, 01:30 on the Asia/Manila clock.
const PAYMENT = { billNumber: 'BILL-TEN-1205-04', transactionReference: 'OR-UI-0001', amountCentavos: 300000, creditForwardedCentavos: 0, currency: 'PHP', paidAt: '2026-10-18T17:30:00.000Z', createdAt: '2026-10-18T17:30:00.000Z', officialReceiptNumber: null, paymentMethod: null };

beforeEach(() => polyfillRadix());
afterEach(() => vi.unstubAllGlobals());

describe('TC-FR-005-WEB-03 printable statement', () => {
  it('prints the server figures under a text wordmark, with no drawn mark and Asia/Manila dates', async () => {
    signInAs('tenant');
    const calls = stubFetch(() => json(200, BILL));
    renderRoute('/statements/BILL-TEN-1205-04/print', '/statements/:billNumber/print', <StatementPrintPage viewer="tenant" />);
    expect(await screen.findByRole('heading', { name: 'Statement of account' })).toBeTruthy();
    expect(calls[0].url).toBe('/v1/statements/BILL-TEN-1205-04');
    const sheet = screen.getByRole('article', { name: 'Statement BILL-TEN-1205-04' });
    expect(sheet.className).toContain('lt-sheet-a4');
    expect(screen.getByText('lintel')).toBeTruthy();
    expect(sheet.querySelector('svg')).toBeNull();
    expect(screen.getByText('-₱150.00')).toBeTruthy();
    expect(screen.getByText('Total due by').textContent).toBe('Total due by 5 Oct 2026');
    // Balance of this bill and the total due, both the server's figure, both tabular.
    expect(screen.getAllByText('₱850.00').every(e => e.className.includes('tabular-nums'))).toBe(true);
    expect(screen.getByRole('button', { name: 'Print' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to statement' }).getAttribute('href')).toBe('/statements/BILL-TEN-1205-04');
  });

  it('withholds Print when the lines do not add up to the billed total', async () => {
    signInAs('landlord');
    stubFetch(() => json(200, { ...BILL, billedCentavos: 400000 }));
    renderRoute('/bills/BILL-TEN-1205-04/print', '/bills/:billNumber/print', <StatementPrintPage viewer="staff" />);
    expect(await screen.findByText(/Do not rely on or print this statement/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Print' })).toBeNull();
  });
});

describe('TC-FR-003-WEB-03 printable payment receipt', () => {
  it('prints one payment on the 80 mm roll by default and on A4 on request, with the paid time in Asia/Manila', async () => {
    signInAs('landlord');
    stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, { items: [PAYMENT], page: 1, limit: 100, total: 1 }) : json(200, BILL)));
    const print = vi.fn();
    vi.stubGlobal('print', print);
    renderRoute('/bills/BILL-TEN-1205-04/receipts/OR-UI-0001', '/bills/:billNumber/receipts/:reference', <ReceiptPrintPage />);
    const sheet = await screen.findByRole('article', { name: 'Receipt OR-UI-0001' });
    expect(sheet.className).toContain('lt-sheet-80');
    expect(screen.getByText('19 Oct 2026, 01:30')).toBeTruthy();
    expect(screen.getByText('₱3,000.00')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Print' }));
    expect(print).toHaveBeenCalledOnce();
  });

  it('says so when the reference is not a payment of the bill', async () => {
    signInAs('landlord');
    stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, { items: [PAYMENT], page: 1, limit: 100, total: 1 }) : json(200, BILL)));
    renderRoute('/bills/BILL-TEN-1205-04/receipts/OR-UI-9999?paper=a4', '/bills/:billNumber/receipts/:reference', <ReceiptPrintPage />);
    expect(await screen.findByRole('heading', { name: 'Receipt not found' })).toBeTruthy();
    expect(screen.getByText('No payment with reference OR-UI-9999 is recorded on BILL-TEN-1205-04.')).toBeTruthy();
  });

  it('uses the A4 sheet with ?paper=a4', async () => {
    signInAs('landlord');
    stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, { items: [PAYMENT], page: 1, limit: 100, total: 1 }) : json(200, BILL)));
    renderRoute('/bills/BILL-TEN-1205-04/receipts/OR-UI-0001?paper=a4', '/bills/:billNumber/receipts/:reference', <ReceiptPrintPage />);
    expect((await screen.findByRole('article', { name: 'Receipt OR-UI-0001' })).className).toContain('lt-sheet-a4');
  });
});
