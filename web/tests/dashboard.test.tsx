// @vitest-environment jsdom
// Staff property dashboard (FR-016 basic dashboards): one sentence from
// GET /v1/dashboard/summary, the two figures that decide the next action and
// the tables behind them; no stat banner, every figure the server's.
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage, dashboardSentence } from '../src/pages/Dashboard';
import { T, json, polyfillRadix, renderRoute, signInAs, stubFetch } from './helpers-ui';

const SUMMARY = {
  propertyCode: 'PROP-001',
  occupancy: [
    { unitCode: 'U-1205', capacity: 6, occupants: 5 },
    { unitCode: 'U-2101', capacity: 6, occupants: 6 },
    { unitCode: 'U-2102', capacity: 4, occupants: 4 },
    { unitCode: 'U-2103', capacity: 2, occupants: 2 },
    { unitCode: 'U-2104', capacity: 2, occupants: 2 },
  ],
  pendingInspections: 1,
  pendingMaintenanceTasks: 1,
  restrictedSpaces: 0,
  // Contract 1.10.0 (ADR0030): every summary carries billing; this property has no bill.
  billing: { currency: 'PHP' as const, outstandingBills: 0, outstandingCentavos: 0, overdueBills: 0, overdueCentavos: 0, latestCycle: null },
};
const page = (items: unknown[]) => ({ items, page: 1, limit: 100, total: items.length });
const inspection = (code: string, status: string) => ({ inspectionCode: code, tenancyCode: 'TEN-1205-02', kind: 'move_out', status, requestedAt: T, performedAt: null, performedBy: null, createdAt: T });

beforeEach(() => {
  polyfillRadix();
  signInAs('landlord');
});
afterEach(() => vi.unstubAllGlobals());

describe('TC-FR-016-WEB-01 property dashboard', () => {
  it('builds the sentence from the summary numbers', () => {
    expect(dashboardSentence(SUMMARY)).toBe('1 of 20 places is free across 5 units.');
    expect(dashboardSentence({ ...SUMMARY, occupancy: [{ unitCode: 'U-1', capacity: 2, occupants: 2 }], restrictedSpaces: 2 })).toBe(
      'Every one of the 2 places across 1 unit is taken. 2 rooms or beds are restricted.',
    );
    expect(dashboardSentence({ ...SUMMARY, occupancy: [] })).toBe('No places are set up yet across 0 units.');
  });

  it('reads the summary for the property, leads to the one pending inspection and lists overdue tasks as text', async () => {
    const calls = stubFetch(({ url }) => {
      if (url.startsWith('/v1/properties')) return json(200, page([{ propertyCode: 'PROP-001', propertyName: 'Synthetic Lintel Property', addressLine: 'a', city: 'c', createdAt: T }]));
      if (url.startsWith('/v1/dashboard/summary')) return json(200, SUMMARY);
      if (url.startsWith('/v1/inspections')) return json(200, page([inspection('INSP-OUT-TEN-1205-02', 'pending'), inspection('INSP-IN-TEN-1205-02', 'performed')]));
      if (url.startsWith('/v1/maintenance-tasks'))
        return json(200, page([{ taskCode: 'TASK-1', scheduleCode: null, assetCode: 'ASSET-1', dueDate: '2026-09-29', status: 'pending', completedAt: null, overdue: true, createdAt: T }]));
      return json(404, {});
    });
    renderRoute('/dashboard', '/dashboard', <DashboardPage />);
    expect(await screen.findByText('1 of 20 places is free across 5 units.')).toBeTruthy();
    expect(calls.some(c => c.url === '/v1/dashboard/summary?propertyCode=PROP-001')).toBe(true);
    expect(calls.some(c => c.url.startsWith('/v1/maintenance-tasks?propertyCode=PROP-001'))).toBe(true);

    const waiting = screen.getByRole('region', { name: 'Waiting on you' });
    const go = within(waiting).getByRole('link', { name: 'Perform the inspection' });
    expect(go.getAttribute('href')).toBe('/inspections/INSP-OUT-TEN-1205-02');
    expect(within(waiting).getByText('1 is past the due date')).toBeTruthy();

    // Only pending inspections are listed; a performed one is not work waiting.
    const table = await screen.findByRole('table', { name: 'Inspections to perform' });
    expect(within(table).queryByText('INSP-IN-TEN-1205-02')).toBeNull();
    expect(within(table).getByText('INSP-OUT-TEN-1205-02')).toBeTruthy();
    expect(within(screen.getByRole('table', { name: 'Pending maintenance tasks' })).getByText('Overdue')).toBeTruthy();
    expect(screen.getByRole('table', { name: /Occupancy by unit/ })).toBeTruthy();
    // One filled primary action on the screen.
    expect(document.querySelectorAll('.bg-beam').length).toBe(1);
  });

  it('shows the scope 404 as a problem with the way back', async () => {
    stubFetch(({ url }) => {
      if (url.startsWith('/v1/properties')) return json(200, page([{ propertyCode: 'PROP-001', propertyName: 'P', addressLine: 'a', city: 'c', createdAt: T }]));
      if (url.startsWith('/v1/dashboard/summary')) return json(404, { type: 'about:blank', title: 'Not found', status: 404, detail: 'Not found.', instance: '/v1/dashboard/summary', code: 'NOT_FOUND', retryable: false });
      return json(200, page([]));
    });
    renderRoute('/dashboard?property=PROP-001', '/dashboard', <DashboardPage />);
    expect(await screen.findByText(/Nothing with that code is in your properties/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Go to properties' })).toBeTruthy();
  });
});
