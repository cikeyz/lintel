// @vitest-environment jsdom
// Staff payment entry (FR-003, UC-03): POST /v1/payments with the bill number,
// centavos and one Idempotency-Key per dialog; a refused attempt keeps the
// entered values and the corrected retry reuses the key (app/README.md:
// refusals write and cache nothing). Contract 1.3.0 (ADR0021): an amount
// above the remaining due is 201 with the excess carried forward as credit.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastHost } from '../src/components/ui';
import { BillDetailPage } from '../src/pages/BillDetail';
import { polyfillRadix } from './helpers-ui';

const bill = {
  billNumber: 'BILL-TEN-1205-04', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-04', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 555000, currency: 'PHP' }],
  billedCentavos: 555000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 555000, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 555000, currency: 'PHP', status: 'overdue', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => polyfillRadix());
afterEach(() => vi.unstubAllGlobals());

/** Contract 1.9.0 (ADR0029 D7): the method is required, so every send picks one first. */
async function chooseMethod(label: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole('combobox', { name: 'Payment method' }));
  await user.click(await screen.findByRole('option', { name: label }));
}

function renderBill(client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  const router = createMemoryRouter([{ path: '/bills/:billNumber', element: <BillDetailPage /> }], { initialEntries: ['/bills/BILL-TEN-1205-04'] });
  render(
    <QueryClientProvider client={client}>
      <ToastHost>
        <RouterProvider router={router} />
      </ToastHost>
    </QueryClientProvider>,
  );
}

describe('TC-FR-003-WEB-01 record payment', () => {
  it('maps DUPLICATE_RESOURCE to the reference field, keeps the values and retries with the same key', async () => {
    const posts: { body: Record<string, unknown>; key: string }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === 'POST') {
        posts.push({ body: JSON.parse(init.body as string), key: (init.headers as Record<string, string>)['Idempotency-Key'] });
        return posts.length === 1
          ? json(409, { type: 'about:blank', title: 'Conflict', status: 409, detail: 'transactionReference already recorded.', instance: '/v1/payments', code: 'DUPLICATE_RESOURCE', retryable: false, details: [{ path: 'transactionReference', message: 'already recorded' }] })
          : json(201, { resultId: 'OR-2', resource: 'payment', code: 'CREATED' });
      }
      if (url.startsWith('/v1/payments')) return json(200, { items: [], page: 1, limit: 100, total: 0 });
      return json(200, bill);
    }));
    renderBill();
    fireEvent.click(await screen.findByRole('button', { name: 'Record payment' }));
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'OR-1' } });
    fireEvent.change(screen.getByLabelText('Amount in pesos'), { target: { value: '5,550.00' } });
    await chooseMethod('Cash');
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    expect(await screen.findByText(/already recorded on a bill/)).toBeTruthy();
    expect(screen.getByText('Server reason: transactionReference already recorded.')).toBeTruthy();
    expect((screen.getByLabelText('Amount in pesos') as HTMLInputElement).value).toBe('5,550.00');
    expect(posts[0].body).toEqual({ billNumber: 'BILL-TEN-1205-04', transactionReference: 'OR-1', amountCentavos: 555000, currency: 'PHP', paymentMethod: 'cash' });

    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'OR-2' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.getByText('Payment recorded')).toBeTruthy());
    expect(posts[1].body.transactionReference).toBe('OR-2');
    expect(posts[1].key).toBe(posts[0].key);
  });

  it('TC-FR-003-WEB-02 accepts an overpayment and shows the credit carried forward instead of a refusal', async () => {
    let posted = false;
    const posts: Record<string, unknown>[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === 'POST') {
        posted = true;
        posts.push(JSON.parse(init.body as string));
        return json(201, { resultId: 'OR-9', resource: 'payment', code: 'CREATED' });
      }
      if (url.startsWith('/v1/payments')) {
        const items = posted
          ? [{ billNumber: 'BILL-TEN-1205-04', transactionReference: 'OR-9', amountCentavos: 600000, creditForwardedCentavos: 45000, currency: 'PHP', paidAt: '2026-10-17T03:00:00Z', createdAt: '2026-10-17T03:00:00Z', officialReceiptNumber: null, paymentMethod: null }]
          : [];
        return json(200, { items, page: 1, limit: 100, total: items.length });
      }
      return json(200, bill);
    }));
    renderBill();
    fireEvent.click(await screen.findByRole('button', { name: 'Record payment' }));
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'OR-9' } });
    fireEvent.change(screen.getByLabelText('Amount in pesos'), { target: { value: '6,000' } });
    expect(screen.getByText('₱450.00 above the ₱5,550.00 still due. It will be carried forward as credit to the next bill of this stay.')).toBeTruthy();
    await chooseMethod('GCash');
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.getByText('Payment recorded')).toBeTruthy());
    expect(posts[0]).toEqual({ billNumber: 'BILL-TEN-1205-04', transactionReference: 'OR-9', amountCentavos: 600000, currency: 'PHP', paymentMethod: 'gcash' });
    expect(screen.getByText(/₱450.00 carried forward as credit to the next bill\./)).toBeTruthy();
    expect(screen.queryByText(/Lower the amount/)).toBeNull();
  });

  it('checks the fields before sending anything', async () => {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => (url.startsWith('/v1/payments') ? json(200, { items: [], page: 1, limit: 100, total: 0 }) : json(200, bill)));
    vi.stubGlobal('fetch', fetchMock);
    const router = createMemoryRouter([{ path: '/bills/:billNumber', element: <BillDetailPage /> }], { initialEntries: ['/bills/BILL-TEN-1205-04'] });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Record payment' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    expect(screen.getByText('Enter the reference printed on the receipt or transfer.')).toBeTruthy();
    expect(screen.getByText('Enter an amount in pesos, for example 2,550.00.')).toBeTruthy();
    expect(screen.getByText('Choose how the tenant paid.')).toBeTruthy();
    expect((fetchMock.mock.calls as unknown as [string, RequestInit | undefined][]).some(c => c[1]?.method === "POST")).toBe(false);
  });
});

describe('TC-FR-003-WEB-13 a payment refreshes every cached money figure', () => {
  it('marks the stay, its bills, the Stays list, the dashboard, the refunds and the tenant payments stale', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === 'POST') return json(201, { resultId: 'OR-13', resource: 'payment', code: 'CREATED' });
      if (url.startsWith('/v1/payments')) return json(200, { items: [], page: 1, limit: 100, total: 0 });
      return json(200, bill);
    }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const cached = [
      ['tenancy', 'TEN-1205-04'],
      ['stay-bills', 'TEN-1205-04'],
      ['tenancies', 'current', 'all'],
      ['dashboard', 'PROP-001'],
      ['credit-refunds', 'TEN-1205-04'],
      ['payments', 'mine'],
    ];
    for (const key of cached) client.setQueryData(key, key[0] === 'credit-refunds' || key[0] === 'payments' ? [] : { cached: true });
    renderBill(client);
    fireEvent.click(await screen.findByRole('button', { name: 'Record payment' }));
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'OR-13' } });
    fireEvent.change(screen.getByLabelText('Amount in pesos'), { target: { value: '5,550.00' } });
    await chooseMethod('Cash');
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    await waitFor(() => {
      for (const key of cached) expect({ key, invalidated: client.getQueryState(key)?.isInvalidated }).toEqual({ key, invalidated: true });
    });
  });
});
