// @vitest-environment jsdom
// The checklist of a pending inspection and the ADR0024 perform write
// (FR-012, FR-020; contract 1.7.0): applicable assets, Record condition on
// POST /v1/condition-records, Mark inspection performed on
// POST /v1/inspections/{inspectionCode}/complete, each refusal in words, and the
// move-out damage charge becoming available without a reload.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setCsrfToken } from '../src/api/client';
import type { Asset } from '../src/api/types';
import { ToastHost } from '../src/components/ui';
import { applicableAssets, conditionCodeFor } from '../src/lib/care';
import { InspectionDetailPage } from '../src/pages/InspectionDetail';
import { useSession } from '../src/session/session';

const REQUESTED = '2026-10-01T09:00:00+08:00';
const BEFORE = '2026-09-01T09:00:00+08:00';
const AFTER = '2026-10-05T09:00:00+08:00';
const T = '2026-10-17T16:34:00+08:00';
const STAFF_ID = '00000000-0000-4000-8000-000000000001';
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const page = (items: unknown[]) => json(200, { items, page: 1, limit: 100, total: items.length });
const problem = (status: number, code: string, detail: string, extra: Record<string, unknown> = {}) =>
  json(status, { type: 'about:blank', title: 'Refused', status, detail, instance: '/v1/x', code, retryable: false, ...extra });

const asset = (assetCode: string, roomCode: string | null, spaceCode: string | null, createdAt = BEFORE, retiredAt: string | null = null): Asset => ({
  assetCode, unitCode: 'U-1205', roomCode, spaceCode, assetType: 'door', description: `Item ${assetCode}`, installedAt: null, retiredAt, createdAt,
});
const ASSETS: Asset[] = [
  asset('ASSET-DOOR', null, null), // unit level: applies
  asset('ASSET-BED-B2', 'U-1205-BR1', 'U-1205-BR1-B2'), // own bed: applies
  asset('ASSET-BED-B1', 'U-1205-BR1', 'U-1205-BR1-B1'), // another bed: does not apply
  asset('ASSET-FAN-BR2', 'U-1205-BR2', null), // another room: does not apply
  asset('ASSET-NEW', null, null, AFTER), // registered after the request
  asset('ASSET-OLD', null, null, BEFORE, BEFORE), // retired before the request
];
const LEG = { unitCode: 'U-1205', roomCode: 'U-1205-BR1', spaceCode: 'U-1205-BR1-B2' };

type Kind = 'move_in' | 'move_out';
const inspection = (code: string, kind: Kind, status: 'pending' | 'performed') => ({
  inspectionCode: code, tenancyCode: 'TEN-1205-02', kind, status, requestedAt: REQUESTED, performedAt: status === 'performed' ? T : null, performedBy: status === 'performed' ? STAFF_ID : null, createdAt: REQUESTED,
});
const record = (inspectionCode: string, assetCode: string, conditionState: string) => ({
  conditionCode: conditionCodeFor(inspectionCode, assetCode), assetCode, inspectionCode, tenancyCode: 'TEN-1205-02', conditionState, notes: null, attachmentRefs: [], recordedBy: STAFF_ID, recordedAt: T,
});
const report = (reportCode: string) => ({
  reportCode, unitCode: 'U-1205', roomCode: 'U-1205-BR1', spaceCode: 'U-1205-BR1-B2', tenancyCode: 'TEN-1205-02', assetCode: 'ASSET-BED-B2', inspectionCode: 'INSP-OUT-TEN-1205-02',
  issueCategoryCode: 'CAT-CABINET', baselineConditionCode: null, description: `Finding ${reportCode}`, classification: 'tenant_caused', status: 'VERIFIED',
  attachmentRefs: [], reportedBy: STAFF_ID, reportedAt: T, verifiedBy: STAFF_ID, verifiedAt: T, resolutionNote: null, resolvedBy: null, resolvedAt: null, createdAt: T,
});

type Call = { url: string; method: string; body?: Record<string, unknown>; headers: Record<string, string> };
let calls: Call[] = [];

/** A stateful API: condition records and the perform change what the reads return next. */
function serve(opts: { code: string; kind: Kind; records?: ReturnType<typeof record>[]; complete?: (body: Record<string, unknown>) => Response; condition?: (body: Record<string, unknown>) => Response } ) {
  const state = { status: 'pending' as 'pending' | 'performed', records: [...(opts.records ?? [])] };
  const baseline = opts.kind === 'move_out' ? [record('INSP-IN-TEN-1205-02', 'ASSET-DOOR', 'good'), record('INSP-IN-TEN-1205-02', 'ASSET-BED-B2', 'good')] : [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const call: Call = { url, method: init.method ?? 'GET', headers: (init.headers ?? {}) as Record<string, string>, body: init.body ? JSON.parse(init.body as string) : undefined };
    calls.push(call);
    const path = url.split('?')[0];
    if (call.method === 'POST' && path === '/v1/condition-records') {
      const res = opts.condition ? opts.condition(call.body ?? {}) : json(201, { resultId: call.body?.conditionCode, resource: 'condition_record', code: 'CREATED' });
      if (res.status === 201) state.records.push(record(opts.code, call.body?.assetCode as string, call.body?.conditionState as string));
      return res;
    }
    if (call.method === 'POST' && path === `/v1/inspections/${opts.code}/complete`) {
      const res = opts.complete ? opts.complete(call.body ?? {}) : json(200, { resultId: opts.code, resource: 'inspection', code: 'UPDATED' });
      if (res.status === 200) state.status = 'performed';
      return res;
    }
    if (path === `/v1/inspections/${opts.code}`) return json(200, inspection(opts.code, opts.kind, state.status));
    if (path === `/v1/inspections/${opts.code}/verified-charge`) return problem(404, 'NOT_FOUND', 'The resource does not exist.');
    if (path === '/v1/inspections') return page([inspection('INSP-IN-TEN-1205-02', 'move_in', 'performed'), inspection(opts.code, opts.kind, state.status)]);
    if (path === '/v1/condition-records') return page([...baseline, ...state.records]);
    if (path === '/v1/damage-reports') return page(opts.kind === 'move_out' ? [report('REP-A')] : []);
    if (path === '/v1/tenancies/TEN-1205-02') {
      return json(200, { tenancyCode: 'TEN-1205-02', tenantCode: 'T-0002', rateCode: 'RATE-1', space: { kind: 'bed', spaceCode: 'U-1205-BR1-B2' }, moveIn: '2026-01-01', moveOut: null,
        expectedMoveOut: null, depositAmountCentavos: 0, currency: 'PHP', status: 'active', createdAt: REQUESTED,
        propertyCode: 'PROP-1205', tenantName: 'Synthetic Tenant Two', transferredFromTenancyCode: null, transferredToTenancyCode: null, creditBalanceCentavos: 0 });
    }
    if (path === '/v1/bed-spaces/U-1205-BR1-B2') return json(200, { spaceCode: 'U-1205-BR1-B2', roomCode: 'U-1205-BR1', spaceLabel: 'B2', restrictionState: 'clear', availability: 'occupied', createdAt: BEFORE });
    if (path === '/v1/rooms/U-1205-BR1') return json(200, { roomCode: 'U-1205-BR1', unitCode: 'U-1205', roomLabel: 'Room 1', roomKind: 'bedroom', capacity: 4, hasAc: false, restrictionState: 'clear', createdAt: BEFORE, bedSpaces: [] });
    if (path === '/v1/assets') return page(ASSETS);
    return problem(404, 'NOT_FOUND', `unexpected ${url}`);
  }));
  return state;
}

function renderAt(path: string) {
  const router = createMemoryRouter([{ path: '/inspections/:inspectionCode', element: <InspectionDetailPage /> }], { initialEntries: [path] });
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ToastHost>
        <RouterProvider router={router} />
      </ToastHost>
    </QueryClientProvider>,
  );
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

const posts = (path: string) => calls.filter(c => c.method === 'POST' && c.url === path);
const IN_CODE = 'INSP-IN-TEN-1205-02';
const OUT_CODE = 'INSP-OUT-TEN-1205-02';

describe('TC-FR-012-WEB-03 checklist of a pending inspection', () => {
  it('applies the database rule: unit-level items and the own bed, registered by the request and not retired by then', () => {
    expect(applicableAssets(ASSETS, LEG, REQUESTED).map(a => a.assetCode)).toEqual(['ASSET-DOOR', 'ASSET-BED-B2']);
    expect(applicableAssets(ASSETS, { unitCode: 'U-1205', roomCode: null, spaceCode: null }, REQUESTED).map(a => a.assetCode)).toEqual([
      'ASSET-DOOR', 'ASSET-BED-B2', 'ASSET-BED-B1', 'ASSET-FAN-BR2',
    ]);
    expect(applicableAssets(ASSETS, { unitCode: 'U-1205', roomCode: 'U-1205-BR1', spaceCode: null }, REQUESTED).map(a => a.assetCode)).toEqual(['ASSET-DOOR', 'ASSET-BED-B2', 'ASSET-BED-B1']);
  });

  it('lists the applicable assets with their state, keeps Mark inspection performed off until each is recorded, and records one through POST /v1/condition-records', async () => {
    serve({ code: IN_CODE, kind: 'move_in', records: [record(IN_CODE, 'ASSET-DOOR', 'good')] });
    renderAt(`/inspections/${IN_CODE}`);
    const table = await screen.findByRole('table', { name: `Checklist of ${IN_CODE}` });
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map(r => within(r).getAllByRole('cell')[0].textContent)).toEqual(['ASSET-DOORItem ASSET-DOOR', 'ASSET-BED-B2Item ASSET-BED-B2']);
    expect(within(rows[0]).getByText('Good')).toBeTruthy();
    expect(within(rows[1]).getByText('Not recorded')).toBeTruthy();
    expect(screen.getByText('1 of 2 assets recorded. Record the condition of each asset, then mark the inspection performed.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Mark inspection performed' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(within(rows[1]).getByRole('button', { name: 'Record condition' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Record condition' }));
    expect(within(dialog).getByText('Describe the condition, for example good or damaged.')).toBeTruthy();
    expect(posts('/v1/condition-records')).toHaveLength(0);
    fireEvent.change(within(dialog).getByLabelText('Condition'), { target: { value: ' good ' } });
    fireEvent.change(within(dialog).getByLabelText('Notes'), { target: { value: 'Frame firm' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Record condition' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [sent] = posts('/v1/condition-records');
    expect(sent.body).toEqual({ conditionCode: 'COND-INSP-IN-TEN-1205-02-ASSET-BED-B2', assetCode: 'ASSET-BED-B2', inspectionCode: IN_CODE, conditionState: 'good', notes: 'Frame firm' });
    expect(sent.headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(sent.headers['Idempotency-Key']).toBeTruthy();
    expect(await screen.findByText('All 2 assets on the checklist have a recorded condition.')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Mark inspection performed' }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe('TC-FR-012-WEB-04 mark inspection performed', () => {
  it('sends every condition code of the inspection with CSRF and one key; the page shows the performed inspection without a reload', async () => {
    serve({ code: IN_CODE, kind: 'move_in', records: [record(IN_CODE, 'ASSET-DOOR', 'good'), record(IN_CODE, 'ASSET-BED-B2', 'good')] });
    renderAt(`/inspections/${IN_CODE}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark inspection performed' }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/2 condition records become final/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mark performed' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const [sent] = posts(`/v1/inspections/${IN_CODE}/complete`);
    expect(sent.body).toEqual({ conditionCodes: ['COND-INSP-IN-TEN-1205-02-ASSET-DOOR', 'COND-INSP-IN-TEN-1205-02-ASSET-BED-B2'] });
    expect(sent.headers['X-CSRF-Token']).toBe('csrf-test-token');
    expect(sent.headers['Idempotency-Key']).toBeTruthy();
    expect(await screen.findByText(/Performed /)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark inspection performed' })).toBeNull();
    expect(screen.getByRole('table', { name: `Condition records of ${IN_CODE}` })).toBeTruthy();
  });

  it('on a move-out inspection the damage charge becomes available as soon as it is performed', async () => {
    serve({ code: OUT_CODE, kind: 'move_out', records: [record(OUT_CODE, 'ASSET-DOOR', 'good'), record(OUT_CODE, 'ASSET-BED-B2', 'damaged')] });
    renderAt(`/inspections/${OUT_CODE}`);
    const table = await screen.findByRole('table', { name: `Checklist of ${OUT_CODE}` });
    expect(within(within(table).getAllByRole('row')[2]).getByText('Damaged').className).toContain('text-amber-ink');
    expect(screen.getByText(/once this move-out inspection is performed/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Record damage charge' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mark inspection performed' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Mark performed' }));
    expect(await screen.findByRole('button', { name: 'Record damage charge' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark inspection performed' })).toBeNull();
  });
});

describe('TC-FR-012-WEB-05 perform and record refusals show the reason and the fix', () => {
  const complete = (status: number, code: string, detail: string, extra: Record<string, unknown> = {}) => () => problem(status, code, detail, extra);
  const cases: [string, () => Response, RegExp][] = [
    ['422 already performed', complete(422, 'UNPROCESSABLE', 'The inspection is already performed.', { rule: 'FR-012' }), /Someone marked it performed/],
    ['422 stay not ended', complete(422, 'UNPROCESSABLE', 'The tenancy has not ended.', { rule: 'FR-020' }), /Close the stay first/],
    ['422 incomplete', complete(422, 'UNPROCESSABLE', 'The checklist is incomplete: 1 applicable asset has no condition record.', { rule: 'FR-012', details: [{ path: 'conditionCodes', message: 'ASSET-SAFE' }] }), /1 asset still needs a recorded condition: ASSET-SAFE/],
    ['422 unsent record', complete(422, 'UNPROCESSABLE', 'COND-X is recorded on this inspection but not in conditionCodes.', { rule: 'FR-012', details: [{ path: 'conditionCodes', message: 'x' }] }), /checklist changed while this page was open/],
    ['404 scope', complete(404, 'NOT_FOUND', 'The resource does not exist.'), /no longer in your properties/],
  ];
  for (const [name, res, fix] of cases) {
    it(`${name}: copy, server reason, no second send`, async () => {
      serve({ code: IN_CODE, kind: 'move_in', records: [record(IN_CODE, 'ASSET-DOOR', 'good'), record(IN_CODE, 'ASSET-BED-B2', 'good')], complete: res });
      renderAt(`/inspections/${IN_CODE}`);
      fireEvent.click(await screen.findByRole('button', { name: 'Mark inspection performed' }));
      const dialog = screen.getByRole('dialog');
      fireEvent.click(within(dialog).getByRole('button', { name: 'Mark performed' }));
      const alert = await within(dialog).findByRole('alert');
      expect(alert.textContent).toMatch(fix);
      expect(alert.textContent).toContain('Server reason:');
      expect(within(dialog).queryByRole('button', { name: 'Mark performed' })).toBeNull();
      expect(posts(`/v1/inspections/${IN_CODE}/complete`)).toHaveLength(1);
    });
  }

  it('performed by another session meanwhile: the page turns into the performed view and keeps the explanation', async () => {
    let state: ReturnType<typeof serve> | null = null;
    state = serve({
      code: OUT_CODE, kind: 'move_out', records: [record(OUT_CODE, 'ASSET-DOOR', 'good'), record(OUT_CODE, 'ASSET-BED-B2', 'damaged')],
      complete: () => {
        // The other session's perform landed first; the reads now return the performed inspection.
        if (state) state.status = 'performed';
        return problem(422, 'UNPROCESSABLE', 'The inspection is already performed.', { rule: 'FR-012' });
      },
    });
    renderAt(`/inspections/${OUT_CODE}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark inspection performed' }));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Mark performed' }));
    const notice = await screen.findByText(/this inspection was marked performed while the page was open/);
    expect(notice.closest('[role="alert"]')?.textContent).toContain('Server reason: The inspection is already performed.');
    expect(screen.queryByRole('button', { name: 'Mark inspection performed' })).toBeNull();
    expect(await screen.findByRole('button', { name: 'Record damage charge' })).toBeTruthy();
    expect(posts(`/v1/inspections/${OUT_CODE}/complete`)).toHaveLength(1);
  });

  it('a network failure keeps the action so the same key can be sent again', async () => {
    serve({ code: IN_CODE, kind: 'move_in', records: [record(IN_CODE, 'ASSET-DOOR', 'good'), record(IN_CODE, 'ASSET-BED-B2', 'good')], complete: () => { throw new TypeError('offline'); } });
    renderAt(`/inspections/${IN_CODE}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Mark inspection performed' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mark performed' }));
    await within(dialog).findByRole('alert');
    fireEvent.click(within(dialog).getByRole('button', { name: 'Mark performed' }));
    await waitFor(() => expect(posts(`/v1/inspections/${IN_CODE}/complete`)).toHaveLength(2));
    const [a, b] = posts(`/v1/inspections/${IN_CODE}/complete`);
    expect(a.headers['Idempotency-Key']).toBe(b.headers['Idempotency-Key']);
  });

  it('409 on a second record of the asset says it was recorded meanwhile and offers no second send', async () => {
    serve({
      code: IN_CODE, kind: 'move_in', records: [record(IN_CODE, 'ASSET-DOOR', 'good')],
      condition: () => problem(409, 'DUPLICATE_RESOURCE', 'A condition record of this asset already exists on this inspection.', { details: [{ path: 'assetCode', message: 'Already exists' }] }),
    });
    renderAt(`/inspections/${IN_CODE}`);
    fireEvent.click(await screen.findByRole('button', { name: 'Record condition' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Condition'), { target: { value: 'good' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Record condition' }));
    expect((await within(dialog).findByRole('alert')).textContent).toMatch(/already has a condition recorded on this inspection/);
    expect(within(dialog).queryByRole('button', { name: 'Record condition' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeTruthy();
  });
});

describe('TC-FR-012-WEB-06 who sees the checklist', () => {
  it('a performed inspection shows its records and no checklist action; a tenant session reads no checklist', async () => {
    serve({ code: IN_CODE, kind: 'move_in' });
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      calls.push({ url, method: 'GET', headers: {} });
      const path = url.split('?')[0];
      if (path === `/v1/inspections/${IN_CODE}`) return json(200, inspection(IN_CODE, 'move_in', 'performed'));
      if (path === '/v1/condition-records') return page([record(IN_CODE, 'ASSET-DOOR', 'good')]);
      if (path === '/v1/damage-reports') return page([]);
      return problem(404, 'NOT_FOUND', 'x');
    }));
    renderAt(`/inspections/${IN_CODE}`);
    expect(await screen.findByRole('table', { name: `Condition records of ${IN_CODE}` })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Mark inspection performed' })).toBeNull();
    expect(calls.some(c => c.url.startsWith('/v1/assets') || c.url.startsWith('/v1/tenancies'))).toBe(false);
  });

  it('for a tenant the pending inspection page offers no record or perform action', async () => {
    signIn('tenant');
    serve({ code: IN_CODE, kind: 'move_in' });
    renderAt(`/inspections/${IN_CODE}`);
    await screen.findByText(/not performed yet/);
    expect(screen.queryByRole('button', { name: 'Mark inspection performed' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Record condition' })).toBeNull();
    expect(calls.some(c => c.url.startsWith('/v1/assets'))).toBe(false);
  });
});
