import { useTenancyNames } from '../api/tenancy-names';
import { QueryState } from '../components/ui/Notice';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';

import { useInspections, useProperties, type InspectionFilters } from '../api/queries';
import { Button, EmptyState, Panel, RowList, Select, Table, Td, TextField, Th, Tr } from '../components/ui';
import { Form } from '../components/ui/Form';
import { INSPECTION_KIND, PUBLIC_CODE } from '../lib/care';
import { formatDayOf, plural } from '../lib/format';
import { useNarrow } from '../lib/media';
import { PageHeader } from '../shell/PageHeader';

const ALL = 'all';

function filtersFrom(params: URLSearchParams): InspectionFilters {
  const pick = (name: string) => {
    const v = params.get(name)?.trim().toUpperCase();
    return v && PUBLIC_CODE.test(v) ? v : undefined;
  };
  return { propertyCode: pick('propertyCode'), tenancyCode: pick('tenancyCode'), assetCode: pick('assetCode') };
}

/**
 * Staff inspection list (GET /v1/inspections, FR-012). The filters are the
 * CareQuery ones, kept in the address so a filtered list can be shared and
 * reloaded; every page is read in creation order, as on the other lists.
 */
export function InspectionsPage() {
  const [params, setParams] = useSearchParams();
  const narrow = useNarrow();
  const filters = filtersFrom(params);
  const filtered = !!(filters.propertyCode || filters.tenancyCode || filters.assetCode);
  const q = useInspections(filters);
  const names = useTenancyNames();
  const properties = useProperties();
  const [tenancy, setTenancy] = useState(filters.tenancyCode ?? '');
  const [asset, setAsset] = useState(filters.assetCode ?? '');
  const [errors, setErrors] = useState<{ tenancy?: string; asset?: string }>({});

  useEffect(() => { setTenancy(filters.tenancyCode ?? ''); setAsset(filters.assetCode ?? ''); setErrors({}); }, [filters.tenancyCode, filters.assetCode]);
  const list = q.data ?? [];
  const pending = list.filter(i => i.status === 'pending' && i.kind === 'move_out').length;
  const summary = q.data
    ? `${plural(list.length, 'inspection')}${filtered ? ' match these filters' : ' in your properties'}.${pending ? ` ${plural(pending, 'move-out inspection')} ${pending === 1 ? 'is' : 'are'} still pending.` : ''}`
    : undefined;

  function apply(next: InspectionFilters) {
    if (next.propertyCode === filters.propertyCode && next.tenancyCode === filters.tenancyCode && next.assetCode === filters.assetCode) return;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(next)) if (v) out[k] = v;
    setParams(out);
  }

  function submit(event?: FormEvent) {
    event?.preventDefault();
    const t = tenancy.trim().toUpperCase();
    const a = asset.trim().toUpperCase();
    const hint = 'Enter the code as it is printed, for example ';
    const next = {
      tenancy: t && !PUBLIC_CODE.test(t) ? `${hint}TEN-1205-01.` : undefined,
      asset: a && !PUBLIC_CODE.test(a) ? `${hint}ASSET-U-1205-BR1-B1.` : undefined,
    };
    setErrors(next);
    if (next.tenancy || next.asset) return;
    setTenancy(t);
    setAsset(a);
    apply({ propertyCode: filters.propertyCode, tenancyCode: t || undefined, assetCode: a || undefined });
  }

  function clear() {
    setTenancy('');
    setAsset('');
    setErrors({});
    setParams({});
  }

  const propertyOptions = [{ value: ALL, label: 'All properties' }, ...(properties.data ?? []).map(p => ({ value: p.propertyCode, label: p.propertyName }))];

  return (
    <>
      <PageHeader title="Inspections" summary={summary} />
      <Form onSubmit={submit} noValidate aria-label="Filter inspections" className="mb-16 flex flex-wrap items-start gap-12">
        <Select
          label="Property"
          value={filters.propertyCode ?? ALL}
          options={propertyOptions}
          onChange={v => apply({ ...filters, propertyCode: v === ALL ? undefined : v })}
          disabled={!properties.data}
        />
        <div className="w-full md:w-[200px]">
          <TextField label="Stay code" value={tenancy} error={errors.tenancy} autoComplete="off" spellCheck={false} onChange={e => setTenancy(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} onBlur={e => { if (e.relatedTarget?.textContent !== 'Clear filters') submit(); }} />
        </div>
        <div className="w-full md:w-[240px]">
          <TextField label="Asset code" value={asset} error={errors.asset} autoComplete="off" spellCheck={false} onChange={e => setAsset(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} onBlur={e => { if (e.relatedTarget?.textContent !== 'Clear filters') submit(); }} />
        </div>
        <div className="flex items-center gap-8 pt-24">
          <span className="text-sm text-ink-2">Choices apply immediately. Press Enter or leave a code field to apply it.</span>
          {filtered ? (
            <Button variant="quiet" onClick={clear}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </Form>
      <QueryState query={q} label="Loading inspections" />
      {q.data ? (
        <Panel flush>
          {list.length === 0 ? (
            filtered ? (
              <EmptyState
                title="No inspections match these filters"
                body="Check the stay and asset codes, or clear the filters to see every inspection in your properties."
                action={
                  <Button variant="secondary" onClick={clear}>
                    Clear filters
                  </Button>
                }
              />
            ) : (
              <EmptyState
                title="No inspections yet"
                body="A move-in inspection is added when a stay is assigned and a move-out inspection when the stay is closed. Assign or close a stay to start one."
              />
            )
          ) : narrow ? (
            <RowList
              label="Inspections"
              items={list.map(i => ({
                key: i.inspectionCode,
                title: (
                  <Link to={`/inspections/${encodeURIComponent(i.inspectionCode)}`} className="lt-link">
                    {i.inspectionCode}
                  </Link>
                ),
                facts: [
                  ['Tenant', <Link to={`/stays/${encodeURIComponent(i.tenancyCode)}`} className="lt-link">{names.get(i.tenancyCode) ?? i.tenancyCode}</Link>],
                  ['Kind', INSPECTION_KIND[i.kind]],
                  [
                    'Status',
                    i.performedAt ? (
                      <span className="tabular-nums">Performed {formatDayOf(i.performedAt)}</span>
                    ) : (
                      <span className="font-label text-amber-ink">Pending</span>
                    ),
                  ],
                ],
              }))}
            />
          ) : (
            <Table caption="Inspections">
              <thead>
                <tr>
                  <Th>Inspection</Th>
                  <Th>Tenant</Th>
                  <Th>Kind</Th>
                  <Th>Status</Th>
                  <Th>Requested</Th>
                  <Th>Performed</Th>
                </tr>
              </thead>
              <tbody>
                {list.map(i => (
                  <Tr key={i.inspectionCode} interactive>
                    <Td className="whitespace-nowrap">
                      <Link to={`/inspections/${encodeURIComponent(i.inspectionCode)}`} className="lt-link">
                        {i.inspectionCode}
                      </Link>
                    </Td>
                    <Td><Link to={`/stays/${encodeURIComponent(i.tenancyCode)}`} className="lt-link">{names.get(i.tenancyCode) ?? i.tenancyCode}</Link><span className="block text-xs text-ink-2">{i.tenancyCode}</span></Td>
                    <Td>{INSPECTION_KIND[i.kind]}</Td>
                    <Td>{i.status === 'pending' ? <span className="font-label text-amber-ink">Pending</span> : 'Performed'}</Td>
                    <Td className="whitespace-nowrap tabular-nums">{formatDayOf(i.requestedAt)}</Td>
                    <Td className="whitespace-nowrap tabular-nums">{i.performedAt ? formatDayOf(i.performedAt) : <span className="text-ink-2">Not yet</span>}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      ) : null}
    </>
  );
}
