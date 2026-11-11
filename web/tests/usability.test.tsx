// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BillsPage } from '../src/pages/Bills';
import { StatementView } from '../src/components/StatementView';
import { SignIn } from '../src/pages/SignIn';
import { ProblemNotice } from '../src/components/ui/Notice';
import { ApiProblem } from '../src/api/client';
import type { Statement } from '../src/api/types';
import { useBills } from '../src/api/queries';
import { useSession } from '../src/session/session';
vi.mock('../src/api/queries', async original => ({ ...await original<typeof import('../src/api/queries')>(), useBills: vi.fn(), useProperty: () => ({ data: undefined }) }));

const bill: Statement = {
  billNumber: 'BILL-OLD', tenancyCode: 'TEN-ONE', cycleCode: 'CYC-09', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  propertyName: 'Synthetic property', tenantName: 'Synthetic Person', propertyAddressLine: 'Synthetic address', propertyCity: 'Manila',
  stay: { kind: 'unit', unitCode: 'U-ONE' }, items: [{ kind: 'rent', itemKey: 'rent', description: 'Rent', amountCentavos: 10000, currency: 'PHP' }],
  billedCentavos: 10000, paidCentavos: 0, balanceCentavos: 10000, totalDueCentavos: 10000, previousBalanceCentavos: 0,
  depositAppliedCentavos: 0, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditBalanceCentavos: 0, creditRefundOwedCentavos: 0, currency: 'PHP', status: 'overdue',
};
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
function bills() {
  vi.mocked(useBills).mockReturnValue({ data: [{ ...bill, billNumber: 'BILL-PAID', balanceCentavos: 0, status: 'paid' }, bill, { ...bill, billNumber: 'BILL-NEW', issueDate: '2026-11-01', dueDate: '2026-11-05' }] } as ReturnType<typeof useBills>);
  render(<MemoryRouter><BillsPage /></MemoryRouter>);
}
describe('TC-FR-005-WEB-09 staff bill discovery', () => {
  it('puts outstanding bills first, then earliest due, and links the tenant name to the stay', () => {
    bills();
    const rows = within(screen.getByRole('table', { name: 'Bills' })).getAllByRole('row');
    expect(rows.slice(1).map(r => within(r).getAllByRole('link')[0].textContent)).toEqual(['BILL-OLD', 'BILL-NEW', 'BILL-PAID']);
    expect(screen.getAllByRole('link', { name: 'Synthetic Person' })[0].getAttribute('href')).toBe('/stays/TEN-ONE');
    expect(screen.getByRole('tab', { name: 'Past due, any balance' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Past due, no payments' })).toBeTruthy();
  });
  it('uses compact bill cards on phones and keeps the bill reference available', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
    bills();
    const list = screen.getByRole('list', { name: 'Bills' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).queryByText('Kind')).toBeNull();
    expect(within(list).getByRole('link', { name: /BILL-OLD/ })).toBeTruthy();
  });
});
describe('TC-FR-005-WEB-10 tenant statement hierarchy', () => {
  it('puts the due date immediately after the total and collapses technical references', () => {
    render(<MemoryRouter><StatementView s={bill} /></MemoryRouter>);
    expect(screen.getByText((_, el) => el?.tagName === 'P' && el.textContent === 'Due by 5 Oct 2026')).toBeTruthy();
    const references = screen.getByText('Statement reference').closest('details');
    expect(references?.hasAttribute('open')).toBe(false);
    expect(references?.textContent).toContain('CYC-09');
    expect(references?.textContent).toContain('TEN-ONE');
  });
  it('deducts only the payment applied to this bill while keeping the full payment visible', () => {
    render(<MemoryRouter><StatementView s={{ ...bill, paidCentavos: 11000, creditForwardedCentavos: 1000, balanceCentavos: 0, totalDueCentavos: 0, status: 'paid' }} /></MemoryRouter>);
    const paid = screen.getByRole('row', { name: /Paid toward this bill/ });
    expect(within(paid).getByText('-₱100.00')).toBeTruthy();
    expect(paid.textContent).toContain('₱110.00 received');
    expect(paid.textContent).toContain('₱10.00 reserved as credit');
    expect(screen.getByRole('region', {name:'Credit carried forward'}).textContent).toContain('₱10.00');
  });
  it('keeps staff navigation direct and credit outside the totals arithmetic', () => {
    render(<MemoryRouter><StatementView s={{ ...bill, creditForwardedCentavos: 1000 }} viewer="staff" /></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Synthetic Person' }).getAttribute('href')).toBe('/stays/TEN-ONE');
    expect(screen.getByRole('link', { name: /Whole unit U-ONE/ }).getAttribute('href')).toBe('/units/U-ONE');
    const credit = screen.getByText('Carried forward as credit');
    expect(credit.closest('tr')).toBeNull();
    expect(credit.closest('section')?.textContent).toContain('₱10.00');
  });
});
describe('TC-NFR-USE-002-WEB-03 form focus and refusal deduplication', () => {
  it('focuses the first invalid field after submitting sign-in', async () => {
    useSession.setState({ status: 'anonymous', me: null });
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><SignIn /></MemoryRouter></QueryClientProvider>);
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText('Email')));
  });
  it('shows an identical server reason once and preserves a distinct reason', () => {
    const problem = new ApiProblem(409, 'DUPLICATE_RESOURCE', 'Already recorded.');
    const { rerender } = render(<ProblemNotice problem={problem} copy="Already recorded." />);
    expect(screen.getByRole('alert').textContent).toBe('Already recorded.');
    rerender(<ProblemNotice problem={problem} copy="Choose a different reference." />);
    expect(screen.getByRole('alert').textContent).toContain('Already recorded.');
    expect(screen.getByRole('alert').textContent).toContain('Choose a different reference.');
  });
});

describe('TC-NFR-USE-001-WEB-05 keyboard access to overflowing tables', () => {
  it('gives the scroll area a name and a keyboard focus target', async () => {
    const { Table } = await import('../src/components/ui/Table');
    render(<Table caption="Synthetic ledger"><tbody><tr><td>Long reference</td></tr></tbody></Table>);
    const scroll = screen.getByRole('region', { name: 'Synthetic ledger scroll area' });
    expect(scroll.tabIndex).toBe(0);
    scroll.focus();
    expect(document.activeElement).toBe(scroll);
  });
});

describe('TC-FR-002-WEB-05 direct unit navigation', () => {
  it('links a whole-unit stay by its public unit code', async () => {
    const { SpaceLink } = await import('../src/components/SpaceLink');
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><SpaceLink space={{kind:'unit',unitCode:'U-ONE'}}>Whole unit U-ONE</SpaceLink></MemoryRouter></QueryClientProvider>);
    expect(screen.getByRole('link', {name:'Whole unit U-ONE'}).getAttribute('href')).toBe('/units/U-ONE');
  });
});
