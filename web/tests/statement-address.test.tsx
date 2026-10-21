// @vitest-environment jsdom
// Statement address and stay space on screen and on paper (contract 1.13.0,
// ADR0033 D3 to D5, FR-005): both viewers see the property address and the
// space of the bill's own stay in words; staff also see the code of the finest
// level; the printed statement carries both lines for staff and tenant alike.
import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Statement } from '../src/api/types';
import { StatementView } from '../src/components/StatementView';
import { addressText, stayCode, stayText } from '../src/lib/place';
import { StatementPrintPage } from '../src/pages/Print';
import { json, polyfillRadix, renderRoute, signInAs, stubFetch } from './helpers-ui';

const BED = { kind: 'bed' as const, unitCode: 'U-1205', roomCode: 'U-1205-BR1', roomLabel: 'BR1', spaceCode: 'U-1205-BR1-B1', spaceLabel: 'B1' };
const ROOM = { kind: 'room' as const, unitCode: 'U-SA-A1', roomCode: 'U-SA-A1-R2', roomLabel: 'Bedroom 2 (solo)' };
const UNIT = { kind: 'unit' as const, unitCode: 'U-SA-A2' };
const statement: Statement = {
  billNumber: 'BILL-TEN-1205-01', cycleCode: 'CYC-2026-09', tenancyCode: 'TEN-1205-01', kind: 'regular', issueDate: '2026-10-01', dueDate: '2026-10-05',
  items: [{ kind: 'rent', itemKey: 'rent', description: 'Pinned September rent', amountCentavos: 400000, currency: 'PHP' }],
  billedCentavos: 400000, paidCentavos: 0, depositAppliedCentavos: 0, balanceCentavos: 400000, creditAppliedCentavos: 0, creditForwardedCentavos: 0, creditRefundOwedCentavos: 0, creditBalanceCentavos: 0, previousBalanceCentavos: 0, totalDueCentavos: 400000, currency: 'PHP', status: 'unpaid',
  propertyName: 'Synthetic Lintel Property', tenantName: 'Synthetic Tenant 1', propertyAddressLine: 'Synthetic address', propertyCity: 'Synthetic city', stay: BED,
};

beforeEach(() => polyfillRadix());
afterEach(() => vi.unstubAllGlobals());

// The space is one phrase split over StayText's spans ("unit <code>" sits in a no-wrap span), so match the
// innermost element whose whole text is the phrase.
const phrase = (text: string) => (_: string, el: Element | null) =>
  !!el && el.textContent === text && ![...el.children].some(child => child.textContent === text);

describe('TC-FR-005-WEB-07 the statement names its place (ADR0033)', () => {
  it('words the space by grain from the server labels and codes only', () => {
    expect(stayText(BED)).toBe('B1 in BR1, unit U-1205');
    expect(stayText(ROOM)).toBe('Bedroom 2 (solo), unit U-SA-A1');
    expect(stayText(UNIT)).toBe('Whole unit U-SA-A2');
    expect([stayCode(BED), stayCode(ROOM), stayCode(UNIT)]).toEqual(['U-1205-BR1-B1', 'U-SA-A1-R2', 'U-SA-A2']);
    expect(addressText(statement)).toBe('Synthetic address, Synthetic city');
  });
  it('shows a tenant the address and the space in words, without the space code', () => {
    render(<StatementView s={statement} />);
    expect(screen.getByText('Address')).toBeTruthy();
    expect(screen.getByText('Synthetic address')).toBeTruthy();
    expect(screen.getByText('Synthetic city')).toBeTruthy();
    expect(screen.getByText('Space')).toBeTruthy();
    expect(screen.getAllByText(phrase('B1 in BR1, unit U-1205')).length).toBeGreaterThan(0);
    expect(screen.queryByText('U-1205-BR1-B1')).toBeNull();
  });
  it('shows staff the code of the finest level under the words, for a room and a whole unit too', () => {
    const { rerender } = render(<StatementView s={statement} viewer="staff" showCodes />);
    expect(screen.getByText('U-1205-BR1-B1').className).toContain('tabular-nums');
    // The unit and its code stay on one line; a code never breaks at its hyphens.
    expect(screen.getByText('unit U-1205').className).toContain('whitespace-nowrap');
    rerender(<StatementView s={{ ...statement, stay: ROOM }} viewer="staff" showCodes />);
    expect(screen.getAllByText(phrase('Bedroom 2 (solo), unit U-SA-A1')).length).toBeGreaterThan(0);
    expect(screen.getByText('U-SA-A1-R2')).toBeTruthy();
    rerender(<StatementView s={{ ...statement, stay: UNIT }} viewer="staff" showCodes />);
    expect(screen.getAllByText(phrase('Whole unit U-SA-A2')).length).toBeGreaterThan(0);
    expect(screen.getByText('U-SA-A2')).toBeTruthy();
  });
});

describe('TC-FR-005-WEB-08 the printed statement carries the address and the space (ADR0033)', () => {
  for (const viewer of ['tenant', 'staff'] as const) {
    it(`prints both lines for the ${viewer}`, async () => {
      signInAs(viewer === 'tenant' ? 'tenant' : 'landlord');
      stubFetch(() => json(200, statement));
      const path = viewer === 'tenant' ? '/statements/:billNumber/print' : '/bills/:billNumber/print';
      renderRoute(path.replace(':billNumber', 'BILL-TEN-1205-01'), path, <StatementPrintPage viewer={viewer} />);
      expect(await screen.findByRole('heading', { name: 'Statement of account' })).toBeTruthy();
      expect(screen.getByText('Synthetic address, Synthetic city')).toBeTruthy();
      expect(screen.getAllByText(phrase('B1 in BR1, unit U-1205')).length).toBeGreaterThan(0);
    });
  }
});
