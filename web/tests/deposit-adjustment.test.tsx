// @vitest-environment jsdom
// Deposit entry (FR-007 move-out settlement; BR-TEN-05, BR-PAY-04) and bill
// adjustment entry (FR-006 append-only history; BR-BILL-07/10/11). Both post
// with CSRF and one Idempotency-Key per dialog; a refused attempt writes
// nothing (app/README.md), so the corrected retry reuses the key.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setCsrfToken } from '../src/api/client';
import { BillDetailPage } from '../src/pages/BillDetail';
import type { DepositSettlement } from '../src/api/types';
import { DepositPage, depositPool } from '../src/pages/Deposit';
import { T, json, polyfillRadix, problem, renderRoute, signInAs, stubFetch, type Call } from './helpers-ui';

const page = (items: unknown[]) => ({ items, page: 1, limit: 100, total: items.length });
const STAY = {
  tenancyCode: 'TEN-1205-02', tenantCode: 'T-0002', rateCode: 'RATE-1', space: { kind: 'bed', spaceCode: 'U-1205-BR1-B2' }, moveIn: '2026-09-01', moveOut: '2026-09-30',
  expectedMoveOut: null, depositAmountCentavos: 400000, currency: 'PHP', status: 'ended', createdAt: T,
  propertyCode: 'PROP-1205', tenantName: 'Synthetic Tenant Two', transferredFromTenancyCode: null, transferredToTenancyCode: null, creditBalanceCentavos: 0,
};
const entry = (kind: DepositSettlement['kind'], amountCentavos: number, billNumber: string | null = null): DepositSettlement => ({ tenancyCode: 'TEN-1205-02', billNumber, kind, amountCentavos, currency: 'PHP', status: kind === 'settlement' ? 'settled' : 'open', createdAt: T });
const FINAL = {
  billNumber: 'FINAL-CYC-2026-09-TEN-1205-02', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-02', kind: 'final', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 50000, currency: 'PHP' }],
  billedCentavos: 50000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 50000, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 50000, currency: 'PHP', status: 'unpaid', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};

async function choose(user: ReturnType<typeof userEvent.setup>, label: string, option: string) {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
}

beforeEach(() => {
  polyfillRadix();
  signInAs('landlord');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

function stubDeposit(entries: unknown[], post: (call: Call, n: number) => Response) {
  let n = 0;
  return stubFetch(call => {
    if (call.method === 'POST') return post(call, ++n);
    if (call.url.startsWith('/v1/tenancies/TEN-1205-02/deposit-settlements')) return json(200, page(entries));
    if (call.url.startsWith('/v1/tenancies/TEN-1205-02')) return json(200, STAY);
    if (call.url.startsWith('/v1/bills')) return json(200, page([FINAL]));
    return json(404, {});
  });
}

describe('TC-FR-007-WEB-05 deposit entry', () => {
  it('sums the pool from the server entries', () => {
    expect(depositPool([entry('deposit_hold', 400000), entry('deposit_apply', 150000, 'B'), entry('refund', 250000)])).toEqual({ held: 400000, applied: 150000, refunded: 250000, left: 0, settled: false });
    expect(depositPool([entry('deposit_hold', 400000), entry('settlement', 0)]).settled).toBe(true);
  });

  it('posts a refund with the kind, centavos and PHP, and refuses an outflow above the held deposit before sending', async () => {
    const user = userEvent.setup();
    const calls = stubDeposit([entry('deposit_hold', 400000)], () => json(201, { resultId: 'TEN-1205-02', resource: 'deposit_settlement', code: 'POSTED' }));
    renderRoute('/stays/TEN-1205-02/deposit', '/stays/:tenancyCode/deposit', <DepositPage />);
    expect(await screen.findByText('₱4,000.00 received, ₱0.00 applied or refunded.')).toBeTruthy();
    // ADR0037 D3: the stay's tenantName, with the code under it.
    expect(screen.getByText('Synthetic Tenant Two')).toBeTruthy();
    expect(screen.getByText('T-0002')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Post deposit entry' }));
    await choose(user, 'Entry', 'Refunded to the tenant');
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '9,000.00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Post entry' }));
    expect(await within(dialog).findByText('Only ₱4,000.00 is still held. Lower the amount.')).toBeTruthy();
    expect(calls.filter(c => c.method === 'POST')).toEqual([]);

    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '4,000.00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Post entry' }));
    expect((await screen.findAllByText('Deposit entry posted')).length).toBeGreaterThan(0);
    const post = calls.find(c => c.method === 'POST') as Call;
    expect(post.url).toBe('/v1/tenancies/TEN-1205-02/deposit-settlements');
    expect(post.body).toEqual({ kind: 'refund', amountCentavos: 400000, currency: 'PHP' });
    expect(post.headers['Idempotency-Key']).toBeTruthy();
    expect(post.headers['X-CSRF-Token']).toBe('csrf-test-token');
  });

  it('refuses a settlement while deposit is still held, without sending', async () => {
    const user = userEvent.setup();
    const calls = stubDeposit([entry('deposit_hold', 400000)], () => json(201, { resultId: 'TEN-1205-02', resource: 'deposit_settlement', code: 'POSTED' }));
    renderRoute('/stays/TEN-1205-02/deposit', '/stays/:tenancyCode/deposit', <DepositPage />);
    await user.click(await screen.findByRole('button', { name: 'Post deposit entry' }));
    await choose(user, 'Entry', 'Deposit settled');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Post entry' }));
    expect(await screen.findByText('₱4,000.00 is still held. Apply or refund it before settling.')).toBeTruthy();
    expect(calls.filter(c => c.method === 'POST')).toEqual([]);
  });

  it('sends a settlement with amount 0 once nothing is still held', async () => {
    const user = userEvent.setup();
    const calls = stubDeposit([entry('deposit_hold', 400000), entry('refund', 400000)], () => json(201, { resultId: 'TEN-1205-02', resource: 'deposit_settlement', code: 'POSTED' }));
    renderRoute('/stays/TEN-1205-02/deposit', '/stays/:tenancyCode/deposit', <DepositPage />);
    await user.click(await screen.findByRole('button', { name: 'Post deposit entry' }));
    await choose(user, 'Entry', 'Deposit settled');
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Post entry' }));
    expect((await screen.findAllByText('Deposit entry posted')).length).toBeGreaterThan(0);
    expect(calls.find(c => c.method === 'POST')?.body).toEqual({ kind: 'settlement', amountCentavos: 0, currency: 'PHP' });
  });
});

describe('TC-FR-007-WEB-06 deposit refusals from the server', () => {
  it('maps ALREADY_PAID on an apply to the amount field and retries with the same key', async () => {
    const user = userEvent.setup();
    const calls = stubDeposit([entry('deposit_hold', 400000)], (_c, n) =>
      n === 1
        ? json(409, { type: 'about:blank', title: 'Conflict', status: 409, detail: 'The apply exceeds the remaining due of the final bill.', instance: '/v1', code: 'ALREADY_PAID', retryable: false, details: [{ path: 'amountCentavos', message: 'Exceeds the remaining due' }] })
        : json(201, { resultId: 'TEN-1205-02', resource: 'deposit_settlement', code: 'POSTED' }),
    );
    renderRoute('/stays/TEN-1205-02/deposit', '/stays/:tenancyCode/deposit', <DepositPage />);
    await user.click(await screen.findByRole('button', { name: 'Post deposit entry' }));
    await choose(user, 'Entry', 'Applied to the final bill');
    await choose(user, 'Final bill', 'FINAL-CYC-2026-09-TEN-1205-02, ₱500.00 due');
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '600.00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Post entry' }));
    expect(await within(dialog).findByText('More than what is still due on the final bill (₱500.00). Lower the amount.')).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '500.00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Post entry' }));
    expect((await screen.findAllByText('Deposit entry posted')).length).toBeGreaterThan(0);
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts[0].body).toEqual({ kind: 'deposit_apply', billNumber: 'FINAL-CYC-2026-09-TEN-1205-02', amountCentavos: 60000, currency: 'PHP' });
    expect(posts[1].headers['Idempotency-Key']).toBe(posts[0].headers['Idempotency-Key']);
  });

  it('shows the conservation refusal (422 rule FR-007) as plain copy with the server reason', async () => {
    const user = userEvent.setup();
    stubDeposit([entry('deposit_hold', 400000)], () =>
      json(422, { type: 'about:blank', title: 'Unprocessable', status: 422, detail: 'The deposit pool of this tenancy is already settled.', instance: '/v1', code: 'UNPROCESSABLE', retryable: false, rule: 'FR-007' }),
    );
    renderRoute('/stays/TEN-1205-02/deposit', '/stays/:tenancyCode/deposit', <DepositPage />);
    await user.click(await screen.findByRole('button', { name: 'Post deposit entry' }));
    await choose(user, 'Entry', 'Deposit received');
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '100.00' } });
    await user.click(within(dialog).getByRole('button', { name: 'Post entry' }));
    expect(await within(dialog).findByText('This deposit is already settled. Nothing more can be posted to it.')).toBeTruthy();
    expect(within(dialog).getByText('Server reason: The deposit pool of this tenancy is already settled.')).toBeTruthy();
  });

  it('hides the entry action on a settled deposit', async () => {
    stubDeposit([entry('deposit_hold', 400000), entry('refund', 400000), entry('settlement', 0)], () => json(500, {}));
    renderRoute('/stays/TEN-1205-02/deposit', '/stays/:tenancyCode/deposit', <DepositPage />);
    expect(await screen.findByText('This deposit is settled. No more entries can be posted.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Post deposit entry' })).toBeNull();
    expect(screen.getByText('Settled. ₱4,000.00 was held: ₱4,000.00 refunded.')).toBeTruthy();
  });
});

const BILL = { ...FINAL, billNumber: 'BILL-TEN-1205-05', kind: 'regular', tenancyCode: 'TEN-1205-05', status: 'overdue' };

describe('TC-FR-006-WEB-01 bill adjustment entry', () => {
  it('sends a signed amount and the reason, keeps the entry on a refusal and retries with the same key', async () => {
    const user = userEvent.setup();
    let n = 0;
    const calls = stubFetch(({ method, url }) => {
      if (method === 'POST')
        return ++n === 1
          ? problem(400, 'INVALID_INPUT', 'reason: Too small.', [{ path: 'reason', message: 'Too small: expected string to have >=1 characters' }])
          : json(201, { resultId: 'BILL-TEN-1205-05/adj:1', resource: 'bill_item', code: 'POSTED' });
      if (url.startsWith('/v1/payments')) return json(200, page([]));
      return json(200, BILL);
    });
    renderRoute('/bills/BILL-TEN-1205-05', '/bills/:billNumber', <BillDetailPage />);
    await user.click(await screen.findByRole('button', { name: 'Post adjustment' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Post adjustment' }));
    expect(await within(dialog).findByText(/Choose whether the adjustment adds to the bill/)).toBeTruthy();
    expect(calls.filter(c => c.method === 'POST')).toEqual([]);

    await choose(user, 'Adjustment', 'Take off the bill');
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '150.00' } });
    fireEvent.change(within(dialog).getByLabelText('Reason'), { target: { value: 'Water share corrected' } });
    await user.click(within(dialog).getByRole('button', { name: 'Post adjustment' }));
    expect(await within(dialog).findByText('Too small: expected string to have >=1 characters')).toBeTruthy();
    expect((within(dialog).getByLabelText('Amount in pesos') as HTMLInputElement).value).toBe('150.00');
    await user.click(within(dialog).getByRole('button', { name: 'Post adjustment' }));
    await waitFor(() => expect(screen.getByText('Adjustment posted')).toBeTruthy());
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts[0].url).toBe('/v1/bills/BILL-TEN-1205-05/adjustments');
    expect(posts[0].body).toEqual({ amountCentavos: -15000, reason: 'Water share corrected', currency: 'PHP' });
    expect(posts[1].headers['Idempotency-Key']).toBe(posts[0].headers['Idempotency-Key']);
    expect(screen.getByText('₱150.00 taken off BILL-TEN-1205-05.')).toBeTruthy();
  });
});
