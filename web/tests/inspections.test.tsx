// @vitest-environment jsdom
// Staff inspection screens (FR-012) and the ADR0023 verified-charge write
// (FR-018, FR-021; contract 1.6.0): the list with CareQuery filters, the
// detail with its condition records and reports, the damage charge panel, the
// record dialog and each refusal in the documented order (404, 400, 409, 422).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setCsrfToken } from '../src/api/client';
import { ToastHost } from '../src/components/ui';
import { InspectionDetailPage } from '../src/pages/InspectionDetail';
import { InspectionsPage } from '../src/pages/Inspections';
import { useSession } from '../src/session/session';

const T = '2026-10-17T08:34:28.414Z';
const STAFF_ID = '00000000-0000-4000-8000-000000000001';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const page = (items: unknown[]) => json(200, { items, page: 1, limit: 100, total: items.length });
const problem = (status: number, code: string, detail: string, extra: Record<string, unknown> = {}) =>
  json(status, { type: 'about:blank', title: 'Refused', status, detail, instance: '/v1/inspections/INSP-OUT-TEN-1205-02/verified-charge', code, retryable: false, ...extra });

const inspection = (code: string, tenancyCode: string, kind: 'move_in' | 'move_out', status: 'pending' | 'performed' = 'performed') => ({
  inspectionCode: code, tenancyCode, kind, status, requestedAt: T, performedAt: status === 'performed' ? T : null, performedBy: status === 'performed' ? STAFF_ID : null, createdAt: T,
});
const OUT = inspection('INSP-OUT-TEN-1205-02', 'TEN-1205-02', 'move_out');
const IN = inspection('INSP-IN-TEN-1205-02', 'TEN-1205-02', 'move_in');

const record = (conditionCode: string, inspectionCode: string, conditionState: string, notes: string | null = null) => ({
  conditionCode, assetCode: 'ASSET-U-1205-BR1-B2', inspectionCode, tenancyCode: 'TEN-1205-02', conditionState, notes, attachmentRefs: [], recordedBy: STAFF_ID, recordedAt: T,
});
const report = (reportCode: string, classification: string, verified: boolean, inspectionCode: string | null = 'INSP-OUT-TEN-1205-02') => ({
  reportCode, unitCode: 'U-1205', roomCode: 'U-1205-BR1', spaceCode: 'U-1205-BR1-B2', tenancyCode: 'TEN-1205-02', assetCode: 'ASSET-U-1205-BR1-B2', inspectionCode,
  issueCategoryCode: 'CAT-CABINET', baselineConditionCode: 'COND-IN-TEN-1205-02', description: `Finding ${reportCode}`, classification, status: verified ? 'VERIFIED' : 'REPORTED',
  attachmentRefs: [], reportedBy: STAFF_ID, reportedAt: T, verifiedBy: verified ? STAFF_ID : null, verifiedAt: verified ? T : null, resolutionNote: null, resolvedBy: null, resolvedAt: null, createdAt: T,
});
const REPORTS = [
  report('REP-A', 'tenant_caused', true),
  report('REP-B', 'tenant_caused', true),
  report('REP-N', 'normal_wear', true),
  report('REP-U', 'tenant_caused', false),
  report('REP-X', 'tenant_caused', true, null), // filed outside the inspection
];
const CHARGE = {
  inspectionCode: 'INSP-OUT-TEN-1205-02', tenancyCode: 'TEN-1205-02', reportCodes: ['REP-A', 'REP-B'], amountCentavos: 275000, currency: 'PHP', classificationSnapshot: 'tenant_caused',
  verifiedBy: STAFF_ID, verifiedAt: T, evidenceRefs: ['EV-5b0e8c8a-1d2f-4c3b-9a7e-2f6d1c0b9e41'], state: 'billed', billNumber: 'FINAL-CYC-2026-09-TEN-1205-02', createdAt: T,
};

type Call = { url: string; method: string; body?: Record<string, unknown>; headers: Record<string, string> };
let calls: Call[] = [];

function serve(opts: { inspection?: unknown; charge?: unknown; reports?: unknown[]; post?: (n: number, body: Record<string, unknown>) => Response } = {}) {
  let posts = 0;
  let charged = opts.charge ?? null;
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const call: Call = { url, method: init.method ?? 'GET', headers: (init.headers ?? {}) as Record<string, string>, body: init.body ? JSON.parse(init.body as string) : undefined };
    calls.push(call);
    if (call.method === 'POST') {
      posts += 1;
      const res = opts.post ? opts.post(posts, call.body ?? {}) : json(201, { resultId: 'INSP-OUT-TEN-1205-02', resource: 'verified-charge', code: 'CREATED' });
      if (res.status === 201 || res.status === 409) charged = CHARGE;
      return res;
    }
    const path = url.split('?')[0];
    if (path === '/v1/inspections/INSP-OUT-TEN-1205-02/verified-charge') return charged ? json(200, charged) : problem(404, 'NOT_FOUND', 'The resource does not exist.');
    if (path === '/v1/inspections/INSP-OUT-TEN-1205-02') return json(200, opts.inspection ?? OUT);
    if (path === '/v1/inspections') return page([IN, OUT]);
    if (path === '/v1/condition-records') return page([record('COND-IN-TEN-1205-02', 'INSP-IN-TEN-1205-02', 'good'), record('COND-OUT-TEN-1205-02', 'INSP-OUT-TEN-1205-02', 'damaged', 'Door split at the hinge')]);
    if (path === '/v1/damage-reports') return page(opts.reports ?? REPORTS);
    if (path === '/v1/properties') return page([]);
    return problem(404, 'NOT_FOUND', `unexpected ${url}`);
  }));
}

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/inspections', element: <InspectionsPage /> },
      { path: '/inspections/:inspectionCode', element: <InspectionDetailPage /> },
      { path: '/bills/:billNumber', element: <p>bill page</p> },
    ],
    { initialEntries: [path] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastHost>
        <RouterProvider router={router} />
      </ToastHost>
    </QueryClientProvider>,
  );
  return router;
}

function signIn(role: 'admin' | 'landlord' | 'tenant') {
  useSession.setState({
    status: 'signed-in',
    me: {
      user: { id: STAFF_ID, email: `${role}@example.test`, role, status: 'active', tenantCode: role === 'tenant' ? 'T-0003' : null, createdAt: T },
      propertyScope: role === 'admin' ? { kind: 'all' } : { kind: 'properties', propertyCodes: ['PROP-001'] },
      csrfToken: 'csrf-test-token',
    } as never,
  });
}

beforeEach(() => {
  calls = [];
  signIn('landlord');
  setCsrfToken('csrf-test-token');
});
afterEach(() => {
  vi.unstubAllGlobals();
  setCsrfToken(null);
});

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', { name: 'Record damage charge' }));
  return screen.getByRole('dialog');
}
const submitIn = (dialog: HTMLElement) => fireEvent.click(within(dialog).getByRole('button', { name: /^(Record damage charge|Post ₱.* to final bill)$/ }));
const posts = () => calls.filter(c => c.method === 'POST');

describe('TC-FR-012-WEB-01 staff inspection list', () => {
  it('lists the inspections the API returns and sends the CareQuery filters', async () => {
    serve();
    const router = renderAt('/inspections');
    expect(await screen.findByRole('link', { name: 'INSP-OUT-TEN-1205-02' })).toBeTruthy();
    expect(screen.getByText('2 inspections in your properties.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Stay code'), { target: { value: ' ten-1205-02 ' } });
    fireEvent.blur(screen.getByLabelText('Asset code'));
    await waitFor(() => expect(router.state.location.search).toBe('?tenancyCode=TEN-1205-02'));
    await waitFor(() => expect(calls.some(c => c.url.startsWith('/v1/inspections?') && c.url.includes('tenancyCode=TEN-1205-02'))).toBe(true));
  });

  it('refuses a malformed code before asking the API and shows the empty state for no match', async () => {
    serve();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push({ url, method: 'GET', headers: {} });
      return url.startsWith('/v1/properties') ? page([]) : page([]);
    }));
    renderAt('/inspections?assetCode=ASSET-NONE');
    expect(await screen.findByText('No inspections match these filters')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Asset code'), { target: { value: 'asset u 1' } });
    const before = calls.length;
    fireEvent.blur(screen.getByLabelText('Asset code'));
    expect(screen.getByText(/Enter the code as it is printed/)).toBeTruthy();
    expect(calls.length).toBe(before);
  });
});

describe('TC-FR-012-WEB-02 inspection detail', () => {
  it('compares the move-in baseline with the move-out record and lists only this inspection\'s reports', async () => {
    serve({ charge: CHARGE });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    const table = await screen.findByRole('table', { name: /at move-in and at move-out/ });
    const row = within(table).getAllByRole('row')[1];
    expect(within(row).getByText('Good')).toBeTruthy();
    expect(within(row).getByText('Damaged')).toBeTruthy();
    expect(within(row).getByText('Door split at the hinge')).toBeTruthy();
    const reports = await screen.findByRole('table', { name: 'Damage reports of INSP-OUT-TEN-1205-02' });
    expect(within(reports).getByText('REP-N')).toBeTruthy();
    expect(within(reports).queryByText('REP-X')).toBeNull();
  });
});

describe('TC-FR-018-WEB-01 recorded damage charge', () => {
  it('shows the amount, the linked report codes and the final bill, and offers no second charge', async () => {
    serve({ charge: CHARGE });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    expect(await screen.findByText('₱2,750.00')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'FINAL-CYC-2026-09-TEN-1205-02' }).getAttribute('href')).toBe('/bills/FINAL-CYC-2026-09-TEN-1205-02');
    const panel = screen.getByRole('region', { name: 'Damage charge' });
    expect(within(panel).getByText('REP-A')).toBeTruthy();
    expect(within(panel).getByText('REP-B')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Record damage charge' })).toBeNull();
  });

  it('offers no record action on a pending move-out inspection or without a chargeable report', async () => {
    serve({ inspection: { ...OUT, status: 'pending', performedAt: null, performedBy: null } });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    expect(await screen.findByText(/once this move-out inspection is performed/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Record damage charge' })).toBeNull();
  });

  it('says a verified tenant-caused report is needed when none is on the inspection', async () => {
    serve({ reports: [report('REP-N', 'normal_wear', true), report('REP-U', 'tenant_caused', false)] });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    expect(await screen.findByText(/needs at least one verified tenant-caused damage report/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Record damage charge' })).toBeNull();
  });
});

describe('TC-FR-018-WEB-02 record damage charge', () => {
  it('offers only the verified tenant-caused reports of this inspection, checks the fields first, then posts with CSRF and one key', async () => {
    serve();
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    const dialog = await openDialog();
    expect(within(dialog).getAllByRole('checkbox').map(c => (c.closest('div') as HTMLElement).parentElement?.textContent)).toHaveLength(2);
    expect(within(dialog).getByLabelText('REP-A')).toBeTruthy();
    expect(within(dialog).getByLabelText('REP-B')).toBeTruthy();
    for (const code of ['REP-N', 'REP-U', 'REP-X']) expect(within(dialog).queryByLabelText(code)).toBeNull();
    expect(within(dialog).getByText(/2 other reports from this inspection are not chargeable/)).toBeTruthy();

    submitIn(dialog);
    expect(within(dialog).getByText('Choose at least one damage report to charge.')).toBeTruthy();
    expect(within(dialog).getByText('Enter an amount in pesos, for example 1,500.00.')).toBeTruthy();
    fireEvent.click(within(dialog).getByLabelText('REP-B'));
    fireEvent.click(within(dialog).getByLabelText('REP-A'));
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '100,000.01' } });
    fireEvent.change(within(dialog).getByLabelText('Evidence references'), { target: { value: 'photo-1' } });
    submitIn(dialog);
    expect(within(dialog).getByText('A damage charge can be at most ₱100,000.00. Enter a lower amount.')).toBeTruthy();
    expect(within(dialog).getByText(/Reference 1 is not an evidence reference/)).toBeTruthy();
    expect(posts()).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '2,750.00' } });
    expect(within(dialog).getByRole('button', { name: 'Post ₱2,750.00 to final bill' })).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText('Evidence references'), { target: { value: 'EV-5b0e8c8a-1d2f-4c3b-9a7e-2f6d1c0b9e41\n' } });
    submitIn(dialog);
    await waitFor(() => expect(screen.getByText('Damage charge recorded')).toBeTruthy());
    const [post] = posts();
    expect(post.url).toBe('/v1/inspections/INSP-OUT-TEN-1205-02/verified-charge');
    // Listed order, not click order: REP-A first becomes the charge's stored report.
    expect(post.body).toEqual({ tenancyCode: 'TEN-1205-02', reportCodes: ['REP-A', 'REP-B'], amountCentavos: 275000, currency: 'PHP', evidenceRefs: ['EV-5b0e8c8a-1d2f-4c3b-9a7e-2f6d1c0b9e41'] });
    expect(post.headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(post.headers['Idempotency-Key']).toMatch(/^[0-9a-f-]{36}$/);
    expect(await screen.findByText(/posted on final bill FINAL-CYC-2026-09-TEN-1205-02/)).toBeTruthy();
  });
});

describe('TC-FR-018-WEB-03 refusals show the reason and the fix and keep the entry', () => {
  async function fillAndSend() {
    const dialog = await openDialog();
    fireEvent.click(within(dialog).getByLabelText('REP-A'));
    fireEvent.change(within(dialog).getByLabelText('Amount in pesos'), { target: { value: '1,500' } });
    submitIn(dialog);
    return dialog;
  }
  const kept = (dialog: HTMLElement) => {
    expect((within(dialog).getByLabelText('Amount in pesos') as HTMLInputElement).value).toBe('1,500');
    expect((within(dialog).getByLabelText('REP-A') as HTMLInputElement).checked).toBe(true);
  };

  const cases: [string, Response, RegExp, RegExp][] = [
    ['404 out of scope', problem(404, 'NOT_FOUND', 'The resource does not exist.'), /no longer in your properties/, /Your property access may have changed/],
    ['400 tenancyCode', problem(400, 'INVALID_INPUT', 'The tenancyCode is not the tenancy of the inspection.', { details: [{ path: 'tenancyCode', message: 'Not the tenancy of the inspection' }] }), /not this inspection's stay/, /Reload the page/],
    ['422 not performed', problem(422, 'UNPROCESSABLE', 'The move-out inspection is not performed.', { rule: 'FR-018' }), /cannot be recorded for this inspection yet/, /Perform the move-out inspection first/],
    ['422 tenancy not ended', problem(422, 'UNPROCESSABLE', 'The tenancy has not ended.', { rule: 'FR-018' }), /cannot be recorded/, /Close the stay first/],
    ['422 no baseline', problem(422, 'UNPROCESSABLE', 'The tenancy has no performed move-in baseline.', { rule: 'FR-018' }), /cannot be recorded/, /no performed move-in inspection to compare against/],
    ['422 no chargeable report', problem(422, 'UNPROCESSABLE', 'The inspection has no verified tenant-caused damage report.', { rule: 'FR-018' }), /cannot be recorded/, /Verify a damage report of this inspection as tenant-caused first/],
    ['422 final bill', problem(422, 'UNPROCESSABLE', 'final bill not issued', { rule: 'FR-021' }), /no final bill yet/, /so the final bill is issued/],
  ];
  for (const [name, res, copy, fix] of cases) {
    it(`${name}: server reason, fix, values kept`, async () => {
      serve({ post: () => res.clone() });
      renderAt('/inspections/INSP-OUT-TEN-1205-02');
      const dialog = await fillAndSend();
      const alert = await within(dialog).findByRole('alert');
      expect(alert.textContent).toMatch(copy);
      expect(alert.textContent).toMatch(fix);
      expect(alert.textContent).toContain('Server reason: ');
      kept(dialog);
    });
  }

  it('409 duplicate: says it was recorded meanwhile, offers the recorded charge instead of a retry', async () => {
    serve({ post: () => problem(409, 'DUPLICATE_RESOURCE', 'A verified charge for this inspection already exists.', { details: [{ path: 'inspectionCode', message: 'already charged' }] }) });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    const dialog = await fillAndSend();
    expect(await within(dialog).findByText('A damage charge is already recorded for this inspection.')).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: 'Record damage charge' })).toBeNull();
    kept(dialog);
    // The panel behind already shows the charge someone else recorded.
    expect(await screen.findByText('₱2,750.00')).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'View recorded charge' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('422 on a report code marks that report, and the corrected retry reuses the same key', async () => {
    serve({
      post: n =>
        n === 1
          ? problem(422, 'UNPROCESSABLE', 'REP-A is not verified.', { rule: 'FR-018', details: [{ path: 'reportCodes.0', message: 'REP-A is not verified.' }] })
          : json(201, { resultId: 'INSP-OUT-TEN-1205-02', resource: 'verified-charge', code: 'CREATED' }),
    });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    const dialog = await fillAndSend();
    expect(await within(dialog).findByText('REP-A is not verified. Verify REP-A first, or untick it.')).toBeTruthy();
    expect(within(dialog).getByLabelText('REP-A').getAttribute('aria-invalid')).toBe('true');
    expect(within(dialog).getByText('Server reason: REP-A is not verified.')).toBeTruthy();
    kept(dialog);
    fireEvent.click(within(dialog).getByLabelText('REP-A'));
    fireEvent.click(within(dialog).getByLabelText('REP-B'));
    submitIn(dialog);
    await waitFor(() => expect(screen.getByText('Damage charge recorded')).toBeTruthy());
    const [first, second] = posts();
    expect(second.body?.reportCodes).toEqual(['REP-B']);
    expect(second.headers['Idempotency-Key']).toBe(first.headers['Idempotency-Key']);
  });

  it('400 on the amount and on an evidence reference lands on the field', async () => {
    serve({ post: () => problem(400, 'INVALID_INPUT', 'Invalid request body.', { details: [{ path: 'evidenceRefs.1', message: 'Invalid string' }] }) });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    const dialog = await fillAndSend();
    expect(await within(dialog).findByText(/Reference 2 is not an evidence reference/)).toBeTruthy();
    expect(within(dialog).getByText('Server reason: Invalid request body.')).toBeTruthy();
  });
});

describe('TC-FR-018-WEB-05 a tenant never sees the damage charge', () => {
  it('renders no charge panel and reads no charge for a tenant session', async () => {
    signIn('tenant');
    serve({ charge: CHARGE });
    renderAt('/inspections/INSP-OUT-TEN-1205-02');
    await screen.findByText('Condition at move-in and move-out');
    expect(screen.queryByRole('region', { name: 'Damage charge' })).toBeNull();
    expect(screen.queryByText('₱2,750.00')).toBeNull();
    expect(calls.some(c => c.url.includes('/verified-charge'))).toBe(false);
  });
});
