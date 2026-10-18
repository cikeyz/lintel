import { Link, useSearchParams } from 'react-router';
import type { ApiProblem } from '../api/client';
import { useBills, type BillStatus as Status } from '../api/queries';
import { BillStatus } from '../components/BillStatus';
import { DateText, EmptyState, Loading, Money, Panel, ProblemNotice, RowList, TabBody, Table, TabList, Tabs, Td, Th, Tr } from '../components/ui';
import { useNarrow } from '../lib/media';
import { formatCentavos, plural } from '../lib/format';
import { PageHeader } from '../shell/PageHeader';

const FILTERS: { value: Status | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'partial', label: 'Partly paid' },
  { value: 'paid', label: 'Paid' },
];

export function BillsPage() {
  const [params, setParams] = useSearchParams();
  const status = (FILTERS.find(f => f.value === params.get('status'))?.value ?? 'all') as Status | 'all';
  const q = useBills(status);
  const narrow = useNarrow();
  const list = q.data ?? [];
  const balance = list.reduce((n, b) => n + b.balanceCentavos, 0);
  const summary = q.data
    ? `${plural(list.length, 'bill')}${status === 'all' ? '' : ` ${FILTERS.find(f => f.value === status)?.label.toLowerCase()}`}, ${formatCentavos(balance)} still owed on them.`
    : undefined;
  return (
    <>
      <PageHeader title="Bills" summary={summary} />
      <Tabs value={status} onValueChange={v => setParams(v === 'all' ? {} : { status: v })} activationMode="manual">
        <TabList label="Filter bills by status" tabs={FILTERS} />
        {/* One panel for the active filter, so each tab controls a real element. */}
        <TabBody value={status}>
        {q.isPending ? <Loading label="Loading bills" /> : null}
        {q.error ? <ProblemNotice problem={q.error as ApiProblem} /> : null}
        {q.data ? (
          <Panel flush>
            {list.length === 0 ? (
              <EmptyState title="No bills match" body={status === 'all' ? 'Bills appear here after a billing cycle is posted.' : 'Choose another status to see other bills.'} />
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
