// @vitest-environment jsdom
// Staff credit refund payout (FR-007, ADR0022 D5, contract 1.4.0): the final
// bill lists the stay's refunds from GET /v1/tenancies/{id}/credit-refunds;
// Record payout posts the transfer reference to POST /v1/credit-refunds/{id}/payout
// with one Idempotency-Key per dialog; a taken reference is a field error and
// the corrected retry reuses the key; ALREADY_PAID says another payout exists.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ToastHost } from '../src/components/ui';
import { BillDetailPage } from '../src/pages/BillDetail';

const finalBill = {
  billNumber: 'FINAL-CYC-2026-09-TEN-1205-04', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-04', kind: 'final', issueDate: '2026-09-30', dueDate: '2026-10-05',
  items: [], billedCentavos: 0, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 0, creditAppliedCentavos: 0, creditForwardedCentavos: 0,
  creditRefundOwedCentavos: 35000, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 0, currency: 'PHP', status: 'paid', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};
const owed = { refundCode: 'REFUND-TEN-1205-04-1', tenancyCode: 'TEN-1205-04', amountCentavos: 35000, currency: 'PHP', status: 'owed', transactionReference: null, paidAt: null, createdAt: '2026-10-17T04:00:00Z' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const problem = (code: string, detail: string, details?: unknown) =>
  json(409, { type: 'about:blank', title: 'Conflict', status: 409, detail, instance: '/v1/credit-refunds/REFUND-TEN-1205-04-1/payout', code, retryable: false, ...(details ? { details } : {}) });

afterEach(() => vi.unstubAllGlobals());

function renderBill() {
  const router = createMemoryRouter([{ path: '/bills/:billNumber', element: <BillDetailPage /> }], { initialEntries: [`/bills/${finalBill.billNumber}`] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastHost>
        <RouterProvider router={router} />
      </ToastHost>
    </QueryClientProvider>,
  );
}

function stub(answers: Response[]) {
  const posts: { url: string; body: Record<string, unknown>; key: string }[] = [];
  let paid = false;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
    if (init.method === 'POST') {
      posts.push({ url, body: JSON.parse(init.body as string), key: (init.headers as Record<string, string>)['Idempotency-Key'] });
      const answer = answers[posts.length - 1];
      if (answer.status === 201) paid = true;
      return answer;
    }
    if (url.startsWith('/v1/payments')) return json(200, { items: [], page: 1, limit: 100, total: 0 });
    if (url.startsWith('/v1/tenancies/TEN-1205-04/credit-refunds')) {
      const items = [paid ? { ...owed, status: 'paid', transactionReference: 'GCASH-2', paidAt: '2026-10-17T05:00:00Z' } : owed];
      return json(200, { items, page: 1, limit: 100, total: 1 });
    }
    return json(200, paid ? { ...finalBill, creditRefundOwedCentavos: 0 } : finalBill);
  }));
  return posts;
}

describe('TC-FR-007-WEB-02 record a credit refund payout', () => {
  it('lists the owed refund, maps a taken reference to the field, retries with the same key and shows the payout', async () => {
    const posts = stub([
      problem('DUPLICATE_RESOURCE', 'A refund payout with this transaction reference already exists.', [{ path: 'transactionReference', message: 'Already exists' }]),
      json(201, { resultId: 'REFUND-TEN-1205-04-1', resource: 'credit_refund_payout', code: 'POSTED' }),
    ]);
    renderBill();
    const table = await screen.findByRole('table', { name: 'Credit refunds of TEN-1205-04' });
    expect(within(table).getByText('Owed to the tenant')).toBeTruthy();
    expect(within(table).getByText('₱350.00')).toBeTruthy();
    fireEvent.click(within(table).getByRole('button', { name: 'Record payout' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payout' }).at(-1) as HTMLElement);
    expect(await screen.findByText('Enter the reference of the transfer or receipt.')).toBeTruthy();
    expect(posts).toHaveLength(0);
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'GCASH-1' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payout' }).at(-1) as HTMLElement);
    expect(await screen.findByText(/already recorded for a refund payout/)).toBeTruthy();
    expect(posts[0].url).toBe('/v1/credit-refunds/REFUND-TEN-1205-04-1/payout');
    expect(posts[0].body).toEqual({ transactionReference: 'GCASH-1' });
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'GCASH-2' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payout' }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.getByText('Refund payout recorded')).toBeTruthy());
    expect(posts[1].key).toBe(posts[0].key);
    // The reference sits in its own no-wrap span, so the cell text is matched whole.
    expect(await screen.findByText((_, el) => el?.tagName === 'TD' && el.textContent?.startsWith('Paid, reference GCASH-2') === true)).toBeTruthy();
    expect(within(await screen.findByRole('table', { name: 'Credit refunds of TEN-1205-04' })).queryByRole('button', { name: 'Record payout' })).toBeNull();
  });

  it('says the refund is already paid when another payout was recorded first', async () => {
    stub([problem('ALREADY_PAID', 'This refund is already paid out.')]);
    renderBill();
    const table = await screen.findByRole('table', { name: 'Credit refunds of TEN-1205-04' });
    fireEvent.click(within(table).getByRole('button', { name: 'Record payout' }));
    fireEvent.change(screen.getByLabelText('Transaction reference'), { target: { value: 'GCASH-3' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record payout' }).at(-1) as HTMLElement);
    expect(await screen.findByText(/This refund is already paid out\. Close this dialog/)).toBeTruthy();
  });
});
