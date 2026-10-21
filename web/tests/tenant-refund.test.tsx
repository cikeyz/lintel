// @vitest-environment jsdom
// Tenant statements list (FR-005, FR-007, contract 1.5.0): the stays with a
// final statement read their credit refunds from
// GET /v1/tenancies/{id}/credit-refunds; owed and paid refunds stay listed
// with the payout day and reference.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RefundTable } from '../src/components/RefundList';
import { StatementsPage } from '../src/pages/Statements';

const base = {
  cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-03', items: [], billedCentavos: 0, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 0,
  creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 0, currency: 'PHP', status: 'paid', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};
const regular = { ...base, billNumber: 'BILL-TEN-1205-03', kind: 'regular', issueDate: '2026-09-01', dueDate: '2026-09-05' };
const final = { ...base, billNumber: 'FINAL-CYC-2026-09-TEN-1205-03', kind: 'final', issueDate: '2026-09-30', dueDate: '2026-10-05' };
const paid = { refundCode: 'REFUND-TEN-1205-03-1', tenancyCode: 'TEN-1205-03', amountCentavos: 160000, currency: 'PHP', status: 'paid', transactionReference: 'GCASH-0001', paidAt: '2026-10-17T05:00:00.000Z', createdAt: '2026-10-17T04:00:00.000Z' };
const owed = { ...paid, refundCode: 'REFUND-TEN-1205-03-2', amountCentavos: 20000, status: 'owed', transactionReference: null, paidAt: null };
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });

afterEach(() => vi.unstubAllGlobals());

function stub(statements: unknown[], refunds: unknown[]) {
  const urls: string[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    urls.push(url);
    if (url.startsWith('/v1/tenancies/TEN-1205-03/credit-refunds')) return json({ items: refunds, page: 1, limit: 100, total: refunds.length });
    return json({ items: statements, page: 1, limit: 100, total: statements.length });
  }));
  return urls;
}

function renderList() {
  const router = createMemoryRouter([{ path: '/statements', element: <StatementsPage /> }], { initialEntries: ['/statements'] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe('TC-FR-007-WEB-04 tenant statements list the stay credit refunds', () => {
  it('lists a paid refund with its payout date and reference after nothing is owed', async () => {
    const urls = stub([regular, { ...final, creditRefundOwedCentavos: 0 }], [paid]);
    renderList();
    const table = await screen.findByRole('table', { name: 'Your credit refunds' });
    expect(table.textContent).toContain('Paid 17 Oct 2026');
    expect(table.textContent).toContain('Reference GCASH-0001');
    expect(table.textContent).toContain('₱1,600.00');
    expect(screen.getByText('Every statement is paid.')).toBeTruthy();
    expect(urls.filter(u => u.includes('/credit-refunds'))).toHaveLength(1);
  });
  it('lists owed and paid refunds together, in the server order', async () => {
    stub([regular, { ...final, creditRefundOwedCentavos: 20000 }], [paid, owed]);
    renderList();
    const table = await screen.findByRole('table', { name: 'Your credit refunds' });
    const rows = table.querySelectorAll('tbody tr');
    expect([...rows].map(r => r.textContent)).toEqual([
      'Paid 17 Oct 2026Reference GCASH-0001₱1,600.00',
      'Owed to youNot paid out yet₱200.00',
    ]);
  });
  it('reads no refunds while no stay has a final statement or a refund owed', async () => {
    const urls = stub([{ ...regular, creditRefundOwedCentavos: 0 }], []);
    renderList();
    expect(await screen.findByText('BILL-TEN-1205-03')).toBeTruthy();
    expect(urls.some(u => u.includes('/credit-refunds'))).toBe(false);
    expect(screen.queryByRole('table', { name: 'Your credit refunds' })).toBeNull();
  });
  it('names the stay only when refunds of several stays share the table', () => {
    const other = { ...owed, refundCode: 'REFUND-TEN-1205-09-1', tenancyCode: 'TEN-1205-09' } as never;
    const { rerender } = render(<RefundTable refunds={[paid as never]} caption="Your credit refunds" />);
    expect(screen.queryByRole('columnheader', { name: 'Stay' })).toBeNull();
    rerender(<RefundTable refunds={[paid as never, other]} caption="Your credit refunds" showStay />);
    expect(screen.getByRole('columnheader', { name: 'Stay' })).toBeTruthy();
    expect(screen.getAllByText('TEN-1205-09').length).toBeGreaterThan(0);
  });
});
