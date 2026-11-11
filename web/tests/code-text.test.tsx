// @vitest-environment jsdom
// A long public code in the verified damage charge (FR-018) breaks only after
// its hyphens, so the final bill link and the report codes stay inside the
// card at 375px instead of widening the page.
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setCsrfToken } from '../src/api/client';
import type { Inspection } from '../src/api/types';
import { VerifiedChargePanel } from '../src/components/VerifiedChargePanel';
import { T, json, problem, renderRoute, signInAs, stubFetch } from './helpers-ui';

const STAFF_ID = '00000000-0000-4000-8000-000000000001';
const CODE = 'INSP-OUT-TEN-DEMO-04';
const BILL = 'FINAL-CYC-SMP-2026-09-TEN-DEMO-04';
const REPORT = 'DR-INSP-OUT-TEN-DEMO-04-CABINET-01';
const OUT = { inspectionCode: CODE, tenancyCode: 'TEN-DEMO-04', kind: 'move_out', status: 'performed', requestedAt: T, performedAt: T, performedBy: STAFF_ID, createdAt: T } as Inspection;
const CHARGE = {
  inspectionCode: CODE, tenancyCode: 'TEN-DEMO-04', reportCodes: [REPORT], amountCentavos: 275000, currency: 'PHP', classificationSnapshot: 'tenant_caused',
  verifiedBy: STAFF_ID, verifiedAt: T, evidenceRefs: [], state: 'billed', billNumber: BILL, createdAt: T,
};

beforeEach(() => {
  signInAs('landlord');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

describe('TC-FR-018-WEB-06 long codes in the damage charge wrap after their hyphens', () => {
  it('breaks the final bill link and each report code after hyphens and keeps the whole code as text', async () => {
    stubFetch(call => (call.url === `/v1/inspections/${CODE}/verified-charge` ? json(200, CHARGE) : problem(404, 'NOT_FOUND', `unexpected ${call.url}`)));
    renderRoute(`/inspections/${CODE}`, '/inspections/:inspectionCode', <VerifiedChargePanel inspection={OUT} reports={[]} />);

    const link = await screen.findByRole('link', { name: BILL });
    expect(link.textContent).toBe(BILL);
    expect(link.className).not.toContain('whitespace-nowrap');
    expect(link.querySelectorAll('wbr').length).toBe(BILL.split('-').length - 1);
    expect(link.querySelector('wbr')?.previousSibling?.textContent).toBe('-');

    const item = screen.getByText((_, el) => el?.tagName === 'LI' && el.textContent === REPORT);
    expect(item.className).not.toContain('whitespace-nowrap');
    expect(item.querySelectorAll('wbr').length).toBe(REPORT.split('-').length - 1);
  });
});
