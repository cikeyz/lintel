// @vitest-environment jsdom
// Statement view (FR-005): server figures only, the trace in words, the
// mismatch rule (NFR-USE-003), and the bill status rendering.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { CreditRefund, Statement } from '../src/api/types';
import { BillStatus } from '../src/components/BillStatus';
import { StatementView } from '../src/components/StatementView';
import { allocationTrace } from '../src/lib/trace';

const inputs = { occupantCount: 6, daysPresent: null, daysTotal: null, fixedAmountCentavos: null, fixedPctBasisPoints: null };
const water = {
  kind: 'utility' as const, itemKey: 'util:1', description: 'Water', amountCentavos: 20000, currency: 'PHP' as const,
  allocation: { chargeCode: 'CHG-WA-UNIT', tenancyCode: 'TEN-1205-03', ruleCode: 'RULE-UNIT', method: 'equal' as const, amountCentavos: 20000, currency: 'PHP' as const, inputs },
};
const statement: Statement = {
  billNumber: 'BILL-TEN-1205-03', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-03', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Pinned September rent', amountCentavos: 400000, currency: 'PHP' }, water],
  billedCentavos: 420000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 420000, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 420000, currency: 'PHP', status: 'overdue', propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 4', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B4', spaceLabel: 'B4' },
};

describe('TC-FR-005-WEB-01 statement view', () => {
  it('shows the server total due as the one large figure', () => {
    render(<StatementView s={statement} />);
    expect(screen.getAllByText('₱4,200.00').length).toBeGreaterThan(0);
    expect(screen.getByText('Equal share among 6 occupants')).toBeTruthy();
  });
  it('shows charge and rule codes to staff only', () => {
    expect(allocationTrace(water)).toBe('Equal share among 6 occupants, charge CHG-WA-UNIT, rule RULE-UNIT');
    expect(allocationTrace(water, false)).toBe('Equal share among 6 occupants');
  });
  it('refuses to present a total when the lines do not add up', () => {
    render(<StatementView s={{ ...statement, billedCentavos: 555000 }} />);
    expect(screen.getByRole('alert').textContent).toContain('Do not rely on or print this statement');
  });
  it('TC-FR-005-WEB-02 shows credit carried forward and credit applied only when present', () => {
    const { rerender } = render(<StatementView s={statement} />);
    expect(screen.queryByText('Carried forward as credit')).toBeNull();
    expect(screen.queryByText('Credit applied')).toBeNull();
    rerender(<StatementView s={{ ...statement, paidCentavos: 450000, creditForwardedCentavos: 30000, balanceCentavos: 0, totalDueCentavos: 0, status: 'paid' }} />);
    expect(screen.getByText('Carried forward as credit')).toBeTruthy();
    expect(screen.getByText('₱300.00')).toBeTruthy();
    rerender(<StatementView s={{ ...statement, creditAppliedCentavos: 30000, balanceCentavos: 390000, totalDueCentavos: 390000, status: 'partial' }} />);
    expect(screen.getByText('Credit applied')).toBeTruthy();
    expect(screen.getByText('-₱300.00')).toBeTruthy();
  });
  it('describes every allocation method from stored inputs', () => {
    const at = (method: 'room_based' | 'occupancy_day' | 'fixed' | 'included', extra = {}) =>
      allocationTrace({ ...water, allocation: { ...water.allocation, method, inputs: { ...inputs, ...extra } } }, false);
    expect(at('room_based')).toBe('Room share among 6 occupants');
    expect(at('occupancy_day', { daysPresent: 12, daysTotal: 30 })).toBe('Share for 12 of 30 days present');
    expect(at('fixed', { fixedAmountCentavos: 90000 })).toBe('Fixed amount of ₱900.00');
    expect(at('fixed', { fixedPctBasisPoints: 2500 })).toBe('Fixed 25% of the charge');
    expect(at('included')).toBe('Included in rent');
  });
});

describe('TC-FR-007-WEB-01 refund owed on the statement (ADR0022)', () => {
  it('shows the tenant the refund owed apart from the total due, nothing when none is owed, and leaves staff to the refund panel', () => {
    const final = { ...statement, kind: 'final' as const, billedCentavos: 0, items: [], balanceCentavos: 0, totalDueCentavos: 0, status: 'paid' as const };
    const { rerender } = render(<StatementView s={final} />);
    expect(screen.queryByText('Refund owed to you')).toBeNull();
    rerender(<StatementView s={{ ...final, creditRefundOwedCentavos: 100000 }} />);
    expect(screen.getByRole('heading', { name: 'Refund owed to you' })).toBeTruthy();
    expect(screen.getByText('₱1,000.00')).toBeTruthy();
    expect(screen.getByText(/not part of the total due/)).toBeTruthy();
    // The total due stays the server's figure; the refund is never subtracted from it.
    expect(screen.getAllByText('₱0.00').length).toBeGreaterThan(0);
    rerender(<StatementView s={{ ...final, creditRefundOwedCentavos: 100000 }} viewer="staff" showCodes />);
    // Staff read the same figure in the bill page's refund panel; it is not repeated here.
    expect(screen.queryByRole('heading', { name: 'Refund owed to you' })).toBeNull();
    expect(screen.queryByText('₱1,000.00')).toBeNull();
  });
});

describe('TC-FR-007-WEB-03 the tenant keeps seeing its refunds once paid (contract 1.5.0)', () => {
  const final = { ...statement, kind: 'final' as const, billedCentavos: 0, items: [], balanceCentavos: 0, totalDueCentavos: 0, status: 'paid' as const };
  const paid: CreditRefund = { refundCode: 'REFUND-TEN-1205-03-1', tenancyCode: 'TEN-1205-03', amountCentavos: 160000, currency: 'PHP', status: 'paid', transactionReference: 'GCASH-0001', paidAt: '2026-10-17T05:00:00.000Z', createdAt: '2026-10-17T04:00:00.000Z' };
  const owed: CreditRefund = { ...paid, refundCode: 'REFUND-TEN-1205-03-2', amountCentavos: 20000, status: 'owed', transactionReference: null, paidAt: null };
  it('shows a paid refund with its payout date and reference when nothing is owed any more', () => {
    render(<StatementView s={final} refunds={[paid]} />);
    expect(screen.getByRole('heading', { name: 'Refund paid to you' })).toBeTruthy();
    expect(screen.getByText('₱1,600.00')).toBeTruthy();
    expect(screen.getByText(/^Paid 17 Oct 2026/).textContent).toBe('Paid 17 Oct 2026Reference GCASH-0001');
    // One paid refund is the figure itself; it is not listed again.
    expect(screen.queryByRole('list', { name: 'Credit refunds of TEN-1205-03' })).toBeNull();
    // The total due stays the server's figure.
    expect(screen.getAllByText('₱0.00').length).toBeGreaterThan(0);
  });
  it('keeps the owed figure as the focus and lists paid and owed refunds together, but never lists a single owed refund twice', () => {
    const { rerender } = render(<StatementView s={{ ...final, creditRefundOwedCentavos: 20000 }} refunds={[paid, owed]} />);
    expect(screen.getByRole('heading', { name: 'Refund owed to you' })).toBeTruthy();
    const list = screen.getByRole('list', { name: 'Credit refunds of TEN-1205-03' });
    expect(list.textContent).toContain('Owed to you');
    expect(list.textContent).toContain('Not paid out yet');
    expect(list.textContent).toContain('Paid 17 Oct 2026');
    expect(list.textContent).toContain('Reference GCASH-0001');
    rerender(<StatementView s={{ ...final, creditRefundOwedCentavos: 20000 }} refunds={[owed]} />);
    expect(screen.queryByRole('list', { name: 'Credit refunds of TEN-1205-03' })).toBeNull();
    expect(screen.getAllByText('₱200.00')).toHaveLength(1);
  });
  it('shows nothing about refunds when the stay has none, and nothing to staff', () => {
    const { rerender } = render(<StatementView s={final} refunds={[]} />);
    expect(screen.queryByRole('heading', { name: /Refund/ })).toBeNull();
    rerender(<StatementView s={final} refunds={[paid, { ...paid, refundCode: 'REFUND-TEN-1205-03-2' }]} viewer="staff" showCodes />);
    expect(screen.queryByRole('heading', { name: /Refund/ })).toBeNull();
    expect(screen.queryByText(/GCASH-0001/)).toBeNull();
  });
});

describe('TC-FR-003-WEB-12 unused credit of the stay on the statement (ADR0038 D5)', () => {
  it('is hidden at zero and shown apart from the totals when the stay holds credit, for the tenant and for staff', () => {
    const { rerender } = render(<StatementView s={statement} />);
    expect(screen.queryByRole('region', { name: 'Unused credit on this stay' })).toBeNull();
    rerender(<StatementView s={{ ...statement, creditBalanceCentavos: 15000 }} />);
    const tenantView = screen.getByRole('region', { name: 'Unused credit on this stay' });
    expect(tenantView.textContent).toContain('₱150.00');
    // An h2 like the Lines and totals panel after it, so the heading order stays valid under the page h1.
    expect(screen.getByRole('heading', { name: 'Unused credit on this stay', level: 2 })).toBeTruthy();
    expect(tenantView.textContent).toContain('refunded to you. It is not part of the total due.');
    // Not a line of the totals table, and the total due is unchanged.
    expect(screen.getByRole('table', { name: 'Lines and totals of BILL-TEN-1205-03' }).textContent).not.toContain('Unused credit');
    expect(screen.getAllByText('₱4,200.00').length).toBeGreaterThan(0);
    rerender(<StatementView s={{ ...statement, creditBalanceCentavos: 15000 }} viewer="staff" showCodes />);
    const staffView = screen.getByRole('region', { name: 'Unused credit on this stay' });
    expect(staffView.textContent).toContain('₱150.00');
    expect(staffView.textContent).toContain("Paid above this stay's bills");
  });
});

describe('BillStatus', () => {
  it('badges overdue on a single bill and keeps lists plain', () => {
    const { rerender } = render(<BillStatus value="overdue" />);
    expect(screen.getByText('Overdue').className).toContain('bg-amber-tint');
    rerender(<BillStatus value="overdue" plain />);
    expect(screen.getByText('Overdue').className).not.toContain('bg-amber-tint');
    rerender(<BillStatus value="partial" />);
    expect(screen.getByText('Partly paid')).toBeTruthy();
  });
});
