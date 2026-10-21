// @vitest-environment jsdom
// Payment OR number and method, and the statement names (FR-003, FR-005;
// ADR0029, contract 1.9.0). The page checks the OR number with the contract's
// pattern before sending, sends the required method and the optional number,
// maps the server's 409 and 400 to plain copy on the field they name, and
// shows "Not recorded" for payments recorded without the facts. Statements
// show the property to every reader and the tenant's name to staff on screen;
// the printed statement carries both.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiProblem, setCsrfToken } from '../src/api/client';
import type { Payment, Statement } from '../src/api/types';
import {
  METHOD_OPTIONS,
  NOT_RECORDED,
  OR_TAKEN,
  REFERENCE_TAKEN,
  methodText,
  officialReceiptError,
  officialReceiptText,
  officialReceiptToSend,
  paymentRefusal,
  typedOfficialReceipt,
} from '../src/lib/payment';
import { BillDetailPage } from '../src/pages/BillDetail';
import { ReceiptPrintPage, StatementPrintPage } from '../src/pages/Print';
import { StatementDetailPage, StatementsPage } from '../src/pages/Statements';
import { useSession } from '../src/session/session';
import { T, json, polyfillRadix, problem, renderRoute, signInAs, stubFetch } from './helpers-ui';

const BILL: Statement = {
  billNumber: 'BILL-TEN-1205-04', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-04', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 555000, currency: 'PHP' }],
  billedCentavos: 555000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 555000, creditAppliedCentavos: 0, creditForwardedCentavos: 0,
  creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 555000, currency: 'PHP', status: 'overdue',
  propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};
const payment = (over: Partial<Payment> = {}): Payment => ({
  billNumber: 'BILL-TEN-1205-04', transactionReference: 'UI-REF-0001', amountCentavos: 300000, creditForwardedCentavos: 0, currency: 'PHP',
  paidAt: T, createdAt: T, officialReceiptNumber: '0001234', paymentMethod: 'gcash', ...over,
});
const page = <X,>(items: X[]) => ({ items, page: 1, limit: 100, total: items.length });
const ME = (csrfToken: string) => ({
  user: { id: '00000000-0000-4000-8000-000000000009', email: 'landlord@example.test', role: 'landlord', status: 'active', tenantCode: null, createdAt: T },
  propertyScope: { kind: 'properties', propertyCodes: ['PROP-001'] },
  csrfToken,
});
const ORDUP = problem(409, 'DUPLICATE_RESOURCE', 'A payment with this OR number is already recorded for this property.', [{ path: 'officialReceiptNumber', message: 'Already exists' }]);

beforeEach(() => {
  polyfillRadix();
  signInAs('landlord');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

async function openDialog() {
  renderRoute('/bills/BILL-TEN-1205-04', '/bills/:billNumber', <BillDetailPage />);
  fireEvent.click(await screen.findByRole('button', { name: 'Record payment' }));
  return screen.getByRole('dialog');
}
async function fill(dialog: HTMLElement, { method = 'Cash', reference = 'UI-REF-0002', receipt = '', amount = '3,000.00' } = {}) {
  const user = userEvent.setup();
  if (method) {
    await user.click(within(dialog).getByRole('combobox', { name: 'Payment method' }));
    await user.click(await screen.findByRole('option', { name: method }));
  }
  fireEvent.change(within(dialog).getByLabelText('Transaction reference'), { target: { value: reference } });
  if (receipt) fireEvent.change(within(dialog).getByLabelText('OR number'), { target: { value: receipt } });
  fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: amount } });
}
const send = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: 'Record payment' }));

describe('TC-FR-003-WEB-04 OR number check, method labels and refusal mapping', () => {
  it('checks the OR number with the contract pattern; empty is allowed because the number is optional', () => {
    expect(officialReceiptError('')).toBeUndefined();
    expect(officialReceiptError('   ')).toBeUndefined();
    expect(officialReceiptError('0001234')).toBeUndefined();
    expect(officialReceiptError('OR-000123')).toBeUndefined();
    expect(officialReceiptError('  or-9  ')).toBeUndefined();
    expect(officialReceiptError('A'.repeat(20))).toBeUndefined();
    expect(officialReceiptError('A'.repeat(21))).toBe('An OR number has at most 20 characters. This one has 21.');
    expect(officialReceiptError('-0001')).toBe('Start the OR number with a letter or a digit.');
    expect(officialReceiptError('OR 0001')).toBe('Use only letters, digits and hyphens, with no spaces, for example OR-000123.');
    expect(officialReceiptError('OR/0001')).toBe('Use only letters, digits and hyphens, with no spaces, for example OR-000123.');
    expect(officialReceiptError('OR_0001')).toBe('Use only letters, digits and hyphens, with no spaces, for example OR-000123.');
  });

  it('types in capitals, sends trimmed capitals with leading zeros kept, and sends nothing for an empty entry', () => {
    expect(typedOfficialReceipt('or-00a1 ')).toBe('OR-00A1 ');
    expect(officialReceiptToSend('  or-0001  ')).toBe('OR-0001');
    expect(officialReceiptToSend('0001234')).toBe('0001234');
    expect(officialReceiptToSend('  ')).toBeUndefined();
  });

  it('labels the six methods in the contract order and reads null as Not recorded', () => {
    expect(METHOD_OPTIONS).toEqual([
      { value: 'cash', label: 'Cash' }, { value: 'gcash', label: 'GCash' }, { value: 'maya', label: 'Maya' },
      { value: 'bank_transfer', label: 'Bank transfer' }, { value: 'check', label: 'Check' }, { value: 'other', label: 'Other' },
    ]);
    expect(methodText('bank_transfer')).toBe('Bank transfer');
    expect(methodText(null)).toBe(NOT_RECORDED);
    expect(officialReceiptText(null)).toBe('Not recorded');
    expect(officialReceiptText('0001234')).toBe('0001234');
  });

  it('maps 409 to the field it names and 400 paths to plain copy', () => {
    const p = (status: number, code: string, detail: string, details: { path: string; message: string }[] = []) => new ApiProblem(status, code as never, detail, { details });
    expect(paymentRefusal(p(409, 'DUPLICATE_RESOURCE', 'A payment with this OR number is already recorded for this property.', [{ path: 'officialReceiptNumber', message: 'Already exists' }])))
      .toEqual({ fields: { officialReceiptNumber: OR_TAKEN }, onFields: true });
    expect(OR_TAKEN).toBe('That OR number is already used for this property.');
    expect(paymentRefusal(p(409, 'DUPLICATE_RESOURCE', 'A payment with this transaction reference already exists.', [{ path: 'transactionReference', message: 'Already exists' }])))
      .toEqual({ fields: { transactionReference: REFERENCE_TAKEN }, onFields: true });
    const bad = paymentRefusal(p(400, 'INVALID_INPUT', 'Request body failed validation.', [{ path: 'officialReceiptNumber', message: 'Invalid string: must match pattern' }, { path: 'paymentMethod', message: 'Invalid option' }]));
    expect(bad.onFields).toBe(true);
    expect(bad.fields.officialReceiptNumber).toBe('The server did not accept this OR number. Use 1 to 20 letters, digits and hyphens, starting with a letter or a digit.');
    expect(bad.fields.paymentMethod).toBe('Choose how the tenant paid.');
    expect(paymentRefusal(p(400, 'INVALID_INPUT', 'Unknown field.', [{ path: 'cashier', message: 'Unrecognized key' }])).onFields).toBe(false);
    expect(paymentRefusal(p(404, 'NOT_FOUND', 'Not found.')).onFields).toBe(false);
    expect(paymentRefusal(null)).toEqual({ fields: {}, onFields: false });
  });
});

describe('TC-FR-003-WEB-05 record payment with a method and an OR number', () => {
  it('turns the OR number to capitals as typed and refuses a malformed one before sending', async () => {
    const calls = stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL)));
    const dialog = await openDialog();
    const field = within(dialog).getByLabelText('OR number') as HTMLInputElement;
    fireEvent.change(field, { target: { value: 'or-0001' } });
    expect(field.value).toBe('OR-0001');
    expect(within(dialog).getByText('Optional. Up to 20 letters, digits and hyphens, for example OR-000123.')).toBeTruthy();
    await fill(dialog, { receipt: 'or 0001' });
    send(dialog);
    expect(await within(dialog).findByText('Use only letters, digits and hyphens, with no spaces, for example OR-000123.')).toBeTruthy();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(calls.some(c => c.method === 'POST')).toBe(false);
  });

  it('refuses a missing method before sending', async () => {
    const calls = stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL)));
    const dialog = await openDialog();
    await fill(dialog, { method: '' });
    send(dialog);
    expect(await within(dialog).findByText('Choose how the tenant paid.')).toBeTruthy();
    expect(within(dialog).getByRole('combobox', { name: 'Payment method' }).getAttribute('aria-invalid')).toBe('true');
    expect(calls.some(c => c.method === 'POST')).toBe(false);
  });

  it('sends the method and the trimmed number, and no number at all when the field is empty', async () => {
    const calls = stubFetch(({ method, url }) => {
      if (method === 'POST') return json(201, { resultId: 'x', resource: 'payment', code: 'CREATED' });
      return url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL);
    });
    let dialog = await openDialog();
    await fill(dialog, { method: 'Bank transfer', reference: 'UI-REF-0003', receipt: '  or-0001234 ' });
    send(dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await screen.findAllByText('Payment recorded')).length).toBeGreaterThan(0);
    expect(screen.getByText('₱3,000.00 by Bank transfer on BILL-TEN-1205-04, reference UI-REF-0003, OR OR-0001234.')).toBeTruthy();
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts[0].body).toEqual({ billNumber: 'BILL-TEN-1205-04', transactionReference: 'UI-REF-0003', amountCentavos: 300000, currency: 'PHP', paymentMethod: 'bank_transfer', officialReceiptNumber: 'OR-0001234' });
    expect(posts[0].headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(posts[0].headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);

    fireEvent.click(screen.getByRole('button', { name: 'Record payment' }));
    dialog = screen.getByRole('dialog');
    await fill(dialog, { method: 'Maya', reference: 'UI-REF-0004' });
    send(dialog);
    await waitFor(() => expect(calls.filter(c => c.method === 'POST')).toHaveLength(2));
    const second = calls.filter(c => c.method === 'POST')[1];
    expect(second.body).toEqual({ billNumber: 'BILL-TEN-1205-04', transactionReference: 'UI-REF-0004', amountCentavos: 300000, currency: 'PHP', paymentMethod: 'maya' });
    expect('officialReceiptNumber' in (second.body ?? {})).toBe(false);
    expect(second.headers['Idempotency-Key']).not.toBe(posts[0].headers['Idempotency-Key']);
  });

  it('puts a taken OR number (409) on the field, keeps every value and retries with the same key', async () => {
    let n = 0;
    const calls = stubFetch(({ method, url }) => {
      if (method === 'POST') return ++n === 1 ? ORDUP : json(201, { resultId: 'x', resource: 'payment', code: 'CREATED' });
      return url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL);
    });
    const dialog = await openDialog();
    await fill(dialog, { method: 'GCash', reference: 'UI-REF-0005', receipt: '0001234' });
    send(dialog);
    expect(await within(dialog).findByText('That OR number is already used for this property.')).toBeTruthy();
    expect(within(dialog).getByText('Server reason: A payment with this OR number is already recorded for this property.')).toBeTruthy();
    // On the field, not a general notice; the other fields keep their values.
    expect(within(dialog).queryByText(/Some fields need attention/)).toBeNull();
    expect((within(dialog).getByLabelText('OR number') as HTMLInputElement).getAttribute('aria-invalid')).toBe('true');
    expect((within(dialog).getByLabelText('Transaction reference') as HTMLInputElement).value).toBe('UI-REF-0005');
    expect((within(dialog).getByLabelText('Amount in pesos') as HTMLInputElement).value).toBe('3,000.00');
    expect(within(dialog).getByRole('combobox', { name: 'Payment method' }).textContent).toContain('GCash');
    // Editing the field clears the refusal; the corrected retry reuses the dialog's key.
    fireEvent.change(within(dialog).getByLabelText('OR number'), { target: { value: '0001235' } });
    expect(within(dialog).queryByText('That OR number is already used for this property.')).toBeNull();
    send(dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await screen.findAllByText('Payment recorded')).length).toBeGreaterThan(0);
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts.map(p => p.body?.officialReceiptNumber)).toEqual(['0001234', '0001235']);
    expect(posts[1].headers['Idempotency-Key']).toBe(posts[0].headers['Idempotency-Key']);
  });
});

describe('TC-FR-003-WEB-06 server 400 copy and the CSRF re-read on the payment write', () => {
  it('shows a 400 on officialReceiptNumber or paymentMethod in plain copy on the field, not the raw message', async () => {
    stubFetch(({ method, url }) => {
      if (method === 'POST') {
        return problem(400, 'INVALID_INPUT', 'Request body failed validation.', [
          { path: 'officialReceiptNumber', message: 'Invalid string: must match pattern /^[0-9A-Z][0-9A-Z-]{0,19}$/' },
          { path: 'paymentMethod', message: 'Invalid option' },
        ]);
      }
      return url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL);
    });
    const dialog = await openDialog();
    await fill(dialog, { receipt: 'OR-1' });
    send(dialog);
    expect(await within(dialog).findByText('The server did not accept this OR number. Use 1 to 20 letters, digits and hyphens, starting with a letter or a digit.')).toBeTruthy();
    expect(within(dialog).getByText('Choose how the tenant paid.')).toBeTruthy();
    expect(within(dialog).queryByText(/must match pattern/)).toBeNull();
    expect(within(dialog).getByText('Server reason: Request body failed validation.')).toBeTruthy();
  });

  it('keeps the general notice for a refusal that names no payment field', async () => {
    stubFetch(({ method, url }) => {
      if (method === 'POST') return problem(404, 'NOT_FOUND', 'Bill not found.');
      return url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL);
    });
    const dialog = await openDialog();
    await fill(dialog);
    send(dialog);
    expect(await within(dialog).findByText(/Nothing with that code is in your properties/)).toBeTruthy();
  });

  it('re-reads GET /v1/auth/me once after 403 CSRF_TOKEN and sends again with the new token and the same key', async () => {
    let n = 0;
    const calls = stubFetch(({ method, url }) => {
      if (url === '/v1/auth/me') return json(200, ME('csrf-rotated'));
      if (method === 'POST') return ++n === 1 ? problem(403, 'CSRF_TOKEN', 'The CSRF token does not match the session.') : json(201, { resultId: 'x', resource: 'payment', code: 'CREATED' });
      return url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL);
    });
    const dialog = await openDialog();
    await fill(dialog, { receipt: 'OR-77' });
    send(dialog);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect((await screen.findAllByText('Payment recorded')).length).toBeGreaterThan(0);
    const posts = calls.filter(c => c.method === 'POST');
    expect(posts).toHaveLength(2);
    expect(posts.map(p => p.headers['X-CSRF-Token'])).toEqual(['csrf-test-token', 'csrf-rotated']);
    expect(posts[1].headers['Idempotency-Key']).toBe(posts[0].headers['Idempotency-Key']);
    expect(useSession.getState().me?.csrfToken).toBe('csrf-rotated');
  });
});

describe('TC-FR-003-WEB-07 OR number and method on the payment list and the receipt', () => {
  it('lists each payment with its method and OR number, and Not recorded for a payment recorded without them', async () => {
    stubFetch(({ url }) =>
      url.startsWith('/v1/payments')
        ? json(200, page([payment(), payment({ transactionReference: 'OR-UI-0001', officialReceiptNumber: null, paymentMethod: null })]))
        : json(200, BILL),
    );
    renderRoute('/bills/BILL-TEN-1205-04', '/bills/:billNumber', <BillDetailPage />);
    const table = await screen.findByRole('table', { name: 'Payments on BILL-TEN-1205-04' });
    const heads = within(table).getAllByRole('columnheader').map(h => h.textContent);
    expect(heads.slice(0, 4)).toEqual(['Payment', 'Method', 'OR number', 'Amount']);
    const [, recorded, older] = within(table).getAllByRole('row');
    expect(within(recorded).getByText('GCash')).toBeTruthy();
    expect(within(recorded).getByText('0001234')).toBeTruthy();
    expect(within(older).getAllByText('Not recorded')).toHaveLength(2);
  });

  it('prints the OR number, method and both names on the receipt, Not recorded when the payment has none', async () => {
    stubFetch(({ url }) =>
      url.startsWith('/v1/payments')
        ? json(200, page([payment(), payment({ transactionReference: 'OR-UI-0001', officialReceiptNumber: null, paymentMethod: null })]))
        : json(200, BILL),
    );
    const view = renderRoute('/bills/BILL-TEN-1205-04/receipts/UI-REF-0001', '/bills/:billNumber/receipts/:reference', <ReceiptPrintPage />);
    const sheet = await screen.findByRole('article', { name: 'Receipt UI-REF-0001' });
    const row = (term: string) => within(sheet).getByText(term).nextElementSibling?.textContent;
    // The OR number sits with the title and the issuing property under the wordmark (ADR0034 D7: "OR number on file").
    expect(sheet.querySelector('header')?.textContent).toContain('OR number on file 0001234');
    expect(sheet.querySelector('header')?.textContent).toContain('Synthetic Lintel Property');
    expect(row('Method')).toBe('GCash');
    expect(row('Received from')).toBe('Synthetic Tenant 4');
    view.unmount();

    renderRoute('/bills/BILL-TEN-1205-04/receipts/OR-UI-0001', '/bills/:billNumber/receipts/:reference', <ReceiptPrintPage />);
    const old = await screen.findByRole('article', { name: 'Receipt OR-UI-0001' });
    expect(old.querySelector('header')?.textContent).toContain('OR number on file Not recorded');
    expect(within(old).getByText('Method').nextElementSibling?.textContent).toBe('Not recorded');
  });
});

describe('TC-FR-005-WEB-04 statement names by role', () => {
  it('shows staff the tenant and the property on the bill', async () => {
    stubFetch(({ url }) => (url.startsWith('/v1/payments') ? json(200, page([])) : json(200, BILL)));
    renderRoute('/bills/BILL-TEN-1205-04', '/bills/:billNumber', <BillDetailPage />);
    const tenant = await screen.findByText('Tenant');
    expect(tenant.nextElementSibling?.textContent).toBe('Synthetic Tenant 4');
    expect(screen.getByText('Property').nextElementSibling?.textContent).toBe('Synthetic Lintel Property');
  });

  it('shows a tenant the property of its own statement without repeating its own name on screen', async () => {
    signInAs('tenant');
    const calls = stubFetch(() => json(200, { ...BILL, billNumber: 'BILL-TEN-1205-03', tenancyCode: 'TEN-1205-03', tenantName: 'Synthetic Tenant 3' }));
    renderRoute('/statements/BILL-TEN-1205-03', '/statements/:billNumber', <StatementDetailPage />);
    expect((await screen.findByText('Property')).nextElementSibling?.textContent).toBe('Synthetic Lintel Property');
    expect(calls[0].url).toBe('/v1/statements/BILL-TEN-1205-03');
    expect(screen.queryByText('Tenant')).toBeNull();
    expect(screen.queryByText('Synthetic Tenant 3')).toBeNull();
  });

  it('prints both names on the statement for the tenant and for staff', async () => {
    signInAs('tenant');
    const view = (() => {
      stubFetch(() => json(200, BILL));
      return renderRoute('/statements/BILL-TEN-1205-04/print', '/statements/:billNumber/print', <StatementPrintPage viewer="tenant" />);
    })();
    let sheet = await screen.findByRole('article', { name: 'Statement BILL-TEN-1205-04' });
    expect(within(sheet).getByText('Billed to').nextElementSibling?.textContent).toBe('Synthetic Tenant 4');
    expect(within(sheet).getByText('Property').nextElementSibling?.textContent).toBe('Synthetic Lintel Property');
    view.unmount();
    vi.unstubAllGlobals();
    signInAs('landlord');
    stubFetch(() => json(200, BILL));
    renderRoute('/bills/BILL-TEN-1205-04/print', '/bills/:billNumber/print', <StatementPrintPage viewer="staff" />);
    sheet = await screen.findByRole('article', { name: 'Statement BILL-TEN-1205-04' });
    expect(within(sheet).getByText('Billed to').nextElementSibling?.textContent).toBe('Synthetic Tenant 4');
  });
});

describe('TC-FR-005-WEB-05 property on the tenant statement list', () => {
  const regular = { ...BILL, billNumber: 'BILL-TEN-1205-03', tenancyCode: 'TEN-1205-03', status: 'paid' as const, totalDueCentavos: 0, balanceCentavos: 0 };
  it('names no property when every statement is at one property', async () => {
    signInAs('tenant');
    stubFetch(({ url }) => (url.startsWith('/v1/statements') ? json(200, page([regular])) : json(200, page([]))));
    renderRoute('/statements', '/statements', <StatementsPage />);
    await screen.findByRole('link', { name: 'BILL-TEN-1205-03' });
    expect(screen.queryByText('Synthetic Lintel Property')).toBeNull();
  });

  it('names the property under each statement when the stays span two properties', async () => {
    signInAs('tenant');
    const other = { ...regular, billNumber: 'BILL-TEN-2001-01', tenancyCode: 'TEN-2001-01', issueDate: '2026-09-01', propertyName: 'Synthetic Second Property' };
    stubFetch(({ url }) => (url.startsWith('/v1/statements') ? json(200, page([regular, other])) : json(200, page([]))));
    renderRoute('/statements', '/statements', <StatementsPage />);
    await screen.findByRole('link', { name: 'BILL-TEN-1205-03' });
    expect(screen.getByText('Synthetic Lintel Property')).toBeTruthy();
    expect(screen.getByText('Synthetic Second Property')).toBeTruthy();
  });
});
