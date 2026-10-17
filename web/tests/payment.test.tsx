// @vitest-environment jsdom
// Staff payment entry (FR-003, UC-03): POST /v1/payments with the bill number,
// centavos and one Idempotency-Key per dialog; a refused attempt keeps the
// entered values and the corrected retry reuses the key (app/README.md:
// refusals write and cache nothing).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastHost } from '../src/components/ui';
import { BillDetailPage } from '../src/pages/BillDetail';

const bill = {
  billNumber: 'BILL-TEN-1205-04', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-04', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 555000, currency: 'PHP' }],
  billedCentavos: 555000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 555000, previousBalanceCentavos: 0, totalDueCentavos: 555000, currency: 'PHP', status: 'overdue',
};
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

describe('TC-FR-003-WEB-01 record payment', () => {
  it('maps ALREADY_PAID to the amount field, keeps the values and retries with the same key', async () => {
    const posts: { body: Record<string, unknown>; key: string }[] = [];
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      if (init.method === 'POST') {
        posts.push({ body: JSON.parse(init.body as string), key: (init.headers as Record<string, string>)['Idempotency-Key'] });
        return posts.length === 1
          ? json(409, { type: 'about:blank', title: 'Conflict', status: 409, detail: 'Payment exceeds the remaining due.', instance: '/v1/payments', code: 'ALREADY_PAID', retryable: false, details: [{ path: 'amountCentavos', message: 'exceeds remaining due' }] })
          : json(201, { resultId: 'OR-1', resource: 'payment', code: 'CREATED' });
      }
      if (url.startsWith('/v1/payments')) return json(200, { items: [], page: 1, limit: 100, total: 0 });
      return json(200, bill);
    }));
    const router = createMemoryRouter([{ path: '/bills/:billNumber', element: <BillDetailPage /> }], { initialEntries: ['/bills/BILL-TEN-1205-04'] });
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ToastHost>
          <RouterProvider router={router} />
        </ToastHost>
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Record payment' }));
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'OR-1' } });
    fireEvent.change(screen.getByLabelText('Amount in pesos'), { target: { value: '6,000' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    expect(await screen.findByText(/more than the ₱5,550.00 still due/)).toBeTruthy();
    expect(screen.getByText('Server reason: Payment exceeds the remaining due.')).toBeTruthy();
    expect((screen.getByLabelText('Transaction reference') as HTMLInputElement).value).toBe('OR-1');
    expect(posts[0].body).toEqual({ billNumber: 'BILL-TEN-1205-04', transactionReference: 'OR-1', amountCentavos: 600000, currency: 'PHP' });

    fireEvent.change(screen.getByLabelText('Amount in pesos'), { target: { value: '5,550.00' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payment' }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.getByText('Payment recorded')).toBeTruthy());
    expect(posts[1].body.amountCentavos).toBe(555000);
    expect(posts[1].key).toBe(posts[0].key);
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
    expect((fetchMock.mock.calls as unknown as [string, RequestInit | undefined][]).some(c => c[1]?.method === "POST")).toBe(false);
  });
});
