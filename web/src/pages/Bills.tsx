// Staff bill list (GET /v1/bills). The tabs filter by derived status, plus
// Past due (ADR0030 D12, contract 1.10.0): every bill past its due date with
// money still owed, partly paid or not, on the Asia/Manila date; the staff
// dashboard's overdue figure is this list for one property, so its link opens
// /bills?pastDue=true&propertyCode=... and the list keeps the property across
// the tabs until the reader shows every property again.
import { Link, useSearchParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useBills, useProperty, type BillFilter as Status } from '../api/queries';
import { BillStatus } from '../components/BillStatus';
import { DateText, EmptyState, Loading, Money, Panel, ProblemNotice, RowList, TabBody, Table, TabList, Tabs, Td, Th, Tr } from '../components/ui';
import { useNarrow } from '../lib/media';
import { formatCentavos, plural } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

const FILTERS: { value: Status; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pastDue', label: 'Past due' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partly paid' },
  { value: 'paid', label: 'Paid' },
];

export function BillsPage() {
  const [params, setParams] = useSearchParams();
  const propertyCode = params.get('propertyCode') ?? undefined;
  const status: Status = params.get('pastDue') === 'true' ? 'pastDue' : (FILTERS.find(f => f.value !== 'pastDue' && f.value === params.get('status'))?.value ?? 'all');
  const q = useBills(status, propertyCode);
  // The summary names the property the way the dashboard does; the code stands in until it loads.
  const property = useProperty(propertyCode ?? '');
  const where = property.data?.propertyName ?? propertyCode;
  const narrow = useNarrow();
  const list = q.data ?? [];
  const balance = list.reduce((n, b) => n + b.balanceCentavos, 0);
  const which = status === 'all' ? '' : status === 'pastDue' ? ' past their due date' : ` ${FILTERS.find(f => f.value === status)?.label.toLowerCase()}`;
  const summary = q.data ? `${plural(list.length, 'bill')}${which}${where ? ` at ${where}` : ''}, ${formatCentavos(balance)} still owed on them.` : undefined;
  /** Tab change: keep the property; Past due is its own parameter, the rest are statuses. */
  const choose = (v: string) => {
    const next: Record<string, string> = {};
    if (propertyCode) next.propertyCode = propertyCode;
    if (v === 'pastDue') next.pastDue = 'true';
    else if (v !== 'all') next.status = v;
    setParams(next);
  };
  return (
    <>
      <PageHeader
        title="Bills"
        summary={summary}
        actions={propertyCode ? <Link to={status === 'all' ? '/bills' : status === 'pastDue' ? '/bills?pastDue=true' : `/bills?status=${status}`} className="lt-link">Show every property</Link> : null}
      />
      <Tabs value={status} onValueChange={choose} activationMode="manual">
        <TabList label="Filter bills by status" tabs={FILTERS} />
        {/* One panel for the active filter, so each tab controls a real element. */}
        <TabBody value={status}>
        {q.isPending ? <Loading label="Loading bills" /> : null}
        {q.error ? <ProblemNotice problem={q.error as ApiProblem} /> : null}
        {q.data ? (
          <Panel flush>
            {list.length === 0 ? (
              <EmptyState
                title="No bills match"
                body={status === 'all' ? 'Bills appear here after a billing cycle is posted.' : status === 'pastDue' ? 'No bill is past its due date with money still owed.' : 'Choose another status to see other bills.'}
              />
            ) : narrow ? (
              <RowList
                label="Bills"
                items={list.map(b => ({
                  key: b.billNumber,
                  title: (
                    <Link to={`/bills/${encodeURIComponent(b.billNumber)}`} className="lt-link">
                      {b.billNumber}
                    </Link>
                  ),
                  facts: [
                    ['Stay', b.tenancyCode],
                    ['Kind', b.kind === 'final' ? 'Final' : 'Regular'],
                    ['Due', <DateText key="due" date={b.dueDate} />],
                    ['Billed', <Money key="billed" centavos={b.billedCentavos} />],
                    ['Balance', <Money key="balance" centavos={b.balanceCentavos} />],
                    ['Status', <BillStatus key="status" value={b.status} plain />],
                  ],
                }))}
              />
            ) : (
              <Table caption="Bills">
                <thead>
                  <tr>
                    <Th>Bill</Th>
                    <Th>Stay</Th>
                    <Th>Kind</Th>
                    <Th>Due</Th>
                    <Th numeric>Billed</Th>
                    <Th numeric>Balance</Th>
                    <Th>Status</Th>
                  </tr>
                </thead>
                <tbody>
                  {list.map(b => (
                    <Tr key={b.billNumber} interactive>
                      <Td className="whitespace-nowrap">
                        <Link to={`/bills/${encodeURIComponent(b.billNumber)}`} className="lt-link">
                          {b.billNumber}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap">{b.tenancyCode}</Td>
                      <Td>{b.kind === 'final' ? 'Final' : 'Regular'}</Td>
                      <Td>
                        <DateText date={b.dueDate} />
                      </Td>
                      <Td numeric>
                        <Money centavos={b.billedCentavos} />
                      </Td>
                      <Td numeric>
                        <Money centavos={b.balanceCentavos} />
                      </Td>
                      <Td>
                        <BillStatus value={b.status} plain />
                      </Td>
                    </Tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Panel>
        ) : null}
        </TabBody>
      </Tabs>
    </>
  );
}
